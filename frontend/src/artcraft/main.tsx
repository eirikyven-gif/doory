import '@fontsource-variable/inter'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { createGuestAdapter } from '@/features/editor/adapters/guestAdapter'
import { LazyEditor } from '@/features/editor/LazyEditor'
import { createBlankDocument } from '@/lib/document'
import { LocalRepository, openBrowserStore, type LocalDesign, type LocalDesignSummary } from '@/lib/local'
import { exportLocalProject, importLocalProject } from '@/lib/local/projectArchive'
import { hasUnsavedChanges } from '@/lib/useUnsavedGuard'
import type { EditorHandle, SaveState } from '@/types/adapter'
import type { TemplateSummary } from '@/types/api'
import { createCatalog } from './catalog'
import { printSizes } from './templates'
import '@/styles/tokens.css'
import '@/styles/global.css'
import './style.css'

const FILE_LIMIT = 20 * 1024 * 1024
const origin = window.location.origin
const post = (type: string, detail = {}, transfer: Transferable[] = []) => {
  if (window.parent !== window) window.parent.postMessage({ type: 'doory:' + type, ...detail }, origin, transfer)
}

function Credit() {
  const base = import.meta.env.BASE_URL
  return (
    <footer className="artcraft-credit">
      <a href="https://github.com/shaongitbd/doory" target="_blank" rel="noreferrer">Doory by Siam, creator and maintainer of Doory</a>
      <a href={base + 'LICENSE'} target="_blank" rel="noreferrer">License</a>
      <a href={base + 'NOTICE'} target="_blank" rel="noreferrer">Notice</a>
    </footer>
  )
}

function ProjectEditor({ design, repo, catalog, editorRef, save, onState }: {
  design: LocalDesign
  repo: LocalRepository
  catalog: ReturnType<typeof createCatalog>
  editorRef: React.RefObject<EditorHandle | null>
  save: () => Promise<void>
  onState: (state: SaveState) => void
}) {
  const [meta] = useState({ id: design.id, title: design.title, mode: 'guest' as const })
  const saveRef = useRef(save)
  useEffect(() => { saveRef.current = save }, [save])
  const adapter = useMemo(() => ({
    ...createGuestAdapter({
      localId: design.id, catalog, repository: repo, maxUploadBytes: FILE_LIMIT,
      ensureSignedIn: async () => false, onMigrated: () => {},
    }),
    saveProject: () => saveRef.current(),
  }), [design.id, repo, catalog])

  return <LazyEditor editorRef={editorRef} document={design.document} meta={meta} adapter={adapter} onSaveStateChange={onState} />
}

function ArtCraftEditor({ repo }: { repo: LocalRepository }) {
  const editor = useRef<EditorHandle>(null)
  const catalog = useMemo(() => createCatalog(repo), [repo])
  const [paperId, setPaperId] = useState('')
  const [design, setDesign] = useState<LocalDesign | null>(null)
  const [drafts, setDrafts] = useState<LocalDesignSummary[]>([])
  const [templates, setTemplates] = useState<TemplateSummary[]>([])
  const [memory, setMemory] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const localChanges = useRef(0)
  const requestId = useRef(0)
  const pendingSave = useRef<{ id: number; resolve: (saved: boolean) => void } | null>(null)

  function onState(state: SaveState) {
    if (state.status === 'dirty') {
      localChanges.current++
      post('draft')
    }
    post('dirty', { dirty: hasUnsavedChanges(state) || memory })
  }

  async function run(work: () => Promise<void>) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setError('')
    try {
      await work()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Prosjekthandlingen mislyktes.')
    } finally {
      locked.current = false
      setBusy(false)
    }
  }

  async function flush() {
    await editor.current?.saveNow()
    if (editor.current?.isDirty()) throw new Error('Kunne ikke lagre det lokale utkastet.')
  }

  async function save(copy: boolean) {
    if (!design || !editor.current) return
    await run(async () => {
      await flush()
      const snapshot = editor.current?.getDocument()
      const generation = localChanges.current
      const project = await exportLocalProject(design.id, repo)
      if (project.blob.size > FILE_LIMIT) throw new Error('Prosjektfilen er større enn 20 MiB. Utkastet er fortsatt tilgjengelig i denne nettleseren.')
      const bytes = await project.blob.arrayBuffer()
      const saved = await new Promise<boolean>(resolve => {
        const id = ++requestId.current
        pendingSave.current = { id, resolve }
        post('save', { id, bytes, name: project.filename, saveAs: copy }, [bytes])
      })
      if (saved && !copy && (localChanges.current !== generation || editor.current?.getDocument() !== snapshot
        || editor.current?.isDirty())) post('draft')
    })
  }

  const onMessage = useEffectEvent(async (event: MessageEvent) => {
    if (event.origin !== origin || event.source !== window.parent) return
    const message = event.data
    if (message?.type === 'doory:saved' || message?.type === 'doory:failed') {
      if (!pendingSave.current || message.id !== pendingSave.current.id) return
      pendingSave.current.resolve(message.type === 'doory:saved')
      pendingSave.current = null
    } else if (message?.type === 'doory:open' && message.bytes instanceof ArrayBuffer) {
      if (locked.current) {
        post('open-failed', { id: message.id, error: 'Vent til prosjekthandlingen er ferdig.' })
        return
      }
      await run(async () => {
        try {
          await flush()
          const opened = await importLocalProject(new Blob([message.bytes]), repo)
          setDesign(opened)
          post('dirty', { dirty: memory })
          post('opened', { id: message.id })
        } catch (failure) {
          post('open-failed', { id: message.id, error: failure instanceof Error ? failure.message : 'Kunne ikke åpne prosjektet.' })
        }
      })
    }
  })

  useEffect(() => {
    const receive = (event: MessageEvent) => void onMessage(event)
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [])

  useEffect(() => {
    post('ready')
  }, [])

  useEffect(() => {
    void repo.ready().then(mode => setMemory(mode === 'memory'))
    void catalog.templates.list({}).then(page => setTemplates(page.results))
  }, [repo, catalog])

  useEffect(() => {
    if (!design) void repo.listDesigns().then(setDrafts).catch(() => setError('Kunne ikke lese lokale utkast.'))
  }, [design, repo])

  async function select(load: () => Promise<LocalDesign | null>) {
    await run(async () => {
      await flush()
      const opened = await load()
      if (!opened) throw new Error('Utkastet finnes ikke.')
      setDesign(opened)
      post('detach')
      post('dirty', { dirty: memory })
    })
  }

  return (
    <div className="artcraft-shell">
      <div className="artcraft-project-bar">
        {design && <button type="button" disabled={busy} onClick={() => void run(async () => {
          await flush()
          setDesign(null)
          post('detach')
        })}>Prosjekter</button>}
        <label className="artcraft-import">
          Importer .doory <input aria-label="Importer .doory" type="file" accept=".doory" disabled={busy} onChange={event => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) void select(() => importLocalProject(file, repo))
          }} />
        </label>
        {design && <>
          <button type="button" disabled={busy} onClick={() => void save(false)}>Lagre</button>
          <button type="button" disabled={busy} onClick={() => void save(true)}>Lagre som</button>
        </>}
        {busy && <span role="status">Arbeider …</span>}
      </div>
      {error && <p className="artcraft-error" role="alert">{error}</p>}
      {memory && <p className="artcraft-error" role="alert">Nettleseren kan bare holde utkastet i denne fanen. Lagre i Filer eller last ned prosjektet før du lukker fanen.</p>}
      <main className={design ? "artcraft-workspace editing" : "artcraft-workspace"}>
        {design ? <ProjectEditor key={design.id} repo={repo} design={design} catalog={catalog} editorRef={editor} save={() => save(false)} onState={onState} /> : (
          <div className="artcraft-start">
            <h1>Doory</h1>
            <div className="artcraft-new-design">
              <label>Format <select value={paperId} disabled={busy} onChange={event => setPaperId(event.target.value)}>
                <option value="">Kvadrat · 1080 × 1080 px</option>
                {printSizes.map(size => <option key={size.id} value={size.id}>
                  {size.id.replace('paper-', '').toUpperCase()} · {size.sourceWidth} × {size.sourceHeight} mm
                </option>)}
              </select></label>
              <button type="button" disabled={busy} onClick={() => void select(() => {
                const size = printSizes.find(preset => preset.id === paperId)
                const document = size ? createBlankDocument(size.width, size.height, { unit: size.unit, presetId: size.id })
                  : createBlankDocument(1080, 1080)
                return repo.createDesign({ title: 'Nytt design', document })
              })}>Nytt design</button>
            </div>
            <h2>Maler</h2>
            <div className="artcraft-templates">
              {templates.map(template => <button type="button" key={template.id} disabled={busy} onClick={() => void select(async () => {
                const detail = await catalog.templates.get(template.slug)
                return repo.createDesign({ title: detail.title, document: detail.document })
              })}>
                {template.thumbnail_url && <img alt="" loading="lazy" src={template.thumbnail_url} />}
                {template.title}
              </button>)}
            </div>
            {drafts.length > 0 && <section>
              <h2>Lokale utkast</h2>
              <ul>{drafts.map(draft => <li key={draft.id}>
                <button type="button" disabled={busy} onClick={() => void select(() => repo.getDesign(draft.id))}>{draft.title}</button>
                {' '}{new Date(draft.updatedAt).toLocaleString('nb-NO')}
              </li>)}</ul>
            </section>}
          </div>
        )}
      </main>
      <Credit />
    </div>
  )
}

function Entry() {
  const [repo, setRepo] = useState<LocalRepository | null>(null)
  useEffect(() => {
    if (window.parent === window) return
    const connect = (event: MessageEvent) => {
      if (event.origin !== origin || event.source !== window.parent || event.data?.type !== 'doory:host') return
      const scope = event.data.scope
      if (typeof scope !== 'string' || !/^[a-f0-9]{64}$/.test(scope)) return
      setRepo(new LocalRepository(() => openBrowserStore('doory-artcraft-' + scope)))
    }
    window.addEventListener('message', connect)
    post('connect')
    return () => window.removeEventListener('message', connect)
  }, [])
  if (repo) return <ArtCraftEditor repo={repo} />
  return <><p><a href="/artcraft/doory/" target="_top">Åpne Doory i ArtCraft</a></p><Credit /></>
}

createRoot(document.getElementById('root')!).render(<ErrorBoundary><Entry /></ErrorBoundary>)

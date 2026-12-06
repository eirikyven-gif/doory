import { readImageInfo } from '@/features/editor/adapters/images'
import type { LocalRepository } from '@/lib/local'
import { BUILTIN_CATALOGUE } from '@/lib/sizePresets'
import { createTemplatesService } from '@/lib/templates/starterCatalog'
import type { EditorServices } from '@/types/adapter'
import type { TemplateDetail, TemplateSummary } from '@/types/api'
import type { DoryDocument } from '@/types/document'
import manifest from '../../../backend/data/templates/manifest.json'

const documents = import.meta.glob<DoryDocument>(
  ['../../../backend/data/templates/*.json', '!../../../backend/data/templates/manifest.json'],
  { import: 'default', eager: true },
)
const media = import.meta.glob<string>(
  '../../../backend/data/templates/{photos,thumbs}/*.webp',
  { query: '?url', import: 'default', eager: true },
)
const root = '../../../backend/data/templates/'
const mediaPrefix = '/media/templates/photos/'

export const printSizes = ['a5', 'a4', 'a3', 'paper-a2'].map(id => BUILTIN_CATALOGUE.byId.get(id)!)

const variants = [
  { slug: 'a5-invitation', source: 'botanical-celebration-invitation', title: 'Botanisk invitasjon · A5', size: printSizes[0] },
  { slug: 'a3-flyer', source: 'grand-opening-flyer', title: 'Åpningsplakat · A3', size: printSizes[2] },
  { slug: 'a2-poster', source: 'night-bloom-concert-poster', title: 'Konsertplakat · A2', size: printSizes[3] },
]

function readTemplate(slug: string) {
  const doc = documents[root + slug + '.json']
  if (!doc) throw new Error('Doory-malen finnes ikke.')
  return doc
}

const labels: Record<string, string> = {
  print: 'Papirformater', business: 'Visittkort', flyers: 'Flygeblad', invitations: 'Invitasjoner', posters: 'Plakater',
  presentations: 'Presentasjoner', resumes: 'CV', 'social-media': 'Sosiale medier', youtube: 'YouTube',
}

const summaries: TemplateSummary[] = manifest.templates.map(item => {
  const doc = readTemplate(item.slug)
  const category = item.preset === 'a4' ? 'print' : item.category
  return {
    id: item.slug, slug: item.slug, title: item.preset === 'a4' ? item.title + ' · A4' : item.title, tags: item.tags,
    width: doc.width, height: doc.height, page_count: doc.pages.length,
    orientation: doc.width === doc.height ? 'square' : doc.width > doc.height ? 'landscape' : 'portrait',
    category: { id: category, slug: category, name: labels[category] },
    preset: item.preset, thumbnail_url: media[root + 'thumbs/' + item.slug + '.webp'],
    is_featured: item.is_featured, use_count: 0, created_at: '',
  }
})
const printSummaries = variants.map(({ slug, source, title, size }): TemplateSummary => ({
  ...summaries.find(template => template.slug === source)!,
  id: slug, slug, title, width: size.width, height: size.height, preset: size.id,
  tags: [size.label.toLowerCase(), 'print'], category: { id: 'print', slug: 'print', name: 'Papirformater' },
}))

/** Copy the gallery photos into this account's IndexedDB so project backups embed their bytes. */
async function embedPhotos(doc: DoryDocument, repo: LocalRepository): Promise<DoryDocument> {
  const json = JSON.stringify(doc)
  const urls = new Set(json.match(/\/media\/templates\/photos\/[a-z0-9-]+\.webp/g))
  const replacements = new Map<string, string>()
  for (const url of urls) {
    const name = url.slice(mediaPrefix.length)
    const bundled = media[root + 'photos/' + name]
    if (!bundled) throw new Error('Et bilde mangler i Doory-malen.')
    const response = await fetch(bundled)
    if (!response.ok) throw new Error('Kunne ikke laste bilde fra Doory-malen.')
    const blob = await response.blob()
    const info = await readImageInfo(blob)
    const asset = await repo.putAsset({ name, blob, ...info })
    replacements.set(url, `idb://${asset.id}`)
  }
  return JSON.parse(json, (_key, value) => typeof value === 'string' ? replacements.get(value) ?? value : value) as DoryDocument
}

export function artcraftTemplates(repo: LocalRepository): EditorServices['templates'] {
  const starter = createTemplatesService({ sans: 'Nunito, sans-serif', serif: 'Fraunces, serif' })
  const list = starter.list({}).then(page => [
    printSummaries[0], summaries.find(template => template.slug === 'modern-resume')!, ...printSummaries.slice(1),
    ...page.results, ...summaries.filter(template => template.slug !== 'modern-resume'),
  ])
  return {
    async categories() {
      const categories = new Map<string, { id: string; slug: string; name: string; icon: string; template_count: number; sort_order: number }>()
      for (const { category } of await list) {
        if (!category) continue
        const entry = categories.get(category.slug)
        if (entry) entry.template_count++
        else categories.set(category.slug, { ...category, icon: '', template_count: 1, sort_order: categories.size })
      }
      return [...categories.values()]
    },
    async list(q) {
      const needle = q.q?.trim().toLowerCase()
      const matches = (await list).filter(t => (!q.category || t.category?.slug === q.category)
        && (!q.orientation || t.orientation === q.orientation) && (!q.preset || t.preset === q.preset)
        && (!needle || [t.title, ...t.tags].some(value => value.toLowerCase().includes(needle))))
      const size = q.page_size ?? 50
      const start = ((q.page ?? 1) - 1) * size
      return { count: matches.length, next: start + size < matches.length ? 'next' : null, previous: null, results: matches.slice(start, start + size) }
    },
    async get(slug): Promise<TemplateDetail> {
      const summary = [...printSummaries, ...summaries].find(template => template.slug === slug)
      if (!summary) return starter.get(slug)
      const variant = variants.find(template => template.slug === slug)
      const source = variant?.source ?? slug
      let document = await embedPhotos(readTemplate(source), repo)
      if (variant) {
        const { resizeDocument } = await import('@/editor/engine/magicResize')
        const { size } = variant
        document = { ...resizeDocument(document, size.width, size.height, 'magic'), unit: size.unit,
          meta: { ...document.meta, presetId: size.id } }
      }
      return { ...summary, description: manifest.templates.find(template => template.slug === source)!.description, document }
    },
  }
}

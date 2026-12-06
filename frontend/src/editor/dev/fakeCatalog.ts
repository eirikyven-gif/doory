/** Account-only services for the in-memory editor harness. */
import { newId } from '@/lib/document'
import type { EditorServices } from '@/types/adapter'
import type { BrandKit, ShareLink, VersionSummary } from '@/types/api'
import type { DoryDocument } from '@/types/document'

export { createTemplatesService } from '@/lib/templates/starterCatalog'

type AccountServices = Pick<EditorServices, 'brand' | 'sharing' | 'comments' | 'versions'>

/** Brand kits, share links, comments and versions kept in memory (the harness in `mode=account`). */
export function createAccountFakes(getDocument: () => DoryDocument, comments: NonNullable<EditorServices['comments']>): AccountServices {
  let kits: BrandKit[] = []
  let links: ShareLink[] = []
  const versions: (VersionSummary & { document: DoryDocument })[] = []
  const now = (): string => new Date().toISOString()

  return {
    brand: {
      async list() {
        return kits
      },
      async save(kit) {
        const saved: BrandKit = { ...kit, id: kit.id || newId(), created_at: kit.created_at || now(), updated_at: now() }
        kits = kits.some((k) => k.id === saved.id) ? kits.map((k) => (k.id === saved.id ? saved : k)) : [...kits, saved]
        return saved
      },
      async remove(id) {
        kits = kits.filter((k) => k.id !== id)
      },
    },
    sharing: {
      async list() {
        return links
      },
      async create(input) {
        const token = newId().slice(0, 8)
        const link: ShareLink = { id: newId(), token, role: input.role, url: `/s/${token}`, is_active: true, expires_at: input.expires_at ?? null, has_password: !!input.password, created_at: now() }
        links = [link, ...links]
        return link
      },
      async update(id, patch) {
        const current = links.find((l) => l.id === id)
        if (!current) throw new Error('Unknown link')
        const next: ShareLink = {
          ...current,
          role: patch.role ?? current.role,
          is_active: patch.is_active ?? current.is_active,
          expires_at: patch.expires_at === undefined ? current.expires_at : patch.expires_at,
          has_password: patch.password === undefined ? current.has_password : patch.password !== null,
        }
        links = links.map((l) => (l.id === id ? next : l))
        return next
      },
      async revoke(id) {
        links = links.filter((l) => l.id !== id)
      },
    },
    comments,
    versions: {
      async list() {
        return versions.map(({ document: _document, ...rest }) => rest)
      },
      async create(label) {
        const doc = getDocument()
        const made = { id: newId(), label, is_auto: false, page_count: doc.pages.length, thumbnail_url: null, created_at: now(), document: doc }
        versions.unshift(made)
        const { document: _document, ...rest } = made
        return rest
      },
      async restore(id) {
        const found = versions.find((v) => v.id === id)
        if (!found) throw new Error('Unknown version')
        return found.document
      },
    },
  }
}

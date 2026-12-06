import { newId } from '@/lib/document'
import type { EditorServices } from '@/types/adapter'
import type { Page, TemplateCategory, TemplateDetail, TemplateSummary } from '@/types/api'
import type { DocObject, DocPage, DoryDocument } from '@/types/document'

const SANS = '"DejaVu Sans", sans-serif'
const SERIF = '"DejaVu Serif", serif'

const rect = (left: number, top: number, width: number, height: number, fill: string): DocObject => ({ id: newId(), type: 'rect', left, top, width, height, fill, originX: 'left', originY: 'top' })
const text = (left: number, top: number, width: number, value: string, fontSize: number, fill: string, fontFamily = SANS, weight = 700): DocObject => ({ id: newId(), type: 'textbox', left, top, width, fontSize, fontFamily, fontWeight: weight, fill, text: value, textAlign: 'left', originX: 'left', originY: 'top' })

interface StarterTemplate {
  slug: string
  title: string
  category: string
  width: number
  height: number
  tags: string[]
  pages: { background: string; objects: DocObject[]; swatch: string }[]
}

const TEMPLATES: StarterTemplate[] = [
  {
    slug: 'bold-poster',
    title: 'Bold poster',
    category: 'posters',
    width: 1080,
    height: 1350,
    tags: ['poster', 'event'],
    pages: [{ background: '#e11d48', swatch: '#e11d48', objects: [rect(60, 60, 960, 1230, '#ffffff'), text(120, 160, 840, 'SUMMER\nFESTIVAL', 150, '#e11d48'), text(120, 640, 840, 'Music, food and friends\nunder the open sky.', 52, '#1c1517', SANS, 500), rect(120, 1040, 360, 14, '#e11d48')] }],
  },
  {
    slug: 'sale-square',
    title: 'Sale announcement',
    category: 'social',
    width: 1080,
    height: 1080,
    tags: ['instagram', 'sale'],
    pages: [{ background: '#1c1517', swatch: '#1c1517', objects: [rect(0, 760, 1080, 320, '#e11d48'), text(90, 140, 900, 'Big sale', 170, '#ffffff', SERIF), text(90, 820, 900, 'Up to 50% off this weekend', 64, '#ffffff', SANS, 600)] }],
  },
  {
    slug: 'pitch-deck',
    title: 'Pitch deck',
    category: 'presentations',
    width: 1920,
    height: 1080,
    tags: ['slides', 'business'],
    pages: [
      { background: '#fff1f3', swatch: '#fb6485', objects: [rect(0, 0, 40, 1080, '#e11d48'), text(160, 380, 1400, 'Our big idea', 150, '#1c1517', SERIF)] },
      { background: '#ffffff', swatch: '#ffc8d2', objects: [text(160, 160, 1400, 'The problem', 100, '#e11d48'), text(160, 380, 1200, 'Describe what is broken and who feels it.', 56, '#6b6165', SANS, 400)] },
    ],
  },
  {
    slug: 'greeting-card',
    title: 'Thank you card',
    category: 'cards',
    width: 559,
    height: 794,
    tags: ['card', 'thanks'],
    pages: [{ background: '#ffe1e6', swatch: '#ffe1e6', objects: [text(50, 250, 460, 'Thank you', 84, '#be123c', SERIF), text(50, 420, 460, 'For being part of the story.', 28, '#1c1517', SANS, 400)] }],
  },
]

const CATEGORIES: { slug: string; name: string }[] = [
  { slug: 'posters', name: 'Posters' },
  { slug: 'social', name: 'Social media' },
  { slug: 'presentations', name: 'Presentations' },
  { slug: 'cards', name: 'Cards' },
]

function thumbnail(t: StarterTemplate): string {
  const first = t.pages[0]
  const w = 240
  const h = Math.round((240 * t.height) / t.width)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${first.background}"/><rect x="${w * 0.12}" y="${h * 0.2}" width="${w * 0.76}" height="${h * 0.14}" rx="4" fill="${first.swatch === first.background ? '#ffffff' : first.swatch}"/><rect x="${w * 0.12}" y="${h * 0.42}" width="${w * 0.5}" height="${h * 0.05}" rx="3" fill="#ffffff" opacity="0.85"/></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function documentOf(t: StarterTemplate, fonts: { sans: string; serif: string }): DoryDocument {
  const pages: DocPage[] = t.pages.map((p) => ({ id: newId(), background: { type: 'solid', color: p.background }, objects: p.objects.map((o) => ({
    ...o, id: newId(),
    ...(o.type === 'textbox' ? { fontFamily: o.fontFamily === SERIF ? fonts.serif : fonts.sans } : {}),
  })) }))
  return { schemaVersion: 1, width: t.width, height: t.height, unit: 'px', pages }
}

function summary(t: StarterTemplate, index: number): TemplateSummary {
  const cat = CATEGORIES.find((c) => c.slug === t.category)
  return {
    id: `tpl-${index}`,
    slug: t.slug,
    title: t.title,
    category: cat ? { id: `cat-${cat.slug}`, slug: cat.slug, name: cat.name } : null,
    tags: t.tags,
    width: t.width,
    height: t.height,
    orientation: t.width === t.height ? 'square' : t.width > t.height ? 'landscape' : 'portrait',
    preset: '',
    page_count: t.pages.length,
    thumbnail_url: thumbnail(t),
    is_featured: index === 0,
    use_count: 100 - index,
    created_at: '2026-01-01T00:00:00Z',
  }
}

function page<T>(results: T[], q?: { page?: number; page_size?: number }): Page<T> {
  const size = q?.page_size ?? 50
  const start = ((q?.page ?? 1) - 1) * size
  return { count: results.length, next: start + size < results.length ? 'next' : null, previous: null, results: results.slice(start, start + size) }
}

export function createTemplatesService(fonts = { sans: SANS, serif: SERIF }): EditorServices['templates'] {
  return {
    async categories(): Promise<TemplateCategory[]> {
      return CATEGORIES.map((c, i) => ({ id: `cat-${c.slug}`, slug: c.slug, name: c.name, icon: '', template_count: TEMPLATES.filter((t) => t.category === c.slug).length, sort_order: i }))
    },
    async list(q) {
      const needle = q.q?.toLowerCase().trim()
      const all = TEMPLATES.map(summary).filter((t) => (!q.category || t.category?.slug === q.category) && (!q.orientation || t.orientation === q.orientation) && (!needle || t.title.toLowerCase().includes(needle) || t.tags.some((tag) => tag.includes(needle))))
      return page(all, q)
    },
    async get(slug): Promise<TemplateDetail> {
      const index = TEMPLATES.findIndex((t) => t.slug === slug)
      if (index < 0) throw new Error('Unknown template')
      return { ...summary(TEMPLATES[index], index), description: '', document: documentOf(TEMPLATES[index], fonts) }
    },
  }
}

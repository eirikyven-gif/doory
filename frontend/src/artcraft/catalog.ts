import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url'
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url'
import nunitoItalic from '@fontsource-variable/nunito/files/nunito-latin-wght-italic.woff2?url'
import fraunces from '@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2?url'
import frauncesItalic from '@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2?url'
import type { LocalRepository } from '@/lib/local'
import { artcraftTemplates } from './templates'
import { templateFonts } from './templateFonts'
import type { EditorServices } from '@/types/adapter'
import type { ElementItem, ElementPack, FontCategory, FontFamily, Page } from '@/types/api'

function font(family: string, category: FontCategory, url: string, italic?: string): FontFamily {
  return {
    id: family.toLowerCase(), family, category, scripts: ['latin'],
    is_variable: true, is_user_font: false, popularity: 9999,
    variants: [400, 500, 600, 700].flatMap(weight => [
      { weight, url, style: 'normal' as const },
      ...(italic ? [{ weight, url: italic, style: 'italic' as const }] : []),
    ]),
  }
}

const fonts = [
  font('Inter', 'sans-serif', inter),
  font('Nunito', 'sans-serif', nunito, nunitoItalic),
  font('Fraunces', 'serif', fraunces, frauncesItalic),
  ...templateFonts,
]

const glyphs = {
  Star: 'M12 2 15 9 22 9 16.5 14 19 22 12 17.5 5 22 7.5 14 2 9 9 9Z',
  Arrow: 'M3 9H13V4L22 12 13 20V15H3Z',
  Diamond: 'M12 2 22 12 12 22 2 12Z',
  Sparkle: 'M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z',
}

const pack: ElementPack = {
  id: 'doory-symbols', slug: 'doory-symbols', name: 'Symbols', kind: 'icon',
  thumbnail_url: null, element_count: Object.keys(glyphs).length,
  license: 'CC0-1.0', license_url: 'https://creativecommons.org/publicdomain/zero/1.0/',
  attribution: '', source_url: '',
}

const icons: ElementItem[] = Object.entries(glyphs).map(([name, path]) => ({
  id: name.toLowerCase(), name, kind: 'icon', style: 'filled', pack, tags: [],
  svg_url: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="${path}" fill="#302655"/></svg>`),
  width: 24, height: 24, colors: ['#302655'], is_recolorable: true,
}))

const matches = (value: string, q?: string) => !q || value.toLowerCase().includes(q.trim().toLowerCase())
const all = <T,>(results: T[]): Page<T> => ({ results, count: results.length, next: null, previous: null })

export function createCatalog(repo: LocalRepository): Pick<EditorServices, 'fonts' | 'elements' | 'templates'> {
  return {
    fonts: {
      async list(q) {
        return all(fonts.filter(f => matches(f.family, q.q)
          && (!q.category || q.category === f.category) && (!q.script || f.scripts.includes(q.script))))
      },
    },
    elements: {
      async packs() { return [pack] },
      async list(q) {
        return all(icons.filter(i => matches(i.name, q.q) && (!q.pack || q.pack === pack.slug)
          && (!q.kind || q.kind === i.kind) && (!q.style || q.style === i.style)))
      },
    },
    templates: artcraftTemplates(repo),
  }
}

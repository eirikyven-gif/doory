import anton400Normal from '@fontsource/anton/files/anton-latin-400-normal.woff2?url'
import archivo400Normal from '@fontsource/archivo/files/archivo-latin-400-normal.woff2?url'
import archivo700Normal from '@fontsource/archivo/files/archivo-latin-700-normal.woff2?url'
import oswald400Normal from '@fontsource/oswald/files/oswald-latin-400-normal.woff2?url'
import oswald700Normal from '@fontsource/oswald/files/oswald-latin-700-normal.woff2?url'
import pinyon400Normal from '@fontsource/pinyon-script/files/pinyon-script-latin-400-normal.woff2?url'
import crimson400Normal from '@fontsource/crimson-text/files/crimson-text-latin-400-normal.woff2?url'
import crimson400Italic from '@fontsource/crimson-text/files/crimson-text-latin-400-italic.woff2?url'
import crimson700Normal from '@fontsource/crimson-text/files/crimson-text-latin-700-normal.woff2?url'
import crimson700Italic from '@fontsource/crimson-text/files/crimson-text-latin-700-italic.woff2?url'
import greatVibes400Normal from '@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2?url'
import josefin400Normal from '@fontsource/josefin-sans/files/josefin-sans-latin-400-normal.woff2?url'
import josefin700Normal from '@fontsource/josefin-sans/files/josefin-sans-latin-700-normal.woff2?url'
import manrope400Normal from '@fontsource/manrope/files/manrope-latin-400-normal.woff2?url'
import manrope700Normal from '@fontsource/manrope/files/manrope-latin-700-normal.woff2?url'
import playfair400Normal from '@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff2?url'
import playfair400Italic from '@fontsource/playfair-display/files/playfair-display-latin-400-italic.woff2?url'
import playfair700Normal from '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2?url'
import playfair700Italic from '@fontsource/playfair-display/files/playfair-display-latin-700-italic.woff2?url'
import poppins400Normal from '@fontsource/poppins/files/poppins-latin-400-normal.woff2?url'
import poppins700Normal from '@fontsource/poppins/files/poppins-latin-700-normal.woff2?url'
import type { FontFamily } from '@/types/api'

const faces: Pick<FontFamily, 'id' | 'family' | 'category' | 'variants'>[] = [
  { id: 'anton', family: 'Anton', category: 'sans-serif', variants: [
    { weight: 400, style: 'normal', url: anton400Normal },
  ] },
  { id: 'archivo', family: 'Archivo', category: 'sans-serif', variants: [
    { weight: 400, style: 'normal', url: archivo400Normal },
    { weight: 700, style: 'normal', url: archivo700Normal },
  ] },
  { id: 'oswald', family: 'Oswald', category: 'sans-serif', variants: [
    { weight: 400, style: 'normal', url: oswald400Normal },
    { weight: 700, style: 'normal', url: oswald700Normal },
  ] },
  { id: 'pinyon-script', family: 'Pinyon Script', category: 'handwriting', variants: [
    { weight: 400, style: 'normal', url: pinyon400Normal },
  ] },
  { id: 'crimson-text', family: 'Crimson Text', category: 'serif', variants: [
    { weight: 400, style: 'normal', url: crimson400Normal },
    { weight: 400, style: 'italic', url: crimson400Italic },
    { weight: 700, style: 'normal', url: crimson700Normal },
    { weight: 700, style: 'italic', url: crimson700Italic },
  ] },
  { id: 'great-vibes', family: 'Great Vibes', category: 'handwriting', variants: [
    { weight: 400, style: 'normal', url: greatVibes400Normal },
  ] },
  { id: 'josefin-sans', family: 'Josefin Sans', category: 'sans-serif', variants: [
    { weight: 400, style: 'normal', url: josefin400Normal },
    { weight: 700, style: 'normal', url: josefin700Normal },
  ] },
  { id: 'manrope', family: 'Manrope', category: 'sans-serif', variants: [
    { weight: 400, style: 'normal', url: manrope400Normal },
    { weight: 700, style: 'normal', url: manrope700Normal },
  ] },
  { id: 'playfair-display', family: 'Playfair Display', category: 'serif', variants: [
    { weight: 400, style: 'normal', url: playfair400Normal },
    { weight: 400, style: 'italic', url: playfair400Italic },
    { weight: 700, style: 'normal', url: playfair700Normal },
    { weight: 700, style: 'italic', url: playfair700Italic },
  ] },
  { id: 'poppins', family: 'Poppins', category: 'sans-serif', variants: [
    { weight: 400, style: 'normal', url: poppins400Normal },
    { weight: 700, style: 'normal', url: poppins700Normal },
  ] },
]

export const templateFonts: FontFamily[] = faces.map(face => ({
  ...face, scripts: ['latin'], is_variable: false, is_user_font: false, popularity: 9999,
}))

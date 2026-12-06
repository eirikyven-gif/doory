import { copyFileSync, mkdirSync, renameSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import project from './package.json'

const here = (file: string) => fileURLToPath(new URL(file, import.meta.url))
const output = here('./dist-artcraft')
const fonts = ['inter', 'nunito', 'fraunces'].map(name => '@fontsource-variable/' + name)
fonts.push(...Object.keys(project.dependencies).filter(name => name.startsWith('@fontsource/')))

export default defineConfig({
  base: '/artcraft/apps/doory/',
  publicDir: false,
  plugins: [
    react(),
    {
      name: 'artcraft-distribution',
      closeBundle() {
        renameSync(`${output}/artcraft.html`, `${output}/index.html`)
        for (const name of ['LICENSE', 'NOTICE', 'AUTHORS.md', 'THIRD_PARTY.md']) {
          copyFileSync(here(`../${name}`), `${output}/${name}`)
        }
        mkdirSync(`${output}/licenses`, { recursive: true })
        for (const name of ['bundled-licenses.txt', 'siam-gpg.asc']) {
          copyFileSync(here(`../licenses/${name}`), `${output}/licenses/${name}`)
        }
        for (const name of fonts) {
          copyFileSync(here(`./node_modules/${name}/LICENSE`), `${output}/licenses/${name.split('/').at(-1)}-OFL.txt`)
        }
      },
    },
  ],
  resolve: { alias: { '@': here('./src') } },
  build: {
    outDir: output,
    rollupOptions: {
      input: { artcraft: here('./artcraft.html') },
      output: {
        manualChunks: id => id.includes('/node_modules/fabric/') ? 'fabric' : undefined,
      },
    },
  },
})

// Copies Excalidraw's fonts into public/excalidraw-assets so drawings work offline and
// without a CDN. The big CJK font (Xiaolai) is skipped to keep the image small.
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The package does not export package.json, so resolve its entry file and walk to dist/prod.
const entry = createRequire(import.meta.url).resolve('@excalidraw/excalidraw')
const src = join(entry.slice(0, entry.indexOf('/dist/') + 6), 'prod/fonts')
const dest = join(dirname(fileURLToPath(import.meta.url)), '../public/excalidraw-assets/fonts')
mkdirSync(dest, { recursive: true })
for (const family of readdirSync(src)) {
  if (family === 'Xiaolai' || existsSync(join(dest, family))) continue
  cpSync(join(src, family), join(dest, family), { recursive: true })
}

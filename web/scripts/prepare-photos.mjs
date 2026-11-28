// Copies ../fotos/*.jpg to public/fotos/ (resized to max 1400px wide if sharp is available).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = process.env.SEED_PHOTO_DIR ?? path.resolve(root, '..', 'fotos')
const dst = path.join(root, 'public', 'fotos')

if (!fs.existsSync(src)) process.exit(0)
const files = fs.readdirSync(src).filter((f) => /\.jpe?g$/i.test(f))
if (!files.length) process.exit(0)

let sharp = null
try {
  sharp = (await import('sharp')).default
} catch {}

fs.mkdirSync(dst, { recursive: true })
for (const f of files) {
  const out = path.join(dst, f.replace(/\.jpeg$/i, '.jpg').replace(/\.JPG$/, '.jpg'))
  const inp = path.join(src, f)
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(inp).mtimeMs) continue
  if (sharp) {
    await sharp(inp).rotate().resize({ width: 1400, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(out)
  } else {
    fs.copyFileSync(inp, out)
  }
}

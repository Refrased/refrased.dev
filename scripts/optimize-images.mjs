// Post-build image step (runs in CI after vite build + og-shells):
// 1. Frameboard/Livewall screenshots ship in source as base64 data URIs
//    (the GitHub connector snapshot push is UTF-8 only). Extract them to
//    real .webp files in dist so pages reference cacheable image URLs
//    instead of a ~400 KB JS chunk full of base64.
// 2. Recompress the home accordion artwork: source WebPs are near-lossless
//    quality (220 KB each); displayed at <=~440 CSS px wide, 512px/q70 is
//    visually identical at a fraction of the bytes.
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const kb = (n) => `${Math.round(n / 1024)} KB`

async function extractDataUris(sourceFile, outDir, nameFor) {
  const src = await readFile(join(root, sourceFile), 'utf8')
  const isSingle = outDir.endsWith('.webp')
  await mkdir(join(dist, isSingle ? dirname(outDir) : outDir), { recursive: true })
  let count = 0
  for (const m of src.matchAll(/"([A-Za-z0-9-]+)":\s*"data:image\/webp;base64,([A-Za-z0-9+/=]+)"/g)) {
    await writeFile(join(dist, outDir, nameFor(m[1])), Buffer.from(m[2], 'base64'))
    count++
  }
  // Default-export single image (accordion cards).
  const single = src.match(/export default "data:image\/webp;base64,([A-Za-z0-9+/=]+)"/)
  if (single) {
    await writeFile(join(dist, outDir), Buffer.from(single[1], 'base64'))
    count++
  }
  console.log(`extracted ${count} image(s) from ${sourceFile}`)
  return count
}

await extractDataUris('src/pages/frameboardImages.js', 'img/frameboard', (k) => `${k}.webp`)
await extractDataUris('src/data/frameboardCard.js', 'img/frameboard-card.webp', (k) => k)
await extractDataUris('src/data/livewallCard.js', 'img/livewall-card.webp', (k) => k)

try {
  const sharp = (await import('sharp')).default
  for (const name of ['ascii', 'pixel', 'tracker', 'freebies', 'games', 'reflay']) {
    const file = join(dist, 'img', `${name}.webp`)
    const before = (await stat(file)).size
    const out = await sharp(file).resize({ width: 512 }).webp({ quality: 70 }).toBuffer()
    if (out.length < before) {
      await writeFile(file, out)
      console.log(`recompressed ${name}.webp ${kb(before)} -> ${kb(out.length)}`)
    }
  }
} catch (e) {
  console.warn('sharp unavailable, skipping recompression:', e.message)
}

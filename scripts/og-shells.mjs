// Post-build: per-route OG shells + OG images.
// Crawlers (Instagram/Facebook/X/WhatsApp) don't run JS, so each project
// route gets a static dist/<route>/index.html = SPA bundle + correct
// og:title/description/image. OG jpgs are stored base64 (text) in
// scripts/og/ and decoded here, since the push route is text-only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

for (const name of ['og.jpg', 'og-frameboard.jpg', 'og-ascii.jpg', 'og-livewall.jpg']) {
  const b64 = readFileSync(join(root, 'scripts/og', name + '.b64'), 'utf8');
  writeFileSync(join(dist, name), Buffer.from(b64.replace(/\s/g, ''), 'base64'));
}

const routes = [
  {
    path: 'frameboard',
    title: 'Frameboard by Refrased — bookmarks, framed.',
    description:
      'Free, local-only Chrome new-tab bookmark boards. 8 arrangements, 18 styles, animated wallpapers. No account, no cloud, 653KB.',
    image: 'https://refrased.dev/og-frameboard.jpg',
    url: 'https://refrased.dev/frameboard',
  },
  {
    path: 'ascii',
    title: 'ASCII Cam by Refrased — your webcam, but ASCII.',
    description:
      'Drop a video or turn on your webcam and watch every pixel get retyped live. Colour/mono/blocks, Save PNG, Record WebM. Free, 100% local.',
    image: 'https://refrased.dev/og-ascii.jpg',
    url: 'https://refrased.dev/ascii',
  },
  {
    path: 'livewall',
    title: 'Livewall by Refrased — Wallpaper Engine, but free and light.',
    description:
      'Free, open-source live wallpapers for Windows: video, GIFs, shaders, gradients, clock. Pauses for games and battery, honest 40-90 MB per monitor. No account, MIT.',
    image: 'https://refrased.dev/og-livewall.jpg',
    url: 'https://refrased.dev/livewall',
  },
];

const shell = readFileSync(join(dist, 'index.html'), 'utf8');
const set = (html, re, value) => html.replace(re, value);

for (const r of routes) {
  let html = shell;
  html = set(html, /<title>[^<]*<\/title>/, `<title>${r.title}</title>`);
  html = set(html, /(<meta property="og:title" content=")[^"]*(")/, `$1${r.title}$2`);
  html = set(html, /(<meta property="og:description" content=")[^"]*(")/, `$1${r.description}$2`);
  html = set(html, /(<meta property="og:image" content=")[^"]*(")/, `$1${r.image}$2`);
  html = set(html, /(<meta property="og:url" content=")[^"]*(")/, `$1${r.url}$2`);
  html = set(html, /(<meta name="description" content=")[^"]*(")/, `$1${r.description}$2`);
  // index.html already carries twitter:* tags — replace, don't duplicate
  // (crawlers may read the first one, which would be the homepage's).
  html = set(html, /(<meta name="twitter:title" content=")[^"]*(")/, `$1${r.title}$2`);
  html = set(html, /(<meta name="twitter:description" content=")[^"]*(")/, `$1${r.description}$2`);
  html = set(html, /(<meta name="twitter:image" content=")[^"]*(")/, `$1${r.image}$2`);
  mkdirSync(join(dist, r.path), { recursive: true });
  writeFileSync(join(dist, r.path, 'index.html'), html);
  console.log('og shell:', r.path);
}
console.log('og images decoded');

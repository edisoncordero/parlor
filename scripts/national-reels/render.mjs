// Render the National Level highlight reels to MP4 (H.264) + JPEG posters.
// Usage: node scripts/national-reels/render.mjs [reelId ...]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '../..');
const out = path.join(root, 'public/national/media');
const FPS = 30;
const REELS = { champion: 7, psychology: 7, drivewise: 7, ffb: 7, walkaround: 7 };
const pick = process.argv.slice(2);
const ids = pick.length ? pick : Object.keys(REELS);

const b64 = (f, mime) => `data:${mime};base64,${fs.readFileSync(f).toString('base64')}`;
const html = `<!doctype html><html><body style="margin:0;background:#000"><canvas id="c" width="1280" height="720"></canvas><script>${fs.readFileSync(path.join(here, 'reels.js'), 'utf8')}</script></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.setContent(html);
await page.evaluate(([f, a, b]) => window.setup(f, { cover: a, skyline: b }), [
  b64(path.join(root, 'public/national/fonts/archivo.woff2'), 'font/woff2'),
  b64(path.join(here, 'cover.jpg'), 'image/jpeg'),
  b64(path.join(here, 'skyline.jpg'), 'image/jpeg'),
]);

for (const id of ids) {
  const D = REELS[id];
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', `reel-${id}-`));
  const n = Math.round(D * FPS);
  for (let i = 0; i < n; i++) {
    const data = await page.evaluate(([id, t, D]) => { window.render(id, t, D); return document.getElementById('c').toDataURL('image/jpeg', 0.93); }, [id, i / FPS, D]);
    fs.writeFileSync(path.join(tmp, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
  }
  const mp4 = path.join(out, `reel-${id}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.jpg'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
  fs.copyFileSync(path.join(tmp, `f${String(Math.round(n * 0.62)).padStart(4, '0')}.jpg`), path.join(out, `reel-${id}.jpg`));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(id, (fs.statSync(mp4).size / 1024).toFixed(0) + ' KB');
}
await browser.close();

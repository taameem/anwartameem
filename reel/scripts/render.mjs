// One-shot renderer: bundles the project and renders out/mymensingh_viral_reel.mp4
//   node scripts/render.mjs            -> full MP4
//   node scripts/render.mjs --stills   -> QA stills (out/stills/*.png) at key frames
//   node scripts/render.mjs --frames=0-299  -> partial range (preview)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const stills = args.includes('--stills');
const rangeArg = args.find((a) => a.startsWith('--frames='));
const out = path.join(root, 'out');
fs.mkdirSync(out, {recursive: true});

// Use a local Chrome / headless shell if provided (or the one pre-installed in this sandbox).
const candidates = [process.env.REMOTION_BROWSER, '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'];
const browserExecutable = candidates.find((p) => p && fs.existsSync(p)) ?? null;
// three.js needs WebGL: ANGLE (SwiftShader fallback) works headless on Linux/macOS/Windows.
const chromiumOptions = {gl: process.env.REMOTION_GL ?? 'angle'};

console.log('[render] bundling…');
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public')});
const composition = await selectComposition({serveUrl, id: 'MymensinghReel', browserExecutable, chromiumOptions});

if (stills) {
  const dir = path.join(out, 'stills');
  fs.mkdirSync(dir, {recursive: true});
  const frames = (process.env.FRAMES ?? '45,130,200,330,420,560,700,900,1080,1170,1300,1440,1560,1750').split(',').map(Number);
  for (const frame of frames) {
    const output = path.join(dir, `f${String(frame).padStart(4, '0')}.png`);
    await renderStill({serveUrl, composition, frame, output, browserExecutable, chromiumOptions});
    console.log('[still]', output);
  }
  process.exit(0);
}

const frameRange = rangeArg ? rangeArg.split('=')[1].split('-').map(Number) : null;
const outputLocation = path.join(out, frameRange ? 'preview.mp4' : 'mymensingh_viral_reel.mp4');
let last = -1;
await renderMedia({
  serveUrl,
  composition,
  codec: 'h264',
  crf: 18,
  pixelFormat: 'yuv420p',
  colorSpace: 'bt709',
  audioCodec: 'aac',
  audioBitrate: '192k',
  imageFormat: 'jpeg',
  jpegQuality: 92,
  outputLocation,
  frameRange,
  browserExecutable,
  chromiumOptions,
  concurrency: Number(process.env.CONCURRENCY ?? Math.max(1, Math.min(4, os.cpus().length))),
  onProgress: ({progress}) => {
    const pct = Math.floor(progress * 100);
    if (pct >= last + 5) {
      last = pct;
      console.log(`[render] ${pct}%`);
    }
  },
});
console.log('[render] done ->', outputLocation);

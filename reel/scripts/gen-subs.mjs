// Writes out/subtitles.srt and out/voiceover_script.txt from src/data/script.js.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {SCRIPT} from '../src/data/script.js';
import {buildCaptions, stripMarkup, framesToSrtTime} from '../src/lib/captions.js';

const FPS = 30;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
fs.mkdirSync(out, {recursive: true});

const caps = buildCaptions(SCRIPT);
const srt = caps
  .map((c, i) => `${i + 1}\n${framesToSrtTime(c.start, FPS)} --> ${framesToSrtTime(c.end, FPS)}\n${c.words.map((w) => w.text).join(' ')}\n`)
  .join('\n');
fs.writeFileSync(path.join(out, 'subtitles.srt'), srt);

const fmt = (f) => {
  const s = f / FPS;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};
const lines = [
  'MYMENSINGH vs DHAKA: 60s REEL / VOICEOVER SCRIPT',
  '1080x1920 · 30 fps · 1800 frames',
  '',
  'Record each block so it fits inside its time window. Drop the file in',
  'assets/voiceover.mp3 (or a 60 s talking-head take in assets/talking_head.mp4)',
  'and run `npm run build`. For exact caption sync, edit out/subtitles.srt to match',
  'your take and save it as assets/subtitles.srt.',
  '',
];
for (const s of SCRIPT) {
  const text = stripMarkup(s.vo);
  const words = text.split(/\s+/).length;
  const secs = (s.to - s.from) / FPS;
  lines.push(`[${fmt(s.from)} – ${fmt(s.to)}] frames ${s.from}–${s.to} · ${s.title}`);
  lines.push(`(${words} words in ${secs}s ≈ ${(words / secs).toFixed(1)} words/sec)`);
  lines.push(text, '');
}
fs.writeFileSync(path.join(out, 'voiceover_script.txt'), lines.join('\n'));
console.log(`[subs] ${caps.length} caption cues -> out/subtitles.srt, out/voiceover_script.txt`);

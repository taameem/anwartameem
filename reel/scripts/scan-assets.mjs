// Scans ./assets for user media and links it into public/assets so Remotion can serve it.
// Writes src/generated/manifest.json, which the composition reads.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseSrt} from '../src/lib/captions.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = path.join(root, 'assets');
const publicDir = path.join(root, 'public', 'assets');
fs.rmSync(publicDir, {recursive: true, force: true});
fs.mkdirSync(publicDir, {recursive: true});

const files = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
const VIDEO = /\.(mp4|mov|webm|m4v)$/i;
const AUDIO = /\.(mp3|wav|m4a|aac|ogg)$/i;
const find = (re) => files.find((f) => re.test(f)) ?? null;

const link = (f) => {
  if (!f) return null;
  const src = path.join(assetsDir, f);
  const dst = path.join(publicDir, f);
  // Hard link (no extra disk) or copy: Remotion's bundler does not serve symlinks.
  try {
    fs.linkSync(src, dst);
  } catch {
    fs.copyFileSync(src, dst);
  }
  return `assets/${f}`;
};

const talkingHead = find(/^(talking[_-]?head|th|main)\.(mp4|mov|webm|m4v)$/i);
const amarDesh = find(/^amar[_-]?desh.*\.(mp4|mov|webm|m4v)$/i);
const broll = files.filter((f) => /^b[_-]?roll/i.test(f) && VIDEO.test(f)).sort();
const voiceover = find(/^(voiceover|vo|voice)\.(mp3|wav|m4a|aac|ogg)$/i);
const bgm = find(/^(bgm|music)\.(mp3|wav|m4a|aac|ogg)$/i);
const srtFile = find(/\.srt$/i);

const manifest = {
  talkingHead: link(talkingHead),
  broll: (broll.length ? broll : amarDesh ? [amarDesh] : []).map(link),
  voiceover: link(voiceover),
  bgm: link(bgm),
  srt: srtFile ? parseSrt(fs.readFileSync(path.join(assetsDir, srtFile), 'utf8')) : null,
  // speech span per scene (from scripts/build-voiceover.mjs) so captions follow the real voice
  voTiming: voiceover && fs.existsSync(path.join(assetsDir, 'vo', 'timing.json')) ? JSON.parse(fs.readFileSync(path.join(assetsDir, 'vo', 'timing.json'), 'utf8')) : null,
};
fs.writeFileSync(path.join(root, 'src/generated/manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const unused = files.filter(
  (f) => ![talkingHead, amarDesh, voiceover, bgm, srtFile, ...broll].includes(f) && (VIDEO.test(f) || AUDIO.test(f)),
);
console.log('[assets] talking head :', talkingHead ?? '— (animated placeholder)');
console.log('[assets] b-roll       :', manifest.broll.length ? manifest.broll.join(', ') : '— (animated placeholder)');
console.log('[assets] voiceover    :', voiceover ?? '— (none; run with captions + SFX only)');
console.log('[assets] bgm          :', bgm ?? '— (none)');
console.log('[assets] subtitles    :', srtFile ? `${srtFile} (${manifest.srt.length} cues, overrides auto timing)` : manifest.voTiming ? 'word-synced to the voiceover (assets/vo/timing.json)' : 'auto-timed from src/data/script.js');
if (unused.length) console.log('[assets] ignored (rename to use):', unused.join(', '));

// Builds the 60 s voice track from per-scene clips and RETIMES THE REEL to it.
//
// Input  (assets/vo/):  <sceneId>.mp3|wav   + optional <sceneId>.words.json
//                       (word timestamps: {words:[{text,start,end}]} in seconds, e.g. from
//                        ElevenLabs or any forced aligner). Without it the whole clip is used.
// Output: assets/voiceover.wav          60 s, loudness-normalised (-14 LUFS), clips back to back
//         assets/vo/timing.json         {tempo, scenes:[{id,from,to}], words:{id:[frame,...]}}
//
// The clips are sped up by ONE common factor (pitch preserved) just enough to fit 60 s,
// then every scene is resized to its own narration. The composition stretches each
// scene's animation to the new length, and captions use the real word timings.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {SCRIPT} from '../src/data/script.js';
import {parseMarkup} from '../src/lib/captions.js';

const FPS = 30;
const TOTAL = SCRIPT.at(-1).to / FPS; // 60 s
const FIRST_LEAD = 0.08; // s before the very first word
const GAP = 0.22; // s of air between scenes
const END_PAD = 0.45; // s after the last word
const CUT_BEFORE = 0.12; // a scene cut lands this long before its first word
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const voDir = path.join(root, 'assets', 'vo');
const tmp = path.join(root, '.cache', 'vo');
fs.mkdirSync(tmp, {recursive: true});

const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
const probe = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
const files = fs.existsSync(voDir) ? fs.readdirSync(voDir) : [];

const clips = SCRIPT.map((s) => {
  const file = files.find((f) => new RegExp(`^${s.id}\\.(mp3|wav|m4a)$`, 'i').test(f));
  if (!file) return null;
  const wf = path.join(voDir, `${s.id}.words.json`);
  const words = fs.existsSync(wf) ? JSON.parse(fs.readFileSync(wf, 'utf8')).words : null;
  const full = probe(path.join(voDir, file));
  const s0 = words ? Math.max(0, words[0].start - 0.02) : 0;
  const s1 = words ? Math.min(full, words.at(-1).end + 0.06) : full;
  return {scene: s, file: path.join(voDir, file), words, s0, s1, len: s1 - s0};
});

if (clips.some((c) => !c)) {
  if (clips.every((c) => !c)) console.log('[vo] no clips in assets/vo, skipping');
  else console.log('[vo] need one clip per scene (' + SCRIPT.map((s) => s.id).join(', ') + '), skipping');
  fs.rmSync(path.join(voDir, 'timing.json'), {force: true});
  process.exit(0);
}

const speech = clips.reduce((a, c) => a + c.len, 0);
const avail = TOTAL - FIRST_LEAD - GAP * (clips.length - 1) - END_PAD;
const tempo = Math.max(1, speech / avail);

// Lay the clips out back to back.
let t = FIRST_LEAD;
for (const c of clips) {
  c.at = t;
  c.dur = c.len / tempo;
  t += c.dur + GAP;
}
// Scene boundaries follow the narration.
const scenes = clips.map((c, i) => ({
  id: c.scene.id,
  from: i === 0 ? 0 : Math.round((c.at - CUT_BEFORE) * FPS),
  to: i === clips.length - 1 ? Math.round(TOTAL * FPS) : Math.round((clips[i + 1].at - CUT_BEFORE) * FPS),
}));

// Map each script word (with its highlight markup) onto the spoken words (LCS alignment),
// so the captions keep their digits/colours but follow the real voice.
const norm = (w) => w.replace(/[,।!?—:;'"‘’“”-]/g, '').trim();
const align = (script, spoken) => {
  const a = script.map((w) => norm(w.text));
  const b = spoken.map((w) => norm(w.text));
  const L = Array.from({length: a.length + 1}, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const anchor = new Array(a.length).fill(null);
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) (anchor[i] = j), i++, j++;
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  // Interpolate unmatched words (e.g. "৭৭" vs "সাতাত্তর") between the surrounding anchors.
  const times = new Array(a.length);
  for (let i = 0; i < a.length; i++) {
    if (anchor[i] != null) {
      times[i] = spoken[anchor[i]].start;
      continue;
    }
    let p = i - 1;
    while (p >= 0 && anchor[p] == null) p--;
    let n = i + 1;
    while (n < a.length && anchor[n] == null) n++;
    const tp = p >= 0 ? spoken[anchor[p]].end : spoken[0].start;
    const tn = n < a.length ? spoken[anchor[n]].start : spoken.at(-1).end;
    times[i] = tp + ((tn - tp) * (i - p - 1 + 0.5)) / (n - p - 1);
  }
  return times;
};

const words = {};
for (const c of clips) {
  const scriptWords = parseMarkup(c.scene.vo);
  const rel = c.words ? align(scriptWords, c.words) : scriptWords.map((_, i) => c.s0 + (c.len * i) / scriptWords.length);
  words[c.scene.id] = rel.map((s) => Math.round((c.at + (s - c.s0) / tempo) * FPS));
}

// Render the track.
const parts = clips.map((c) => {
  const out = path.join(tmp, `${c.scene.id}.wav`);
  ff(['-i', c.file, '-af', `atrim=${c.s0}:${c.s1},asetpts=PTS-STARTPTS,atempo=${tempo.toFixed(5)},afade=t=in:d=0.01,afade=t=out:st=${Math.max(0, c.dur - 0.04).toFixed(3)}:d=0.04`, '-ar', '48000', '-ac', '1', out]);
  return {out, at: c.at};
});
const inputs = parts.flatMap((p) => ['-i', p.out]);
const delays = parts.map((p, i) => `[${i}]adelay=${Math.round(p.at * 1000)}:all=1[a${i}]`).join(';');
const graph = `${delays};${parts.map((_, i) => `[a${i}]`).join('')}amix=inputs=${parts.length}:normalize=0,highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-14:TP=-1.5:LRA=9,apad,atrim=0:${TOTAL}[out]`;
ff([...inputs, '-filter_complex', graph, '-map', '[out]', '-ar', '48000', '-ac', '2', path.join(root, 'assets', 'voiceover.wav')]);

fs.writeFileSync(path.join(voDir, 'timing.json'), JSON.stringify({tempo: +tempo.toFixed(4), scenes, words}) + '\n');
console.log(`[vo] speech ${speech.toFixed(2)}s -> tempo ${tempo.toFixed(3)}x to fit ${TOTAL}s${tempo > 1.35 ? '  !! fast, consider trimming the script' : ''}`);
for (const s of scenes) console.log(`[vo]   ${s.id.padEnd(8)} frames ${s.from}-${s.to} (${((s.to - s.from) / FPS).toFixed(2)}s)`);
console.log('[vo] wrote assets/voiceover.wav + assets/vo/timing.json');

// Synthesizes the subtle SFX kit (whoosh, pop, impact, ding, riser) as WAV,
// so the reel has no third-party audio licensing to worry about.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'public', 'sfx');
fs.mkdirSync(dir, {recursive: true});
const SR = 44100;

let seed = 1337;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

function writeWav(name, samples) {
  const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9);
  const norm = 0.89 / peak;
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * norm * 32767))), 44 + i * 2));
  fs.writeFileSync(path.join(dir, `${name}.wav`), buf);
}

const make = (sec, fn) => Array.from({length: Math.round(sec * SR)}, (_, i) => fn(i / SR, i));

// Whoosh: noise through a sweeping resonant band-pass, bell envelope.
{
  const d = 0.55;
  let lp1 = 0, lp2 = 0;
  writeWav('whoosh', make(d, (t) => {
    const p = t / d;
    const fc = 300 + 3200 * Math.sin(Math.PI * p) ** 2;
    const a = 1 - Math.exp((-2 * Math.PI * fc) / SR);
    lp1 += a * (rand() - lp1);
    lp2 += a * 0.35 * (lp1 - lp2);
    const env = Math.sin(Math.PI * Math.min(1, p * 1.15)) ** 2;
    return (lp1 - lp2) * env;
  }));
}
// Pop: fast pitch-drop sine with a tiny click.
{
  let ph = 0;
  writeWav('pop', make(0.14, (t) => {
    const f = 260 + 900 * Math.exp(-t * 45);
    ph += (2 * Math.PI * f) / SR;
    return Math.sin(ph) * Math.exp(-t * 32) + (t < 0.003 ? rand() * 0.4 : 0);
  }));
}
// Impact: sub thump + filtered noise burst.
{
  let ph = 0, lp = 0;
  writeWav('impact', make(0.7, (t) => {
    const f = 45 + 80 * Math.exp(-t * 18);
    ph += (2 * Math.PI * f) / SR;
    lp += 0.08 * (rand() - lp);
    return Math.sin(ph) * Math.exp(-t * 6) * 0.9 + lp * Math.exp(-t * 22) * 2.2;
  }));
}
// Ding: soft bell partials.
writeWav('ding', make(0.9, (t) =>
  [[1318.5, 1], [2637, 0.35], [3951, 0.15], [1975.5, 0.25]].reduce(
    (s, [f, g]) => s + g * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (4 + f / 900)), 0,
  ) * Math.min(1, t * 400),
));
// Riser: rising filtered noise + sine sweep.
{
  const d = 1.3;
  let lp = 0, ph = 0;
  writeWav('riser', make(d, (t) => {
    const p = t / d;
    const a = 0.02 + 0.5 * p * p;
    lp += a * (rand() - lp);
    ph += (2 * Math.PI * (180 + 900 * p * p)) / SR;
    const env = p ** 2 * (p > 0.95 ? (1 - p) / 0.05 : 1);
    return (lp * 0.8 + Math.sin(ph) * 0.25) * env;
  }));
}
console.log('[sfx] wrote', fs.readdirSync(dir).join(', '));

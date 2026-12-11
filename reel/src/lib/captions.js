/**
 * Caption engine (plain JS so Node scripts can share it).
 * Turns the marked-up VO script into timed caption chunks with
 * per-word timing (frames) and highlight colors.
 */

const BREAK_AFTER = /[,।!?—:;]$/;
const MAX_WORDS = 4;
const MAX_CHARS = 28;

/** Parse "{y|text}" markup into [{text, color}] words. */
export function parseMarkup(vo) {
  const normalized = vo.replace(/—\s*/g, '— ').replace(/\s+/g, ' ').trim();
  const words = [];
  const re = /\{([ygr])\|([^}]+)\}|(\S+)/g;
  let m;
  while ((m = re.exec(normalized))) {
    if (m[1]) {
      for (const w of m[2].trim().split(/\s+/)) words.push({text: w, color: m[1]});
    } else {
      words.push({text: m[3], color: null});
    }
  }
  // Glue a trailing color-less punctuation-only token to the previous word.
  return words.reduce((acc, w) => {
    if (/^[,।!?—]+$/.test(w.text) && acc.length) {
      acc[acc.length - 1] = {...acc[acc.length - 1], text: acc[acc.length - 1].text + w.text};
    } else acc.push(w);
    return acc;
  }, []);
}

export const stripMarkup = (vo) => parseMarkup(vo).map((w) => w.text).join(' ');

/** Group words into caption chunks. */
export function chunkWords(words) {
  const chunks = [];
  let cur = [];
  const len = (arr) => arr.reduce((s, w) => s + w.text.length + 1, 0);
  for (const w of words) {
    if (cur.length && (cur.length >= MAX_WORDS || len(cur) + w.text.length > MAX_CHARS)) {
      chunks.push(cur);
      cur = [];
    }
    cur.push(w);
    if (BREAK_AFTER.test(w.text)) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur);
  // Merge a dangling single word into the previous chunk when it still fits.
  const merged = [];
  for (const c of chunks) {
    const prev = merged[merged.length - 1];
    if (prev && c.length === 1 && !BREAK_AFTER.test(prev[prev.length - 1].text) && prev.length < MAX_WORDS + 1) {
      prev.push(...c);
    } else merged.push(c);
  }
  return merged;
}

/** Distribute a scene's words over its frame window by reading weight. */
export function timeScene(scene, {padStart = 4, padEnd = 6, speech = null} = {}) {
  const words = parseMarkup(scene.vo);
  const chunks = chunkWords(words);
  const weight = (w) => w.text.length + 3 + (BREAK_AFTER.test(w.text) ? 7 : 0);
  const total = words.reduce((s, w) => s + weight(w), 0);
  // With a real voice track, spread words over the measured speech span instead of the scene.
  const start = speech ? speech.from : scene.from + padStart;
  const span = (speech ? speech.to : scene.to - padEnd) - start;
  let acc = 0;
  const timed = [];
  for (const chunk of chunks) {
    const tw = chunk.map((w) => {
      const t = start + (acc / total) * span;
      acc += weight(w);
      return {...w, start: Math.round(t)};
    });
    timed.push({start: tw[0].start, end: Math.round(start + (acc / total) * span), words: tw, scene: scene.id});
  }
  // Each chunk stays until the next one starts (no flicker gaps).
  for (let i = 0; i < timed.length - 1; i++) timed[i].end = timed[i + 1].start;
  timed[timed.length - 1].end = scene.to;
  return timed;
}

/**
 * Build all caption chunks. With `wordFrames` ({sceneId: [frame per script word]}, from
 * scripts/build-voiceover.mjs) every word lights up exactly when it is spoken; otherwise
 * words are spread over each scene by reading weight.
 */
/** @param {any[]} script @param {Record<string, number[]> | null} [wordFrames] */
export function buildCaptions(script, wordFrames = null) {
  if (!wordFrames) return script.flatMap((s) => timeScene(s));
  const all = [];
  for (const s of script) {
    const frames = wordFrames[s.id];
    if (!frames) {
      all.push(...timeScene(s));
      continue;
    }
    let k = 0;
    for (const chunk of chunkWords(parseMarkup(s.vo))) {
      const words = chunk.map((w) => ({...w, start: frames[k++]}));
      all.push({start: Math.max(0, words[0].start - 2), end: 0, words, scene: s.id});
    }
  }
  for (let i = 0; i < all.length; i++) all[i].end = i < all.length - 1 ? all[i + 1].start : script.at(-1).to;
  return all;
}

/** Captions from a user-supplied SRT (already parsed to {start,end,text} in seconds). */
export function captionsFromSrt(cues, fps) {
  return cues.map((c) => {
    const words = parseMarkup(c.text);
    const s = Math.round(c.start * fps);
    const e = Math.round(c.end * fps);
    const dur = Math.max(1, e - s);
    const totalLen = words.reduce((a, w) => a + w.text.length + 2, 0);
    let acc = 0;
    return {
      start: s,
      end: e,
      words: words.map((w) => {
        const t = s + Math.round((acc / totalLen) * dur * 0.9);
        acc += w.text.length + 2;
        return {...w, start: t};
      }),
    };
  });
}

/** Parse an .srt file body to [{start,end,text}] in seconds. */
export function parseSrt(body) {
  const toSec = (t) => {
    const [h, m, rest] = t.trim().split(':');
    const [s, ms] = rest.split(/[,.]/);
    return +h * 3600 + +m * 60 + +s + +ms / 1000;
  };
  return body
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((block) => {
      const lines = block.trim().split('\n');
      const i = lines.findIndex((l) => l.includes('-->'));
      if (i < 0) return null;
      const [a, b] = lines[i].split('-->');
      return {start: toSec(a), end: toSec(b), text: lines.slice(i + 1).join(' ')};
    })
    .filter(Boolean);
}

export function framesToSrtTime(frame, fps) {
  const ms = Math.round((frame / fps) * 1000);
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
}

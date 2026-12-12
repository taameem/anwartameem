import {useCurrentFrame} from 'remotion';
import {SCRIPT} from '../data/script.js';
import manifest from '../generated/manifest.json';

/**
 * Design timeline (src/data/script.js) vs real timeline (retimed to the voiceover by
 * scripts/build-voiceover.mjs). Scenes are animated in DESIGN frames; when the voice
 * track changes a scene's length, its animation is stretched to fit via useT()/sf().
 */
type Span = {id: string; from: number; to: number};
export const DESIGN: Span[] = SCRIPT.map(({id, from, to}) => ({id, from, to}));
const timing = (manifest as {voTiming?: {scenes?: Span[]; words?: Record<string, number[]>}}).voTiming ?? null;
export const REAL: Span[] = timing?.scenes ?? DESIGN;
export const WORD_FRAMES: Record<string, number[]> | null = timing?.words ?? null;

const byId = (list: Span[]) => Object.fromEntries(list.map((s) => [s.id, s]));
const D = byId(DESIGN);
const R = byId(REAL);

/** design frames per real frame, per scene */
export const SCALE: Record<string, number> = Object.fromEntries(DESIGN.map((d) => [d.id, (d.to - d.from) / (R[d.id].to - R[d.id].from)]));

/** Scene-local frame in DESIGN units (use instead of useCurrentFrame inside scenes). */
export const useT = (id: string) => useCurrentFrame() * SCALE[id];

/** Design-local frame count -> real-local frame count (for <Sequence from/durationInFrames>). */
export const sf = (id: string, n: number) => Math.round(n / SCALE[id]);

/** Global design frame -> global real frame (SFX cues, talking-head ranges, b-roll cuts). */
export const toReal = (frame: number) => {
  const d = DESIGN.find((s) => frame >= s.from && frame < s.to) ?? DESIGN[DESIGN.length - 1];
  const r = R[d.id];
  return Math.round(r.from + ((frame - d.from) / (d.to - d.from)) * (r.to - r.from));
};

export const designScene = (id: string) => D[id];
export const realScene = (id: string) => R[id];

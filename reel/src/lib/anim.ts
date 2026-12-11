import {Easing, interpolate, spring} from 'remotion';

export const FPS = 30;

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** 0→1 spring that starts at `delay`. */
export const pop = (frame: number, delay = 0, config: Partial<{damping: number; stiffness: number; mass: number}> = {}) =>
  spring({frame: frame - delay, fps: FPS, config: {damping: 13, stiffness: 160, mass: 0.8, ...config}});

/** Eased 0→1 ramp. */
export const ramp = (frame: number, start: number, dur: number, easing = Easing.bezier(0.22, 1, 0.36, 1)) =>
  interpolate(frame, [start, start + dur], [0, 1], {...clamp, easing});

/** 1 → 0 fade at the end of a window. */
export const out = (frame: number, end: number, dur = 8) => interpolate(frame, [end - dur, end], [1, 0], clamp);

/** Small deterministic shake. */
export const shake = (frame: number, start: number, dur = 10, amp = 14) => {
  const p = (frame - start) / dur;
  if (p < 0 || p > 1) return {x: 0, y: 0};
  const k = (1 - p) * amp;
  return {x: Math.sin(frame * 2.7) * k, y: Math.cos(frame * 3.3) * k};
};

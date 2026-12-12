import React, {useMemo} from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {COLORS, FONT_STACK, SAFE} from '../config';
import {SCRIPT} from '../data/script.js';
import {buildCaptions, captionsFromSrt} from '../lib/captions.js';
import manifest from '../generated/manifest.json';
import {pop} from '../lib/anim';
import {WORD_FRAMES} from '../lib/timeline';

type Word = {text: string; color: 'y' | 'g' | 'r' | null; start: number};
type Chunk = {start: number; end: number; words: Word[]};

const COLOR = {y: COLORS.yellow, g: COLORS.green, r: COLORS.red} as const;

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const chunks: Chunk[] = useMemo(
    () => (manifest.srt ? captionsFromSrt(manifest.srt, 30) : buildCaptions(SCRIPT, WORD_FRAMES)) as Chunk[],
    [],
  );
  const chunk = chunks.find((c) => frame >= c.start && frame < c.end);
  if (!chunk) return null;
  const local = frame - chunk.start;
  const enter = pop(local, 0, {damping: 14, stiffness: 220});
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: SAFE.captionBottom,
        display: 'flex',
        justifyContent: 'center',
        padding: `0 ${SAFE.side + 20}px`,
      }}
    >
      <div
        style={{
          maxWidth: 900,
          padding: '14px 34px 20px',
          borderRadius: 30,
          background: 'rgba(2, 6, 23, 0.62)',
          boxShadow: '0 18px 50px rgba(0,0,0,0.45)',
          textAlign: 'center',
          fontFamily: FONT_STACK,
          fontWeight: 700,
          fontSize: 62,
          lineHeight: 1.38,
          color: '#fff',
          transform: `translateY(${(1 - enter) * 26}px) scale(${0.88 + enter * 0.12})`,
          opacity: Math.min(1, enter * 1.6),
        }}
      >
        {chunk.words.map((w, i) => {
          const lit = interpolate(frame, [w.start - 2, w.start + 3], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          const bump = w.color ? pop(frame, w.start, {damping: 9, stiffness: 260}) : 1;
          const scale = w.color ? 1 + 0.12 * Math.max(0, 1 - Math.abs(1 - bump)) * (frame - w.start < 12 ? 1 : 0) : 1;
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                margin: '0 9px',
                color: w.color ? COLOR[w.color] : '#fff',
                opacity: 0.42 + 0.58 * lit,
                transform: `scale(${scale})`,
                WebkitTextStroke: '9px #000',
                paintOrder: 'stroke fill',
                textShadow: w.color && lit > 0.5 ? `0 0 26px ${COLOR[w.color]}88, 0 4px 0 #000` : '0 4px 0 #000',
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

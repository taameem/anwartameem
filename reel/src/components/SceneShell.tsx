import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp} from '../lib/anim';

/**
 * Wraps each scene with a whip-in (scale + blur + light streak) and a quick exit,
 * giving every cut the same professional "kinetic" punctuation.
 * When `compact` (talking-head on screen) the overlay is scaled into the top zone.
 */
export const SceneShell: React.FC<{children: React.ReactNode; compact?: boolean; inDur?: number; outDur?: number}> = ({
  children,
  compact,
  inDur = 9,
  outDur = 6,
}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const pIn = inDur === 0 ? 1 : interpolate(f, [0, inDur], [0, 1], clamp);
  const pOut = interpolate(f, [durationInFrames - outDur, durationInFrames], [0, 1], clamp);
  const blur = (1 - pIn) * 18 + pOut * 14;
  const scale = (1 + (1 - pIn) * 0.06) * (1 + pOut * 0.05);
  const streak = inDur === 0 ? 0 : interpolate(f, [0, 4, 10], [0.0, 0.55, 0], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
          opacity: Math.min(pIn * 1.4, 1 - pOut),
          transform: `scale(${scale})${compact ? ' translateY(-120px) scale(0.84)' : ''}`,
          transformOrigin: compact ? '50% 0%' : '50% 50%',
        }}
      >
        {children}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background: 'linear-gradient(100deg, transparent 30%, rgba(255,255,255,0.9) 50%, transparent 70%)',
          opacity: streak,
          transform: `translateX(${interpolate(f, [0, 10], [-900, 900], clamp)}px)`,
          mixBlendMode: 'screen',
        }}
      />
    </AbsoluteFill>
  );
};

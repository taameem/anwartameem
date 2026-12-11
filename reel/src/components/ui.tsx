import React from 'react';
import {COLORS, FONT_STACK} from '../config';

export const Emoji: React.FC<{children: string; size?: number}> = ({children, size}) => (
  <span style={{fontFamily: "'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif", fontSize: size, lineHeight: 1}}>{children}</span>
);

export const Glass: React.FC<{style?: React.CSSProperties; children: React.ReactNode; glow?: string}> = ({style, children, glow}) => (
  <div
    style={{
      background: 'linear-gradient(160deg, rgba(30,41,59,0.82), rgba(15,23,42,0.88))',
      border: `2px solid ${glow ? glow + '66' : COLORS.panelBorder}`,
      borderRadius: 36,
      boxShadow: `0 30px 80px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.08)${glow ? `, 0 0 60px ${glow}33` : ''}`,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Pill: React.FC<{color?: string; style?: React.CSSProperties; children: React.ReactNode}> = ({color = COLORS.yellow, style, children}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 14,
      padding: '12px 28px',
      borderRadius: 999,
      border: `2px solid ${color}`,
      background: `${color}1f`,
      color,
      fontFamily: FONT_STACK,
      fontWeight: 700,
      fontSize: 36,
      lineHeight: 1.3,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Heavy headline text with outline for legibility over any background. */
export const Headline: React.FC<{style?: React.CSSProperties; children: React.ReactNode; size?: number}> = ({style, children, size = 76}) => (
  <div
    style={{
      fontFamily: FONT_STACK,
      fontWeight: 700,
      fontSize: size,
      lineHeight: 1.32,
      color: COLORS.text,
      textAlign: 'center',
      WebkitTextStroke: '8px rgba(0,0,0,0.85)',
      paintOrder: 'stroke fill',
      textShadow: '0 8px 30px rgba(0,0,0,0.6)',
      ...style,
    }}
  >
    {children}
  </div>
);

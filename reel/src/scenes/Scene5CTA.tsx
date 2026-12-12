import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {COLORS, FONT_STACK} from '../config';
import {clamp, pop, ramp} from '../lib/anim';
import {sf, useT} from '../lib/timeline';
import {Emoji, Glass, Headline} from '../components/ui';

const Option: React.FC<{emoji: string; title: string; sub: string; color: string; glow: number}> = ({emoji, title, sub, color, glow}) => (
  <Glass glow={color} style={{width: 410, padding: '30px 20px 34px', textAlign: 'center', fontFamily: FONT_STACK, fontWeight: 700, boxShadow: `0 0 ${30 + glow * 70}px ${color}${glow > 0.5 ? '88' : '44'}`, transform: `scale(${1 + glow * 0.05})`}}>
    <Emoji size={96}>{emoji}</Emoji>
    <div style={{fontSize: 58, color, marginTop: 8}}>{title}</div>
    <div style={{fontSize: 30, color: '#CBD5E1', fontWeight: 600}}>{sub}</div>
  </Glass>
);

export const Scene5CTA: React.FC = () => {
  const f = useT('cta');
  const zoom = interpolate(f, [0, 300], [1, 1.08]);
  const h = pop(f, 4, {damping: 12});
  const cards = pop(f, 22, {damping: 14});
  const swap = ramp(f, 190, 16);
  const share = pop(f, 198, {damping: 13});
  const cm = pop(f, 150, {damping: 9, stiffness: 220});
  const alt = (Math.sin(f / 9) + 1) / 2;
  return (
    <AbsoluteFill style={{transform: `scale(${zoom})`}}>
      <div style={{position: 'absolute', top: 240, left: 0, right: 0, transform: `scale(${interpolate(h, [0, 1], [1.4, 1])})`, opacity: Math.min(1, h * 2)}}>
        <Headline size={104}>
          <span style={{color: COLORS.red}}>ঢাকা</span> নাকি
        </Headline>
        <Headline size={104} style={{color: COLORS.green}}>
          নিজের শহর?
        </Headline>
      </div>
      <div style={{position: 'absolute', top: 600, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24, opacity: cards * (1 - swap), transform: `translateY(${(1 - cards) * 120 - swap * 80}px)`}}>
        <Option emoji="🏙️" title="ঢাকা" sub="৭৭,২৭৬ টাকা / মাস" color={COLORS.red} glow={alt} />
        <Option emoji="🏡" title="নিজের শহর" sub="কম খরচ + গ্লোবাল কাজ" color={COLORS.green} glow={1 - alt} />
      </div>
      <div style={{position: 'absolute', top: 600, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: Math.min(1, share * 2) * (f > 190 ? 1 : 0), transform: `perspective(1400px) rotateX(${(1 - share) * 50}deg)`}}>
        <Glass glow={COLORS.blue} style={{width: 880, padding: '34px 44px', textAlign: 'center', fontFamily: FONT_STACK, fontWeight: 700}}>
          <Emoji size={80}>📤</Emoji>
          <div style={{fontSize: 50, color: '#fff', marginTop: 10, lineHeight: 1.35}}>
            শেয়ার করুন সেই বন্ধুকে—
            <br />
            <span style={{color: COLORS.blue}}>যে ঢাকায় শিফট করার কথা ভাবছে!</span>
          </div>
        </Glass>
      </div>
      <div style={{position: 'absolute', top: 990, left: 0, right: 0, transform: `scale(${cm})`, opacity: Math.min(1, cm * 2)}}>
        <Headline size={84} style={{color: COLORS.yellow}}>
          কমেন্টে জানান <Emoji size={76}>👇</Emoji>
        </Headline>
      </div>
      <div style={{position: 'absolute', top: 1125, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: ramp(f, 158, 10)}}>
        {[0, 1, 2].map((i) => {
          const ph = ((f - i * 6) % 30) / 30;
          return (
            <svg key={i} width={120} height={70} viewBox="0 0 120 70" style={{opacity: interpolate(ph, [0, 0.3, 1], [0.15, 1, 0.15], clamp), transform: `translateY(${Math.sin(f / 6) * 10}px)`, marginTop: -8}}>
              <polyline points="14,12 60,56 106,12" fill="none" stroke={COLORS.yellow} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" style={{filter: `drop-shadow(0 0 12px ${COLORS.yellow})`}} />
            </svg>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

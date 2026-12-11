import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {COLORS, FONT_STACK} from '../config';
import {clamp, pop, ramp, shake} from '../lib/anim';
import {sf, useT} from '../lib/timeline';
import {bnNum} from '../lib/bn';
import {Emoji, Glass, Headline, Pill} from '../components/ui';
import {DHAKA, MYMENSINGH} from '../data/study';

const Row: React.FC<{city: string; value: number; color: string; mark: string; delay: number; dir: 1 | -1}> = ({city, value, color, mark, delay, dir}) => {
  const f = useT('hook');
  const p = pop(f, delay, {damping: 15, stiffness: 140});
  const count = interpolate(f, [delay + 4, delay + 34], [0, value], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  const markPop = pop(f, delay + 34, {damping: 8, stiffness: 240});
  return (
    <div
      style={{
        transform: `perspective(1400px) translateX(${(1 - p) * 700 * dir}px) rotateY(${(1 - p) * -35 * dir}deg)`,
        opacity: Math.min(1, p * 1.5),
      }}
    >
      <Glass glow={color} style={{padding: '30px 44px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: 900}}>
        <div style={{fontFamily: FONT_STACK, fontWeight: 700, fontSize: 64, color: COLORS.text}}>{city}:</div>
        <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
          <span style={{fontFamily: FONT_STACK, fontWeight: 700, fontSize: 78, color, textShadow: `0 0 34px ${color}88`, fontVariantNumeric: 'tabular-nums'}}>
            {bnNum(count)} <span style={{fontSize: 52}}>টাকা</span>
          </span>
          <span style={{display: 'inline-block', transform: `scale(${markPop})`}}>
            <Emoji size={66}>{mark}</Emoji>
          </span>
        </div>
      </Glass>
    </div>
  );
};

export const Scene1Hook: React.FC = () => {
  const f = useT('hook');
  const push = interpolate(f, [0, 150], [1, 1.07]);
  const kick = ramp(f, -8, 14); // already half-in on frame 0 (thumbnail)
  const stamp = pop(f, 132, {damping: 10, stiffness: 200});
  const sh = shake(f, 134, 12, 16);
  return (
    <AbsoluteFill style={{alignItems: 'center', transform: `scale(${push}) translate(${sh.x}px, ${sh.y}px)`}}>
      <div style={{position: 'absolute', top: 380, opacity: kick, transform: `translateY(${(1 - kick) * -30}px)`}}>
        <Pill>
          <Emoji>🧾</Emoji> সরকারি গবেষণা · পরিবারের মাসিক ন্যূনতম খরচ
        </Pill>
      </div>
      <div style={{position: 'absolute', top: 530, display: 'flex', flexDirection: 'column', gap: 36, alignItems: 'center'}}>
        <Row city="ঢাকা" value={DHAKA} color={COLORS.red} mark="❌" delay={-6} dir={-1} />
        <div style={{fontFamily: FONT_STACK, fontWeight: 700, fontSize: 44, color: COLORS.muted, opacity: ramp(f, 26, 10), letterSpacing: 4}}>বনাম</div>
        <Row city="ময়মনসিংহ" value={MYMENSINGH} color={COLORS.green} mark="✅" delay={30} dir={1} />
      </div>
      <div
        style={{
          position: 'absolute',
          top: 1040,
          transform: `rotate(-6deg) scale(${interpolate(stamp, [0, 1], [2.4, 1])})`,
          opacity: Math.min(1, stamp * 2),
        }}
      >
        <div
          style={{
            border: `8px solid ${COLORS.red}`,
            borderRadius: 24,
            padding: '6px 40px 14px',
            background: 'rgba(127, 29, 29, 0.35)',
            boxShadow: `0 0 60px ${COLORS.red}66`,
          }}
        >
          <Headline size={92} style={{color: COLORS.red}}>
            আর্থিক ফাঁদ?
          </Headline>
        </div>
      </div>
    </AbsoluteFill>
  );
};

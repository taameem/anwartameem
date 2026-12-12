import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, interpolate, Sequence, useVideoConfig} from 'remotion';
import {COLORS, FONT_STACK} from '../config';
import {clamp, pop, ramp, shake} from '../lib/anim';
import {sf, useT} from '../lib/timeline';
import {applyCam, seeded} from '../lib/three-utils';
import {Emoji, Glass, Headline, Pill} from '../components/ui';
import {RATIO, STUDY} from '../data/study';

// ---------------- Phase A: Dhaka rent trap ----------------
const RentTrap: React.FC = () => {
  const f = useT('twist'); // local to phase (0..300)
  const inP = pop(f, 0, {damping: 16, stiffness: 120});
  const fill = interpolate(f, [150, 182, 192, 222], [0, 50, 50, 65], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  const strike = ramp(f, 326, 12);
  const stamp = pop(f, 332, {damping: 9, stiffness: 220});
  const sh = shake(f, 329, 12, 14);
  const exit = ramp(f, 346, 14);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
      <div
        style={{
          marginTop: 40,
          transform: `perspective(1600px) rotateX(${(1 - inP) * 40}deg) translate(${sh.x}px, ${sh.y + (1 - inP) * 200 - exit * 300}px) scale(${1 - exit * 0.2})`,
          opacity: inP * (1 - exit),
          filter: exit > 0.01 ? `blur(${exit * 16}px)` : undefined,
          position: 'relative',
        }}
      >
        <Glass glow={COLORS.red} style={{width: 900, padding: '44px 50px 50px', fontFamily: FONT_STACK, fontWeight: 700}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div style={{fontSize: 56, color: '#fff'}}>ঢাকায় থাকলে…</div>
            <Pill color={COLORS.red} style={{fontSize: 30, padding: '6px 22px'}}>RENT TRAP</Pill>
          </div>
          <div style={{fontSize: 32, color: COLORS.muted, fontWeight: 600, marginTop: 10, opacity: ramp(f, 30, 12)}}>
            গবেষণায় {STUDY.rentedPct} পরিবার থাকে ভাড়া বাসায়
          </div>
          <div style={{fontSize: 34, color: '#E2E8F0', marginTop: 40, marginBottom: 14}}>মাসিক আয়</div>
          <div style={{position: 'relative', height: 110, borderRadius: 22, background: 'rgba(148,163,184,0.18)', overflow: 'hidden', border: '2px solid rgba(148,163,184,0.3)'}}>
            <div style={{position: 'absolute', inset: 0, width: `${fill}%`, background: `repeating-linear-gradient(135deg, ${COLORS.red}, ${COLORS.red} 18px, #DC2626 18px, #DC2626 36px)`, boxShadow: `0 0 40px ${COLORS.red}aa`}} />
            <div style={{position: 'absolute', left: 26, top: 20, fontSize: 48, color: '#fff', WebkitTextStroke: '6px #000', paintOrder: 'stroke fill', opacity: fill > 10 ? 1 : 0}}>
              বাড়িভাড়া {fill > 0 ? (fill > 51 ? '৫০–৬৫%' : '৫০%') : ''}
            </div>
            <div style={{position: 'absolute', right: 26, top: 30, fontSize: 34, color: COLORS.muted}}>বাকি সবকিছু</div>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 34, fontSize: 40, color: '#fff', opacity: ramp(f, 226, 10)}}>
            <Emoji size={44}>⚠️</Emoji> আয়ের অর্ধেকের বেশি শুধু ভাড়ায়!
          </div>
        </Glass>
        {/* strike-through */}
        <svg width={1000} height={600} style={{position: 'absolute', left: -50, top: -40, overflow: 'visible'}}>
          {strike > 0 && <line x1={40} y1={560} x2={40 + 920 * strike} y2={560 - 520 * strike} stroke={COLORS.red} strokeWidth={22} strokeLinecap="round" style={{filter: `drop-shadow(0 0 20px ${COLORS.red})`}} />}
        </svg>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: -110, display: 'flex', justifyContent: 'center', transform: `rotate(-4deg) scale(${interpolate(stamp, [0, 1], [2, 1])})`, opacity: Math.min(1, stamp * 2)}}>
          <div style={{background: COLORS.red, color: '#fff', padding: '8px 34px 14px', borderRadius: 18, fontFamily: FONT_STACK, fontWeight: 700, fontSize: 52, boxShadow: '0 0 0 6px #000'}}>
            ইন্টারন্যাশনাল রিস্ক? অসম্ভব <Emoji size={46}>❌</Emoji>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- Phase B: 3D runway + rocket ----------------
const rocketState = (t: number) => {
  const z = -(0.05 * t + 0.0028 * t * t);
  const lift = Math.max(0, t - 80);
  const y = 0.75 + 0.0022 * lift * lift;
  const pitch = interpolate(t, [70, 150], [-Math.PI / 2, -0.25], {...clamp, easing: (x) => x * x * (3 - 2 * x)});
  return {z, y, pitch};
};

const Rocket: React.FC<{t: number}> = ({t}) => {
  const {z, y, pitch} = rocketState(t);
  const flick = 1 + 0.25 * Math.sin(t * 2.3) + 0.15 * Math.sin(t * 5.1);
  return (
    <group position={[0, y, z]} rotation={[pitch, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.32, 0.36, 1.7, 32]} />
        <meshStandardMaterial color="#F1F5F9" metalness={0.5} roughness={0.25} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <coneGeometry args={[0.32, 0.65, 32]} />
        <meshStandardMaterial color={COLORS.red} metalness={0.3} roughness={0.3} emissive={COLORS.red} emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 0.35, 0.3]}>
        <sphereGeometry args={[0.13, 24, 24]} />
        <meshStandardMaterial color={COLORS.blue} emissive={COLORS.blue} emissiveIntensity={0.8} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]} position={[0, -0.6, 0]}>
          <boxGeometry args={[0.06, 0.55, 0.9]} />
          <meshStandardMaterial color={COLORS.red} metalness={0.3} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, -1.25 - 0.35 * flick, 0]} rotation={[Math.PI, 0, 0]} scale={[1, flick, 1]}>
        <coneGeometry args={[0.27, 1.2, 24]} />
        <meshBasicMaterial color="#FDBA74" transparent opacity={0.9} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, -1.1 - 0.2 * flick, 0]} rotation={[Math.PI, 0, 0]} scale={[1, flick, 1]}>
        <coneGeometry args={[0.16, 0.7, 24]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.95} blending={THREE.AdditiveBlending} />
      </mesh>
      <pointLight position={[0, -1.6, 0]} intensity={25} distance={8} color="#FB923C" />
    </group>
  );
};

const Runway3D: React.FC = () => {
  const t = useT('twist');
  const {camera} = useThree();
  const {z, y} = rocketState(t);
  applyCam(camera, {pos: [1.5, 1.7 + y * 0.85, z + 5.6], target: [0, y + 0.3, z - 2.5], fov: 55});
  const lights = useMemo(() => Array.from({length: 120}, (_, i) => -i * 3 + 6), []);
  const trail = useMemo(() => {
    const r = seeded(5);
    return Array.from({length: 60}, () => ({o: r(), x: (r() - 0.5) * 0.5, s: 0.08 + r() * 0.14}));
  }, []);
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 10, 6]} intensity={1.6} />
      <fog attach="fog" args={['#060A13', 18, 90]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -170]}>
        <planeGeometry args={[6, 360]} />
        <meshStandardMaterial color="#111827" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -170]}>
        <planeGeometry args={[200, 400]} />
        <meshStandardMaterial color="#070D18" roughness={1} />
      </mesh>
      {lights.map((lz, i) => (
        <group key={i}>
          <mesh position={[0, 0.01, lz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.18, 1.4]} />
            <meshBasicMaterial color="#F8FAFC" />
          </mesh>
          <mesh position={[-3.1, 0.12, lz]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshBasicMaterial color={i % 4 === 0 ? COLORS.yellow : COLORS.green} />
          </mesh>
          <mesh position={[3.1, 0.12, lz]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshBasicMaterial color={i % 4 === 0 ? COLORS.yellow : COLORS.green} />
          </mesh>
        </group>
      ))}
      {/* exhaust trail puffs */}
      {trail.map((p, i) => {
        const age = ((t * 0.04 + p.o) % 1);
        const back = rocketState(Math.max(0, t - age * 30));
        return (
          <mesh key={i} position={[p.x * (1 + age * 3), back.y - 0.6, back.z + 1.2]} scale={p.s * (1 + age * 6)}>
            <sphereGeometry args={[1, 10, 10]} />
            <meshBasicMaterial color="#CBD5E1" transparent opacity={0.28 * (1 - age)} depthWrite={false} />
          </mesh>
        );
      })}
      <Rocket t={t} />
    </>
  );
};

const RunwayCard: React.FC = () => {
  const f = useT('twist');
  const inP = pop(f, 18, {damping: 15});
  const dhakaW = ramp(f, 34, 20) * (1 / RATIO) * 100;
  const mymW = ramp(f, 48, 40) * 100;
  const free = pop(f, 140, {damping: 9, stiffness: 200});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
      <div style={{opacity: inP, transform: `translateY(${(1 - inP) * 80}px)`}}>
        <Glass glow={COLORS.green} style={{width: 900, padding: '26px 40px 32px', fontFamily: FONT_STACK, fontWeight: 700}}>
          <div style={{fontSize: 36, color: '#E2E8F0'}}>একই ৭৭,২৭৬ টাকা সঞ্চয়ে রানওয়ে কত মাস?</div>
          {[
            {l: 'ঢাকা', w: dhakaW, c: COLORS.red, v: '১ মাস'},
            {l: 'ময়মনসিংহ', w: mymW, c: COLORS.green, v: '~৪.৫ মাস'},
          ].map((r) => (
            <div key={r.l} style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 18}}>
              <div style={{width: 210, fontSize: 36, color: '#fff'}}>{r.l}</div>
              <div style={{flex: 1, height: 52, borderRadius: 14, background: 'rgba(148,163,184,0.15)', position: 'relative', overflow: 'hidden'}}>
                <div style={{width: `${r.w}%`, height: '100%', background: r.c, borderRadius: 14, boxShadow: `0 0 30px ${r.c}aa`}} />
              </div>
              <div style={{width: 170, fontSize: 38, color: r.c, textAlign: 'right'}}>{r.v}</div>
            </div>
          ))}
        </Glass>
      </div>
      <div style={{transform: `scale(${free})`, opacity: Math.min(1, free * 2)}}>
        <Pill color={COLORS.green} style={{fontSize: 46, padding: '12px 40px'}}>
          কম খরচ = রিস্ক নেওয়ার ফ্রিডম <Emoji size={42}>✅</Emoji>
        </Pill>
      </div>
    </div>
  );
};

export const Scene3Twist: React.FC<{compact?: boolean}> = ({compact}) => {
  const f = useT('twist');
  const {width, height} = useVideoConfig();
  const h = pop(f, 6, {damping: 14});
  return (
    <AbsoluteFill>
      {!compact && (
        <Sequence from={sf('twist', 358)} layout="none">
          <AbsoluteFill style={{opacity: interpolate(f, [358, 374], [0, 1], clamp)}}>
            <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
              <Runway3D />
            </ThreeCanvas>
          </AbsoluteFill>
        </Sequence>
      )}
      <Sequence durationInFrames={sf('twist', 362)}>
        <RentTrap />
      </Sequence>
      <Sequence from={sf('twist', 358)}>
        <RunwayCard />
      </Sequence>
      <div style={{position: 'absolute', top: 225, left: 0, right: 0, transform: `scale(${0.6 + h * 0.4})`, opacity: h}}>
        <Headline size={78}>কম টাকায় গ্লোবাল রিস্ক</Headline>
        <Headline size={86} style={{color: COLORS.yellow}}>
          = আমার রানওয়ে <Emoji size={78}>🚀</Emoji>
        </Headline>
      </div>
    </AbsoluteFill>
  );
};

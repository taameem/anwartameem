import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Easing, interpolate, OffthreadVideo, Sequence, useVideoConfig} from 'remotion';
import {BROLL_CUTS, COLORS, FONT_STACK, SOURCE_TAG, VIDEO} from '../config';
import {clamp, pop, ramp} from '../lib/anim';
import {sf, useT} from '../lib/timeline';
import {bnNum} from '../lib/bn';
import {applyCam, buildCamera, CamSpec, mixCam, project, seeded} from '../lib/three-utils';
import {CITIES, DIGNIFIED, STUDY} from '../data/study';
import {Emoji, Glass, Headline, Pill} from '../components/ui';
import {brollSrc} from '../components/Media';

// ---------- layout of the 3D chart ----------
const GAP = 1.6;
const X = (i: number) => -5.6 + i * GAP;
const H = (cost: number) => cost / 10000; // 1 unit = 10,000 BDT
const LAST = CITIES.length - 1;
const ease = Easing.bezier(0.65, 0, 0.35, 1);

/** Growth 0..1 of each bar at local frame f. */
const growth = (i: number, f: number) => {
  if (i === 0) return ramp(f, 92, 62, Easing.bezier(0.16, 1, 0.3, 1));
  if (i === LAST) return ramp(f, 338, 36, Easing.bezier(0.16, 1, 0.3, 1));
  return ramp(f, 296 + i * 5, 26);
};

const CAMS: Record<string, CamSpec> = {
  dhakaA: {pos: [-14, 3.2, 17], target: [-5.4, 3.7, 0], fov: 50},
  dhakaB: {pos: [-2.4, 5.6, 19.5], target: [-4.8, 3.7, 0], fov: 50},
  mym: {pos: [8.4, 3.2, 8.2], target: [4.8, 1.8, 0], fov: 50},
  wide: {pos: [0, 10.5, 35], target: [0, 3.0, 0], fov: 48},
  wide2: {pos: [-0.2, 10, 33.5], target: [0, 3.1, 0], fov: 48},
};

export const cameraAt = (f: number): CamSpec => {
  if (f < 240) return mixCam(CAMS.dhakaA, CAMS.dhakaB, interpolate(f, [60, 240], [0, 1], {...clamp, easing: Easing.bezier(0.33, 0, 0.2, 1)}));
  if (f < 300) return CAMS.dhakaB;
  if (f < 345) return mixCam(CAMS.dhakaB, CAMS.mym, interpolate(f, [300, 345], [0, 1], {...clamp, easing: ease}));
  if (f < 378) return mixCam(CAMS.mym, {...CAMS.mym, pos: [7.8, 3.4, 9.6]}, interpolate(f, [345, 378], [0, 1], clamp));
  if (f < 412) return mixCam({...CAMS.mym, pos: [7.8, 3.4, 9.6]}, CAMS.wide, interpolate(f, [378, 412], [0, 1], {...clamp, easing: ease}));
  return mixCam(CAMS.wide, CAMS.wide2, interpolate(f, [412, 450], [0, 1], clamp));
};

const barColor = (i: number) => (i === 0 ? COLORS.red : i === LAST ? COLORS.green : '#475569');

const Chart3D: React.FC = () => {
  const f = useT('data');
  const {camera} = useThree();
  applyCam(camera, cameraAt(f));
  const box = useMemo(() => new THREE.BoxGeometry(1.1, 1, 1.1), []);
  const edges = useMemo(() => new THREE.EdgesGeometry(box), [box]);
  const planeIn = ramp(f, 196, 20);
  const motes = useMemo(() => {
    const r = seeded(3);
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(500 * 3);
    for (let i = 0; i < 500; i++) {
      p[i * 3] = (r() - 0.5) * 30;
      p[i * 3 + 1] = r() * 14;
      p[i * 3 + 2] = (r() - 0.7) * 20;
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 12, 10]} intensity={1.8} />
      <pointLight position={[X(0), 9, 2.5]} intensity={40} distance={14} color={COLORS.red} />
      <pointLight position={[X(LAST), 4, 2.5]} intensity={30} distance={10} color={COLORS.green} />
      <fog attach="fog" args={['#060A13', 16, 48]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#0A1220" metalness={0.7} roughness={0.4} />
      </mesh>
      <gridHelper args={[60, 60, '#1E3A5F', '#132238']} position={[0, 0.005, 0]} />
      <points geometry={motes} rotation={[0, f * 0.0015, 0]}>
        <pointsMaterial size={0.06} color="#E2E8F0" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      {CITIES.map((c, i) => {
        const g = Math.max(0.001, growth(i, f));
        const h = H(c.cost) * g;
        const col = barColor(i);
        const hero = i === 0 || i === LAST;
        return (
          <group key={c.en} position={[X(i), 0, 0]}>
            <mesh geometry={box} scale={[1, h, 1]} position={[0, h / 2, 0]}>
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={hero ? 0.45 : 0.15} metalness={0.25} roughness={0.3} transparent opacity={hero ? 0.95 : 0.8} />
            </mesh>
            <lineSegments geometry={edges} scale={[1, h, 1]} position={[0, h / 2, 0]}>
              <lineBasicMaterial color={hero ? '#ffffff' : '#94A3B8'} transparent opacity={hero ? 0.7 : 0.35} />
            </lineSegments>
            <mesh position={[0, h + 0.03, 0]}>
              <boxGeometry args={[1.12, 0.06, 1.12]} />
              <meshBasicMaterial color={hero ? '#ffffff' : '#CBD5E1'} transparent opacity={g > 0.01 ? 0.9 : 0} />
            </mesh>
          </group>
        );
      })}
      {/* "dignified life" 80k plane above Dhaka */}
      <mesh position={[X(0), H(DIGNIFIED), 0]} scale={[planeIn, 1, planeIn]}>
        <boxGeometry args={[2.6, 0.03, 2.6]} />
        <meshBasicMaterial color={COLORS.yellow} transparent opacity={0.55 * planeIn} />
      </mesh>
    </>
  );
};

const Label: React.FC<{x: number; y: number; children: React.ReactNode; opacity: number; anchor?: 'bottom' | 'top'}> = ({x, y, children, opacity, anchor = 'bottom'}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, ${anchor === 'bottom' ? '-100%' : '0'})`, opacity, whiteSpace: 'nowrap'}}>{children}</div>
);

const ChartLabels: React.FC = () => {
  const f = useT('data');
  const {width, height} = useVideoConfig();
  const cam = buildCamera(cameraAt(f), width / height);
  const plane = project(cam, [X(0) + 1.3, H(DIGNIFIED), 1.3], width, height);
  const planeIn = ramp(f, 200, 16);
  const ratioIn = pop(f, 410, {damping: 10, stiffness: 180});
  const mym = project(cam, [X(LAST), H(CITIES[LAST].cost) + 0.2, 0], width, height);
  return (
    <AbsoluteFill style={{fontFamily: FONT_STACK, fontWeight: 700}}>
      {CITIES.map((c, i) => {
        const g = growth(i, f);
        const hero = i === 0 || i === LAST;
        const top = project(cam, [X(i), H(c.cost) * g + 0.25, 0], width, height);
        const base = project(cam, [X(i), 0, 0.9], width, height);
        const vis = hero ? Math.min(1, g * 3) : Math.min(1, g * 3) * (f > 300 ? 1 : 0) * (1 - 0.75 * ramp(f, 408, 10));
        const color = barColor(i);
        const size = hero ? 58 : 28;
        return (
          <React.Fragment key={c.en}>
            <Label x={hero ? Math.max(170, Math.min(width - 170, top.x)) : top.x} y={top.y} opacity={vis}>
              <span
                style={{
                  fontSize: size,
                  color: hero ? color : '#E2E8F0',
                  WebkitTextStroke: `${hero ? 8 : 5}px #000`,
                  paintOrder: 'stroke fill',
                  textShadow: hero ? `0 0 30px ${color}` : undefined,
                }}
              >
                {bnNum(c.cost * g)}
                {hero ? ' টাকা' : ''}
              </span>
            </Label>
            <Label x={base.x} y={base.y} opacity={vis} anchor="top">
              <span style={{fontSize: hero ? 44 : 24, color: hero ? '#fff' : COLORS.muted, WebkitTextStroke: '6px #000', paintOrder: 'stroke fill'}}>{c.name}</span>
            </Label>
          </React.Fragment>
        );
      })}
      {/* 80k dignified-life callout */}
      <div style={{position: 'absolute', left: Math.min(plane.x + 30, width - 520), top: plane.y + 4, opacity: planeIn, transform: `translateX(${(1 - planeIn) * 40}px)`}}>
        <Glass glow={COLORS.yellow} style={{padding: '12px 24px', borderRadius: 22}}>
          <div style={{fontSize: 44, color: COLORS.yellow}}>৮০,০০০+ টাকা</div>
          <div style={{fontSize: 26, color: '#E2E8F0', fontWeight: 600}}>মর্যাদাপূর্ণ জীবনের জন্য</div>
        </Glass>
      </div>
      {/* ratio badge */}
      <div
        style={{
          position: 'absolute',
          left: width * 0.56,
          top: Math.max(plane.y + 150, Math.min(mym.y - 200, 900)),
          whiteSpace: 'nowrap',
          transform: `translate(-50%, 0) scale(${ratioIn * (1 + 0.05 * Math.sin(f / 4))}) rotate(-3deg)`,
          opacity: Math.min(1, ratioIn * 2),
        }}
      >
        <div style={{padding: '14px 36px 20px', borderRadius: 28, background: COLORS.green, color: '#04130A', fontSize: 60, boxShadow: `0 0 0 6px #04130A, 0 0 70px ${COLORS.green}`}}>
          প্রায় ৪.৫ গুণ কম! <Emoji size={56}>📉</Emoji>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- B-roll cut #1 placeholder: the study document ----------
const StudyCard: React.FC = () => {
  const f = useT('data');
  const p = pop(f, 0, {damping: 16, stiffness: 120});
  const hl = ramp(f, 14, 24);
  const chip = (t: string, d: number) => (
    <div style={{opacity: ramp(f, d, 8), transform: `translateY(${(1 - ramp(f, d, 8)) * 20}px)`}}>
      <Pill color={COLORS.blue} style={{fontSize: 30, padding: '8px 22px'}}>
        {t}
      </Pill>
    </div>
  );
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: 'rgba(3,7,18,0.88)', perspective: 1600}}>
      <div style={{transform: `rotateX(${(1 - p) * 30 + 8}deg) rotateZ(${-3 + f * 0.04}deg) scale(${0.9 + p * 0.1 + f * 0.0015})`, opacity: p}}>
        <div style={{width: 860, padding: '54px 56px', background: '#F8FAFC', borderRadius: 18, boxShadow: '0 60px 120px rgba(0,0,0,0.6)', fontFamily: FONT_STACK, color: '#0F172A'}}>
          <div style={{fontSize: 26, fontWeight: 600, color: '#64748B', letterSpacing: 2}}>{STUDY.by}</div>
          <div style={{fontSize: 40, fontWeight: 700, lineHeight: 1.25, margin: '18px 0 22px', fontFamily: "'Noto Sans Bengali', sans-serif"}}>
            <span style={{background: `linear-gradient(90deg, ${COLORS.yellow}aa ${hl * 100}%, transparent ${hl * 100}%)`}}>{STUDY.title}</span>
          </div>
          <div style={{fontSize: 32, fontWeight: 700}}>{STUDY.lead}</div>
          <div style={{fontSize: 26, fontWeight: 600, color: '#475569'}}>{STUDY.leadRole}</div>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{height: 14, borderRadius: 7, background: '#E2E8F0', margin: '18px 0 0', width: `${92 - i * 14}%`}} />
          ))}
        </div>
      </div>
      <div style={{position: 'absolute', bottom: 470, display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center', width: 900}}>
        {chip('৪১৯ পরিবার', 18)}
        {chip('৮ বিভাগীয় শহর', 24)}
        {chip(STUDY.period, 30)}
      </div>
    </AbsoluteFill>
  );
};

// ---------- B-roll cut #2 placeholder: 80k dignified life ----------
const Coins3D: React.FC = () => {
  const f = useT('data');
  const {camera} = useThree();
  applyCam(camera, {pos: [0, 0, 14], target: [0, 0, 0], fov: 55});
  const coins = useMemo(() => {
    const r = seeded(11);
    return Array.from({length: 46}, () => ({x: (r() - 0.5) * 12, y0: 8 + r() * 14, z: (r() - 0.5) * 8, sp: 0.18 + r() * 0.16, rx: r() * 6, rs: 0.08 + r() * 0.12}));
  }, []);
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 6, 8]} intensity={2.4} />
      <pointLight position={[0, 0, 6]} intensity={30} color={COLORS.yellow} />
      {coins.map((c, i) => (
        <mesh key={i} position={[c.x, c.y0 - f * c.sp - 6, c.z]} rotation={[c.rx + f * c.rs, f * c.rs * 0.7, 0.4]}>
          <cylinderGeometry args={[0.55, 0.55, 0.12, 32]} />
          <meshStandardMaterial color="#F5B900" metalness={0.85} roughness={0.25} emissive="#7A5200" emissiveIntensity={0.35} />
        </mesh>
      ))}
    </>
  );
};

const DignifiedCut: React.FC = () => {
  const f = useT('data');
  const {width, height} = useVideoConfig();
  const p = pop(f, 2, {damping: 11, stiffness: 170});
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #2A1F05 0%, #05070D 70%)'}}>
      <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
        <Coins3D />
      </ThreeCanvas>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: 6}}>
        <Headline size={54} style={{color: '#E2E8F0', opacity: ramp(f, 0, 8)}}>
          শুধু টিকে থাকা নয়—
        </Headline>
        <Headline size={150} style={{color: COLORS.yellow, transform: `scale(${p})`, textShadow: `0 0 60px ${COLORS.yellow}88`}}>
          ৮০,০০০+
        </Headline>
        <Headline size={60} style={{opacity: ramp(f, 10, 8)}}>
          টাকা / মাস · ঢাকায় মর্যাদাপূর্ণ জীবন
        </Headline>
        <div style={{fontFamily: FONT_STACK, fontWeight: 600, fontSize: 30, color: COLORS.muted, marginTop: 10, opacity: ramp(f, 16, 8)}}>
          পোশাক, জুতা ও আপৎকালীন সঞ্চয় ধরে
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** A real b-roll clip if supplied, otherwise the animated placeholder. */
const Cut: React.FC<{index: number; children: React.ReactNode}> = ({index, children}) => {
  const f = useT('data');
  const {durationInFrames} = useVideoConfig();
  const src = brollSrc(index);
  const o = interpolate(f, [0, 4, durationInFrames - 4, durationInFrames], [0, 1, 1, 0], clamp);
  const s = interpolate(f, [0, durationInFrames], [1.08, 1]);
  return (
    <AbsoluteFill style={{opacity: o}}>
      {src ? (
        <AbsoluteFill>
          <OffthreadVideo src={src} muted startFrom={Math.round(BROLL_CUTS[index].startSec * VIDEO.fps)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${s})`}} />
          <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.55), rgba(0,0,0,0) 35%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.6))'}} />
        </AbsoluteFill>
      ) : (
        children
      )}
    </AbsoluteFill>
  );
};

export const Scene2Data: React.FC<{sceneFrom: number}> = ({sceneFrom}) => {
  const f = useT('data');
  const {width, height} = useVideoConfig();
  const badge = pop(f, 66, {damping: 15});
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
        <Chart3D />
      </ThreeCanvas>
      <ChartLabels />
      {/* top badge */}
      <div style={{position: 'absolute', top: 215, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: badge, transform: `translateY(${(1 - badge) * -40}px)`}}>
        <Glass glow={COLORS.yellow} style={{padding: '14px 36px 18px', textAlign: 'center', borderRadius: 30}}>
          <div style={{fontFamily: FONT_STACK, fontWeight: 700, fontSize: 38, color: '#fff'}}>
            NAPD ও SUST গবেষণা (৪১৯ পরিবার)
          </div>
          <div style={{fontFamily: FONT_STACK, fontWeight: 700, fontSize: 40, color: COLORS.yellow}}>ঢাকা বনাম ময়মনসিংহ</div>
          <div style={{fontFamily: FONT_STACK, fontWeight: 600, fontSize: 26, color: COLORS.muted}}>পরিবারের মাসিক ন্যূনতম ব্যয় · ৮ বিভাগীয় শহর</div>
        </Glass>
      </div>
      {BROLL_CUTS.map((c, i) => (
        <Sequence key={i} from={sf('data', c.from - sceneFrom)} durationInFrames={sf('data', c.to - c.from)}>
          <Cut index={i}>{i === 0 ? <StudyCard /> : <DignifiedCut />}</Cut>
        </Sequence>
      ))}
      <div style={{position: 'absolute', left: 64, bottom: 262, fontFamily: FONT_STACK, fontWeight: 600, fontSize: 24, color: 'rgba(226,232,240,0.6)', letterSpacing: 0.5}}>{SOURCE_TAG}</div>
    </AbsoluteFill>
  );
};

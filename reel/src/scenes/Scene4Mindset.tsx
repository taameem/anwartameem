import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, interpolate, useVideoConfig} from 'remotion';
import {COLORS, FONT_STACK} from '../config';
import {clamp, pop, ramp} from '../lib/anim';
import {sf, useT} from '../lib/timeline';
import {applyCam, buildCamera, CamSpec, latLon, project} from '../lib/three-utils';
import {Emoji, Glass, Headline} from '../components/ui';

const R = 2.4;
const HOME = {name: 'ময়মনসিংহ', lat: 24.75, lon: 90.4};
const WORLD = [
  {name: 'দুবাই', lat: 25.2, lon: 55.3},
  {name: 'সিঙ্গাপুর', lat: 1.35, lon: 103.8},
  {name: 'লন্ডন', lat: 51.5, lon: -0.13},
  {name: 'টোকিও', lat: 35.7, lon: 139.7},
  {name: 'বার্লিন', lat: 52.5, lon: 13.4, left: true},
  {name: 'সিডনি', lat: -33.9, lon: 151.2},
  {name: 'টরন্টো', lat: 43.65, lon: -79.4, left: true},
  {name: 'নিউইয়র্ক', lat: 40.7, lon: -74},
];
const CAM: CamSpec = {pos: [0, 0, 16], target: [0, -0.4, 0], fov: 42};
const ARC_START = 46;
const ARC_EVERY = 13;
const ARC_DUR = 26;

/** Globe orientation: Mymensingh faces camera, then a slow westward drift. */
const globeEuler = (f: number) => new THREE.Euler(0.42, (-HOME.lon * Math.PI) / 180 + f * 0.0028, 0, 'XYZ');

const arcCurve = (a: THREE.Vector3, b: THREE.Vector3) => {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const lift = 1 + a.distanceTo(b) / (R * 2.2);
  return new THREE.QuadraticBezierCurve3(a, mid.normalize().multiplyScalar(R * lift), b);
};

const Globe: React.FC = () => {
  const f = useT('mindset');
  const {camera} = useThree();
  applyCam(camera, CAM);
  const dots = useMemo(() => {
    const n = 2600;
    const p = new Float32Array(n * 3);
    const g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const rr = Math.sqrt(1 - y * y);
      p[i * 3] = Math.cos(g * i) * rr * (R + 0.01);
      p[i * 3 + 1] = y * (R + 0.01);
      p[i * 3 + 2] = Math.sin(g * i) * rr * (R + 0.01);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return geo;
  }, []);
  const rings = useMemo(() => {
    const out: THREE.BufferGeometry[] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      const pts = Array.from({length: 97}, (_, i) => latLon(lat, (i / 96) * 360, R + 0.015));
      out.push(new THREE.BufferGeometry().setFromPoints(pts));
    }
    for (let lon = 0; lon < 360; lon += 30) {
      const pts = Array.from({length: 97}, (_, i) => latLon(-90 + (i / 96) * 180, lon, R + 0.015));
      out.push(new THREE.BufferGeometry().setFromPoints(pts));
    }
    return out;
  }, []);
  const home = useMemo(() => latLon(HOME.lat, HOME.lon, R), []);
  const arcs = useMemo(
    () =>
      WORLD.map((c) => {
        const curve = arcCurve(home, latLon(c.lat, c.lon, R));
        return {curve, geo: new THREE.TubeGeometry(curve, 80, 0.022, 8, false), end: latLon(c.lat, c.lon, R)};
      }),
    [home],
  );
  const atmo = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `varying vec3 vN; void main(){ float i = pow(0.72 - dot(vN, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(0.22,0.74,0.97,1.0) * i * 0.9; }`,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  const e = globeEuler(f);
  const pulse = 1 + 0.5 * ((f % 30) / 30);
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[-6, 4, 8]} intensity={1.6} />
      <mesh scale={1.17} material={atmo}>
        <sphereGeometry args={[R, 64, 64]} />
      </mesh>
      <group rotation={e}>
        <mesh>
          <sphereGeometry args={[R, 64, 64]} />
          <meshStandardMaterial color="#0B1B33" metalness={0.3} roughness={0.7} emissive="#0A2540" emissiveIntensity={0.35} />
        </mesh>
        <points geometry={dots}>
          <pointsMaterial size={0.03} color="#7DD3FC" transparent opacity={0.55} />
        </points>
        {rings.map((g, i) => (
          <line key={i}>
            <primitive object={g} attach="geometry" />
            <lineBasicMaterial color="#38BDF8" transparent opacity={0.12} />
          </line>
        ))}
        {arcs.map((a, i) => {
          const p = ramp(f, ARC_START + i * ARC_EVERY, ARC_DUR);
          const count = a.geo.index ? a.geo.index.count : 0;
          a.geo.setDrawRange(0, Math.floor((count * p) / 6) * 6);
          const tt = ((f - (ARC_START + i * ARC_EVERY + ARC_DUR)) / 40) % 1;
          const packet = a.curve.getPoint(Math.max(0, tt));
          return (
            <group key={i}>
              <mesh geometry={a.geo}>
                <meshBasicMaterial color={i % 2 ? COLORS.yellow : COLORS.green} transparent opacity={0.9} blending={THREE.AdditiveBlending} />
              </mesh>
              {p >= 1 && (
                <mesh position={packet}>
                  <sphereGeometry args={[0.05, 12, 12]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              )}
              <mesh position={a.end} scale={p >= 1 ? 1 : 0.001}>
                <sphereGeometry args={[0.06, 16, 16]} />
                <meshBasicMaterial color={COLORS.yellow} />
              </mesh>
            </group>
          );
        })}
        <mesh position={home}>
          <sphereGeometry args={[0.1, 20, 20]} />
          <meshBasicMaterial color={COLORS.green} />
        </mesh>
        <mesh position={home} scale={pulse}>
          <sphereGeometry args={[0.16, 20, 20]} />
          <meshBasicMaterial color={COLORS.green} transparent opacity={0.5 * (1.5 - pulse)} />
        </mesh>
      </group>
    </>
  );
};

const GlobeLabels: React.FC = () => {
  const f = useT('mindset');
  const {width, height} = useVideoConfig();
  const cam = buildCamera(CAM, width / height);
  const m = new THREE.Matrix4().makeRotationFromEuler(globeEuler(f));
  const place = (lat: number, lon: number) => {
    const w = latLon(lat, lon, R + 0.05).applyMatrix4(m);
    return {...project(cam, w, width, height), front: w.z / R};
  };
  const h = place(HOME.lat, HOME.lon);
  return (
    <AbsoluteFill style={{fontFamily: FONT_STACK, fontWeight: 700}}>
      {WORLD.map((c, i) => {
        const s = place(c.lat, c.lon);
        const o = ramp(f, ARC_START + i * ARC_EVERY + ARC_DUR - 4, 8) * interpolate(s.front, [0.05, 0.3], [0, 1], clamp);
        return (
          <div key={c.name} style={{position: 'absolute', left: s.x + 12, top: s.y - 22, transform: 'left' in c ? 'translateX(calc(-100% - 24px))' : undefined, opacity: o, fontSize: 30, color: '#fff', WebkitTextStroke: '6px #000', paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>
            {c.name}
          </div>
        );
      })}
      <div style={{position: 'absolute', left: h.x, top: h.y + 26, transform: 'translateX(-50%)', opacity: ramp(f, 40, 10), whiteSpace: 'nowrap'}}>
        <div style={{background: COLORS.green, color: '#04130A', padding: '4px 22px 8px', borderRadius: 16, fontSize: 36, boxShadow: '0 0 0 4px #000'}}>
          <Emoji size={32}>💻</Emoji> {HOME.name}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const KINETIC = [
  {t: 'ময়মনসিংহ', c: COLORS.green},
  {t: '+ ইন্টারনেট', c: COLORS.blue},
  {t: '= পুরো পৃথিবী', c: COLORS.yellow},
];

const Kinetic: React.FC = () => {
  const f = useT('mindset');
  const i = Math.min(2, Math.floor(f / 14));
  const lf = f - i * 14;
  const p = pop(lf, 0, {damping: 10, stiffness: 260});
  const o = interpolate(f, [36, 44], [1, 0], clamp);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: o, background: `radial-gradient(circle, ${KINETIC[i].c}22, transparent 60%)`}}>
      <Headline size={132} style={{color: KINETIC[i].c, transform: `scale(${interpolate(p, [0, 1], [1.8, 1])})`, filter: `blur(${(1 - Math.min(1, p)) * 10}px)`}}>
        {KINETIC[i].t}
      </Headline>
    </AbsoluteFill>
  );
};

const STEPS = ['খরচ কমান', 'রানওয়ে বানান', 'বড় রিস্ক নিন'];

export const Scene4Mindset: React.FC<{hideGlobe?: boolean}> = ({hideGlobe}) => {
  const f = useT('mindset');
  const {width, height} = useVideoConfig();
  const g = ramp(f, 36, 18);
  const h = pop(f, 42, {damping: 14});
  return (
    <AbsoluteFill>
      {!hideGlobe && (
        <AbsoluteFill style={{opacity: g, transform: `scale(${0.7 + g * 0.3})`}}>
          <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
            <Globe />
          </ThreeCanvas>
          <GlobeLabels />
        </AbsoluteFill>
      )}
      <div style={{position: 'absolute', top: 225, left: 0, right: 0, opacity: h, transform: `translateY(${(1 - h) * -40}px)`}}>
        <Headline size={74}>ইন্টারনেট আপনার হাতে —</Headline>
        <Headline size={74} style={{color: COLORS.blue}}>
          লোকেশন কোনো বাধা না <Emoji size={68}>🌐</Emoji>
        </Headline>
      </div>
      <div style={{position: 'absolute', top: 1235, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10}}>
        {STEPS.map((s, i) => {
          const p = pop(f, [222, 266, 318][i], {damping: 12, stiffness: 200});
          return (
            <React.Fragment key={s}>
              {i > 0 && <div style={{fontSize: 44, color: COLORS.muted, opacity: p, fontFamily: FONT_STACK}}>→</div>}
              <div style={{transform: `scale(${p})`, opacity: Math.min(1, p * 2)}}>
                <Glass glow={i === 2 ? COLORS.yellow : COLORS.green} style={{padding: '12px 22px 16px', borderRadius: 22, fontFamily: FONT_STACK, fontWeight: 700, fontSize: 34, color: i === 2 ? COLORS.yellow : '#fff'}}>
                  {['১', '২', '৩'][i]}. {s}
                </Glass>
              </div>
            </React.Fragment>
          );
        })}
      </div>
      {f < 46 && <Kinetic />}
    </AbsoluteFill>
  );
};

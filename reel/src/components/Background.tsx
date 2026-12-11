import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS} from '../config';
import {REAL as SCENES} from '../lib/timeline';
import {applyCam, seeded} from '../lib/three-utils';

/** Per-scene accent tint for the glows / particles. */
const TINT: Record<string, [string, string]> = {
  hook: [COLORS.red, COLORS.green],
  data: ['#6366F1', COLORS.red],
  twist: [COLORS.yellow, COLORS.blue],
  mindset: [COLORS.blue, COLORS.green],
  cta: [COLORS.yellow, COLORS.red],
};

const sceneAt = (f: number) => SCENES.find((s) => f >= s.from && f < s.to) ?? SCENES[SCENES.length - 1];

const N = 1400;
const Dust: React.FC = () => {
  const frame = useCurrentFrame();
  const {camera} = useThree();
  const geo = useMemo(() => {
    const r = seeded(7);
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (r() - 0.5) * 60;
      pos[i * 3 + 1] = (r() - 0.5) * 90;
      pos[i * 3 + 2] = -r() * 80;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  // Forward drift: move the whole cloud towards the camera, wrapping in depth.
  const z = (frame * 0.06) % 40;
  applyCam(camera, {
    pos: [Math.sin(frame / 140) * 1.5, Math.cos(frame / 170) * 1.2, 12],
    target: [0, 0, -20],
    fov: 60,
  });
  return (
    <>
      <points geometry={geo} position={[0, 0, z]}>
        <pointsMaterial size={0.16} color="#CBD5E1" transparent opacity={0.55} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <points geometry={geo} position={[0, 0, z - 40]}>
        <pointsMaterial size={0.16} color="#CBD5E1" transparent opacity={0.55} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <gridHelper args={[160, 80, '#1E3A5F', '#13233B']} position={[0, -14, -30 + ((frame * 0.12) % 2)]} />
      <fog attach="fog" args={['#060A13', 20, 75]} />
    </>
  );
};

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const s = sceneAt(frame);
  const [a, b] = TINT[s.id];
  const breathe = interpolate(Math.sin(frame / 40), [-1, 1], [0.75, 1]);
  return (
    <AbsoluteFill style={{background: COLORS.bg}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 900px at 10% 18%, ${a}2e, transparent 70%),
             radial-gradient(1000px 1000px at 95% 80%, ${b}26, transparent 70%),
             linear-gradient(180deg, #070C18 0%, #050811 100%)`,
          opacity: breathe,
        }}
      />
      <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
        <Dust />
      </ThreeCanvas>
      {/* vignette */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.65) 100%)'}} />
    </AbsoluteFill>
  );
};

/** Film grain + top progress bar, drawn over everything. */
export const Finish: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width="100%" height="100%" style={{position: 'absolute', opacity: 0.07, mixBlendMode: 'overlay'}}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={Math.floor(frame / 2) % 50} />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
      <div style={{position: 'absolute', top: 0, left: 0, height: 8, width: `${(frame / (durationInFrames - 1)) * 100}%`, background: `linear-gradient(90deg, ${COLORS.yellow}, ${COLORS.green})`, boxShadow: `0 0 18px ${COLORS.yellow}`}} />
    </AbsoluteFill>
  );
};

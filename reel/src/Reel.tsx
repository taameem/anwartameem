import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {REAL} from './lib/timeline';
import {loadFonts} from './lib/fonts';
import {Background, Finish} from './components/Background';
import {Captions} from './components/Captions';
import {isTalkingHeadFrame, Soundtrack, TalkingHeadLayer} from './components/Media';
import {SceneShell} from './components/SceneShell';
import {Scene1Hook} from './scenes/Scene1Hook';
import {Scene2Data} from './scenes/Scene2Data';
import {Scene3Twist} from './scenes/Scene3Twist';
import {Scene4Mindset} from './scenes/Scene4Mindset';
import {Scene5CTA} from './scenes/Scene5CTA';

loadFonts();

const S = Object.fromEntries(REAL.map((s) => [s.id, s]));

export const Reel: React.FC = () => {
  const frame = useCurrentFrame();
  const th = isTalkingHeadFrame(frame);
  const seq = (id: string, node: React.ReactNode, compact = false) => (
    <Sequence from={S[id].from} durationInFrames={S[id].to - S[id].from} name={id}>
      {/* the hook opens hard on frame 0 so the first frame / thumbnail is never blank */}
      <SceneShell compact={compact} inDur={id === 'hook' ? 0 : 9}>{node}</SceneShell>
    </Sequence>
  );
  return (
    <AbsoluteFill style={{backgroundColor: '#060A13'}}>
      <Background />
      <TalkingHeadLayer />
      {seq('hook', <Scene1Hook />, th)}
      {seq('data', <Scene2Data sceneFrom={S.data.from} />)}
      {seq('twist', <Scene3Twist compact={th} />, th)}
      {seq('mindset', <Scene4Mindset hideGlobe={th} />, th)}
      {seq('cta', <Scene5CTA />, th)}
      <Captions />
      <Finish />
      <Soundtrack />
    </AbsoluteFill>
  );
};

import React from 'react';
import {AbsoluteFill, Audio, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {AUDIO, SFX_CUES, TALKING_HEAD, VIDEO} from '../config';
import manifest from '../generated/manifest.json';
import {toReal} from '../lib/timeline';

const TH_RANGES = TALKING_HEAD.ranges.map(([a, b], i) => ({a: toReal(a), b: b >= VIDEO.durationInFrames ? b : toReal(b), kind: i === 0 ? 'hook' : i === TALKING_HEAD.ranges.length - 1 ? 'cta' : 'mid'}));

export const hasTalkingHead = Boolean(manifest.talkingHead);
export const isTalkingHeadFrame = (f: number) => hasTalkingHead && TH_RANGES.some(({a, b}) => f >= a && f < b);

/** Talking-head layer: one continuous take, shown only inside TALKING_HEAD.ranges, kept in sync. */
export const TalkingHeadLayer: React.FC = () => {
  if (!manifest.talkingHead) return null;
  const src = staticFile(manifest.talkingHead);
  return (
    <>
      {TH_RANGES.map(({a, b, kind}) => (
        <Sequence key={a} from={a} durationInFrames={b - a} layout="none">
          <THClip src={src} from={a} len={b - a} kind={kind} />
        </Sequence>
      ))}
    </>
  );
};

const THClip: React.FC<{src: string; from: number; len: number; kind: string}> = ({src, from, len, kind}) => {
  const f = useCurrentFrame();
  const global = from + f;
  let zoom = 1;
  if (kind === 'hook') zoom = interpolate(f, [0, len], TALKING_HEAD.hookZoom);
  if (kind === 'cta') zoom = interpolate(f, [0, len], TALKING_HEAD.ctaZoom);
  return (
    <AbsoluteFill>
      <OffthreadVideo
        src={src}
        muted
        startFrom={Math.round(TALKING_HEAD.trimStartSec * VIDEO.fps) + from}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`}}
      />
      {/* scrims keep overlays + captions readable */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.7) 100%)'}} />
      <span style={{display: 'none'}}>{global}</span>
    </AbsoluteFill>
  );
};

/** Under one roof: voice, talking-head audio, bgm (ducked) and SFX cues. */
export const Soundtrack: React.FC = () => {
  const vo = manifest.voiceover ? staticFile(manifest.voiceover) : null;
  const thVoice = !vo && manifest.talkingHead && TALKING_HEAD.useClipAudioAsVoice ? staticFile(manifest.talkingHead) : null;
  const hasVoice = Boolean(vo || thVoice);
  const bgmLevel = hasVoice ? AUDIO.bgmDuckedVolume : AUDIO.bgmVolume;
  const total = VIDEO.durationInFrames;
  return (
    <>
      {vo && <Audio src={vo} volume={AUDIO.voiceVolume} />}
      {thVoice && <Audio src={thVoice} volume={AUDIO.voiceVolume} startFrom={Math.round(TALKING_HEAD.trimStartSec * VIDEO.fps)} />}
      {manifest.bgm && (
        <Audio
          src={staticFile(manifest.bgm)}
          loop
          volume={(f) =>
            bgmLevel *
            interpolate(f, [0, AUDIO.bgmFadeFrames, total - AUDIO.bgmFadeFrames * 2, total], [0, 1, 1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          }
        />
      )}
      {SFX_CUES.map((c, i) => (
        <Sequence key={i} from={toReal(c.frame)} durationInFrames={60} layout="none">
          <Audio src={staticFile(`sfx/${c.sfx}.wav`)} volume={(hasVoice ? AUDIO.sfxVolumeUnderVoice : AUDIO.sfxVolume) * (c.gain ?? 1)} />
        </Sequence>
      ))}
    </>
  );
};

/** A b-roll clip if supplied, else null so the caller can draw its placeholder. */
export const brollSrc = (i: number) => {
  const list = manifest.broll as string[];
  if (!list.length) return null;
  return staticFile(list[Math.min(i, list.length - 1)]);
};

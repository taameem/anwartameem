import React from 'react';
import {Composition} from 'remotion';
import {VIDEO} from './config';
import {Reel} from './Reel';

export const Root: React.FC = () => (
  <Composition id="MymensinghReel" component={Reel} durationInFrames={VIDEO.durationInFrames} fps={VIDEO.fps} width={VIDEO.width} height={VIDEO.height} />
);

import React from 'react';
import { EpisodeEngine } from './EpisodeEngine';
import episodeData from '../data/episode_double_tomorrow_ep02.json';
import captionPagesData from '../data/dt_ep02_caption_pages.json';
import { EpisodeSpec } from '../types/episodeSchema';
import { CaptionPage } from '../utils/captionEngine';

export const Episode2Composition: React.FC = () => {
  return (
    <EpisodeEngine
      spec={episodeData as unknown as EpisodeSpec}
      captionPages={captionPagesData as unknown as CaptionPage[]}
    />
  );
};

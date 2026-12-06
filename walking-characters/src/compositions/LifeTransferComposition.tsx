import React from 'react';
import { EpisodeEngine } from './EpisodeEngine';
import episodeData from '../data/episode_life_transfer.json';
import captionPagesData from '../data/lt_caption_pages.json';
import { EpisodeSpec } from '../types/episodeSchema';
import { CaptionPage } from '../utils/captionEngine';

export const LifeTransferComposition: React.FC = () => {
  return (
    <EpisodeEngine
      spec={episodeData as unknown as EpisodeSpec}
      captionPages={captionPagesData as unknown as CaptionPage[]}
    />
  );
};

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import wordData from '../data/word_timestamps.json';

interface WordChunk {
  text: string;
  speaker: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  words: string[];
  wordStarts: number[];
  wordEnds: number[];
}

const CHUNKS = wordData.chunks as WordChunk[];

interface KineticCaptionProps {
  /** Y position override or defaults to bottom safe zone (Y: 1380) */
  top?: number | string;
  bottom?: number | string;
  scale?: number;
}

export const KineticCaption: React.FC<KineticCaptionProps> = ({
  top,
  bottom = 220,
  scale = 1.0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeSec = frame / fps;

  // Find active chunk with persistence hold
  const activeChunk = CHUNKS.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame
  );

  if (!activeChunk) return null;

  // Pop-in spring bounce on chunk arrival
  const chunkAge = frame - activeChunk.startFrame;
  const chunkSpring = spring({
    frame: chunkAge,
    fps,
    config: { damping: 12, stiffness: 260 },
  });

  // Speaker styling
  let speakerBadge = 'NARRATOR';
  let speakerColor = '#FACC15';
  let badgeBg = 'rgba(234, 179, 8, 0.25)';
  let borderColor = 'rgba(250, 204, 21, 0.6)';

  if (activeChunk.speaker === 'Alex') {
    speakerBadge = 'ALEX';
    speakerColor = '#34D399';
    badgeBg = 'rgba(16, 185, 129, 0.25)';
    borderColor = 'rgba(52, 211, 153, 0.7)';
  } else if (activeChunk.speaker === 'Sam') {
    speakerBadge = 'SAM (CALLING)';
    speakerColor = '#38BDF8';
    badgeBg = 'rgba(56, 189, 248, 0.25)';
    borderColor = 'rgba(56, 189, 248, 0.7)';
  } else if (activeChunk.speaker === 'Mia') {
    speakerBadge = 'MIA';
    speakerColor = '#F43F5E';
    badgeBg = 'rgba(244, 63, 94, 0.25)';
    borderColor = 'rgba(244, 63, 94, 0.7)';
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        width: '100%',
        top: top !== undefined ? top : undefined,
        bottom: bottom !== undefined ? bottom : undefined,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 90,
        transform: `scale(${chunkSpring * scale})`,
        transformOrigin: 'center center',
      }}
    >
      {/* 1. SPEAKER BADGE */}
      <div
        style={{
          background: badgeBg,
          border: `2px solid ${speakerColor}`,
          borderRadius: '12px',
          padding: '4px 16px',
          marginBottom: '8px',
          color: speakerColor,
          fontFamily: 'system-ui, sans-serif',
          fontSize: '18px',
          fontWeight: 900,
          letterSpacing: '2px',
          textTransform: 'uppercase',
          backdropFilter: 'blur(8px)',
          boxShadow: `0 0 15px ${badgeBg}`,
        }}
      >
        {speakerBadge}
      </div>

      {/* 2. CAPTION PILL WITH WORD-LEVEL REALTIME HIGHLIGHT */}
      <div
        style={{
          background: 'rgba(5, 8, 16, 0.88)',
          backdropFilter: 'blur(16px)',
          padding: '16px 32px',
          borderRadius: '26px',
          border: `3px solid ${borderColor}`,
          boxShadow:
            '0 20px 50px rgba(0, 0, 0, 0.95), 0 0 30px rgba(0, 0, 0, 0.8)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '14px',
          maxWidth: '920px',
        }}
      >
        {activeChunk.words.map((w, idx) => {
          const wStart = activeChunk.wordStarts[idx];
          const wEnd = activeChunk.wordEnds[idx];
          const isCurrentWord = currentTimeSec >= wStart && currentTimeSec <= wEnd;
          const cleanWord = w.toUpperCase().replace(/[.,!?;:"]/g, '');

          // Emphasize high-voltage key words
          const isSuperKey =
            cleanWord === 'APP' ||
            cleanWord === 'DOUBLES' ||
            cleanWord === 'MIDNIGHT' ||
            cleanWord === 'RETIRED' ||
            cleanWord === 'LOCKS' ||
            cleanWord === '800' ||
            cleanWord === '1024' ||
            cleanWord === '200' ||
            cleanWord === 'STREET' ||
            cleanWord === 'SEND' ||
            cleanWord === 'GOLD' ||
            cleanWord === 'COMPASSION' ||
            cleanWord === '10X';

          const wordColor = isCurrentWord
            ? '#FFFFFF'
            : isSuperKey
            ? speakerColor
            : 'rgba(255, 255, 255, 0.75)';

          const wordScale = isCurrentWord ? 1.12 : 1.0;
          const wordGlow = isCurrentWord
            ? `0 0 20px ${speakerColor}, 0 0 35px ${speakerColor}`
            : isSuperKey
            ? `0 0 12px ${speakerColor}`
            : '0 4px 10px rgba(0, 0, 0, 0.8)';

          return (
            <span
              key={idx}
              style={{
                fontFamily: 'Impact, "Arial Black", sans-serif',
                fontSize: '52px',
                fontWeight: 900,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                color: wordColor,
                WebkitTextStroke: isCurrentWord ? '3px #000000' : '2px #000000',
                paintOrder: 'stroke fill',
                textShadow: wordGlow,
                transform: `scale(${wordScale})`,
                transition: 'transform 0.08s ease, color 0.08s ease',
                display: 'inline-block',
              }}
            >
              {w.toUpperCase()}
            </span>
          );
        })}
      </div>
    </div>
  );
};

import React from 'react';
import { useCurrentFrame } from 'remotion';
import timestampsData from '../../data/zerosum_word_timestamps.json';

interface ChunkWord {
  word: string;
  start: number;
  end: number;
}

export const ZeroSumCaption: React.FC = () => {
  const frame = useCurrentFrame();

  const currentChunk = timestampsData.chunks.find(
    (c) => frame >= c.startFrame && frame < c.endFrame
  );

  if (!currentChunk) {
    return null;
  }

  // Find active word for dynamic color highlight
  const words = timestampsData.words as ChunkWord[];
  const currentTimeSec = frame / 30;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: '80px',
        left: '50%',
        transform: 'translateX(-50%)',
        maxWidth: '880px',
        width: '92%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 80,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          background: 'rgba(3, 7, 18, 0.82)',
          border: '1.5px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '24px',
          padding: '12px 28px',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.9)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '12px',
        }}
      >
        {currentChunk.words.map((w, idx) => {
          const match = words.find((item) => item.word.toLowerCase() === w.toLowerCase());
          const isActive = match && currentTimeSec >= match.start && currentTimeSec <= match.end;

          let color = '#FFFFFF';
          if (isActive) {
            color = '#FACC15'; // Active spoken word
          } else if (['$50,000', '$500', '$38,400', '$160', 'REVERSE', 'KEEP', 'PRISON', 'HEART'].some(k => w.toUpperCase().includes(k))) {
            color = '#38BDF8';
          }

          return (
            <span
              key={idx}
              style={{
                color,
                fontSize: '36px',
                fontWeight: 900,
                fontFamily: 'system-ui, -apple-system, sans-serif',
                letterSpacing: '1px',
                textTransform: 'uppercase',
                textShadow: isActive
                  ? '0 0 18px rgba(250, 204, 21, 0.9), 0 2px 4px #000'
                  : '0 2px 6px rgba(0,0,0,0.95), 0 0 2px #000',
                transform: isActive ? 'scale(1.10)' : 'scale(1.0)',
                transition: 'transform 0.08s ease',
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

import React from 'react';
import { useCurrentFrame } from 'remotion';

interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

interface ChunkData {
  startFrame: number;
  endFrame: number;
  text: string;
  words: string[];
}

export const DoubleTomorrowCaptions: React.FC<{
  timestamps: {
    words: WordTimestamp[];
    chunks: ChunkData[];
  };
}> = ({ timestamps }) => {
  const frame = useCurrentFrame();
  const currentTimeSec = frame / 30;

  const currentChunk = timestamps.chunks.find(
    (c) => frame >= c.startFrame && frame < c.endFrame
  );

  if (!currentChunk) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 100,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'rgba(11, 15, 25, 0.92)',
        border: '2px solid rgba(255, 255, 255, 0.16)',
        borderRadius: 22,
        padding: '12px 28px',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.85)',
        maxWidth: 820,
        zIndex: 80,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          rowGap: 8,
          columnGap: 16,
        }}
      >
        {currentChunk.words.map((rawW, idx) => {
          const w = rawW
            .replace(/\s+([,.;:!?])/g, '$1')
            .replace(/([a-zA-Z])(\d)/g, '$1 $2')
            .replace(/EUROTOMORROW/gi, 'EURO TOMORROW')
            .replace(/\bWHERE HE LOSES\b/gi, 'OR HE LOSES');

          const match = timestamps.words.find(
            (item) => item.word.toLowerCase() === rawW.toLowerCase()
          );
          const isActive =
            match && currentTimeSec >= match.start && currentTimeSec <= match.end;

          let color = '#FFFFFF';
          if (isActive) {
            color = '#FACC15'; // Active spoken word
          } else if (
            ['€1', '€2', '€128', '€1,024', '€800', '€65,000', 'DAY'].some(
              (k) => w.toUpperCase().includes(k)
            )
          ) {
            color = '#38BDF8';
          }

          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                margin: '0 0.16em',
                color,
                fontSize: 36,
                fontWeight: 900,
                fontFamily: 'Inter, system-ui, sans-serif',
                letterSpacing: 1,
                textTransform: 'uppercase',
                textShadow: isActive
                  ? '0 0 18px rgba(250, 204, 21, 0.85), 0 2px 4px #000'
                  : '0 2px 6px rgba(0,0,0,0.95)',
                transform: isActive ? 'scale(1.08)' : 'scale(1.0)',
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

import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

export interface CaptionWord {
  text: string;
  startSec: number;
  endSec: number;
  isHighlight?: boolean;
}

export interface CaptionPage {
  pageIndex: number;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  fullText: string;
  words: CaptionWord[];
}

export interface CaptionRendererProps {
  captionPages: CaptionPage[];
  style?: React.CSSProperties;
}

/**
 * MODULE 2: Flex-Gap Caption Engine
 * Enforces:
 * - 0% Glued Words: container with columnGap: 16px, rowGap: 10px
 * - Isolated Word Spans with display: 'inline-flex', padding: '2px 4px'
 * - High-speed kinetic syllable highlight with scale(1.12) & electric gold glow
 * - Ground-truth spelling preserved from difflib SequenceMatcher
 */
export const FlexGapCaptionRenderer: React.FC<CaptionRendererProps> = ({
  captionPages,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeSec = frame / fps;

  // Active page lookup based on frame bounds
  const activePage = captionPages.find(
    (p) => frame >= p.startFrame && frame < p.endFrame
  );

  if (!activePage) return null;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 80, // Subtitle Rail: strictly below characters (HORIZON_Y = 1360) and lower badge rail (y = 1390-1510)
        left: '50%',
        transform: 'translateX(-50%)',
        maxWidth: 980,
        width: '92%',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: 16, // MATHEMATICALLY PREVENTS GLUED WORDS
        rowGap: 10,
        zIndex: 80,
        pointerEvents: 'none',
        ...style,
      }}
    >
      {activePage.words.map((w, idx) => {
        const isActive = currentTimeSec >= w.startSec && currentTimeSec <= w.endSec;
        let textColor = '#FFFFFF';
        if (isActive) {
          textColor = '#FACC15'; // Electric Gold active syllable pulse
        } else if (w.isHighlight) {
          textColor = '#38BDF8'; // Cyan key term
        }

        return (
          <span
            key={`word-${activePage.pageIndex}-${idx}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '2px 4px', // Isolates boundary box
              color: textColor,
              fontSize: 42,
              fontWeight: 900,
              letterSpacing: 1.5,
              textTransform: 'uppercase',
              textShadow: isActive
                ? '0 0 24px rgba(250, 204, 21, 0.95), 0 3px 6px #000'
                : '0 2px 10px rgba(0,0,0,0.95)',
              transform: isActive ? 'scale(1.12)' : 'scale(1.0)',
              transition: 'transform 0.08s ease',
            }}
          >
            {w.text.trim()}
          </span>
        );
      })}
    </div>
  );
};

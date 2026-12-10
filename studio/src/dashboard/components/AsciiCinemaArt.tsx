import React, { useEffect, useMemo, useState } from "react";

const COLS = 128;
const ROWS = 22;
const RAMP = "  ..,:;+*x#@";

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy);
  const b = hash2d(ix + 1, iy);
  const c = hash2d(ix, iy + 1);
  const d = hash2d(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  return (
    0.58 * smoothNoise(x, y) +
    0.28 * smoothNoise(x * 2.1 + 4.1, y * 2.1 + 1.7) +
    0.14 * smoothNoise(x * 4.3 + 8.3, y * 4.3 + 3.9)
  );
}

function buildPanoramicFrame(tick: number, revealProgress: number): string[] {
  const phase = tick * 0.035;
  const lines: string[] = [];
  const maxRevealRow = Math.floor(revealProgress * ROWS);

  for (let r = 0; r < ROWS; r++) {
    if (r > maxRevealRow) {
      lines.push(" ".repeat(COLS));
      continue;
    }

    const rowRatio = r / ROWS;
    const rowChars: string[] = [];

    for (let c = 0; c < COLS; c++) {
      const colRatio = c / COLS;
      const n = fbm(colRatio * 5.6 + phase, rowRatio * 2.9);

      // Sweeping ridge line inspired by stipple landscape + cinema horizon
      const ridge =
        0.46 -
        0.16 * Math.sin(colRatio * 3.4 + 0.5) -
        0.07 * Math.cos(colRatio * 9.2 - 0.3);

      let density = 0;
      if (rowRatio < ridge - 0.07) {
        // Textured atmospheric sky with open cloud cutouts
        density = n > 0.54 ? 0.08 : 0.72 - n * 0.6;
      } else if (rowRatio < ridge + 0.05) {
        // Crisp negative-space cloud crest
        density = n > 0.65 ? 0.28 : 0.02;
      } else {
        // Rolling hills & water reflection ripples
        const ripple = Math.sin(rowRatio * 38 - tick * 0.18 + colRatio * 8) * 0.5 + 0.5;
        density = (0.34 + 0.5 * n) * (0.48 + 0.52 * ripple) * (0.6 + rowRatio * 0.4);
      }

      const bayer = ((c % 2) * 2 + (r % 2)) * 0.055 - 0.08;
      const clamped = Math.max(0, Math.min(0.99, density + bayer));
      const idx = Math.floor(clamped * RAMP.length);
      rowChars.push(RAMP[idx]);
    }

    lines.push(rowChars.join(""));
  }

  const putOverlay = (row: number, col: number, text: string) => {
    if (row >= lines.length || row > maxRevealRow) return;
    const arr = lines[row].split("");
    for (let i = 0; i < text.length && col + i < COLS; i++) {
      arr[col + i] = text[i];
    }
    lines[row] = arr.join("");
  };

  if (maxRevealRow >= 2) {
    putOverlay(1, 3, "+-- [01] IDEA -----> [02] STORYBOARD -----> [03] MOVING PICTURE --+");
  }
  if (maxRevealRow >= 19) {
    const playStep = tick % 20;
    const bar = "=".repeat(playStep) + ">" + ".".repeat(19 - playStep);
    const frameNum = String((tick % 240) + 1).padStart(3, "0");
    putOverlay(19, 3, `+-- [ ${bar} ]  FRM:${frameNum}  30FPS  9:16 --+`);
  }

  return lines;
}

export const AsciiCinemaArt: React.FC = () => {
  const [tick, setTick] = useState(0);
  const [reveal, setReveal] = useState(0);

  useEffect(() => {
    let frame = 0;
    const revealTimer = window.setInterval(() => {
      frame += 1;
      const p = Math.min(1, frame / 14);
      setReveal(p);
      if (p >= 1) window.clearInterval(revealTimer);
    }, 36);

    const driftTimer = window.setInterval(() => {
      setTick((t) => (t + 1) % 2400);
    }, 150);

    return () => {
      window.clearInterval(revealTimer);
      window.clearInterval(driftTimer);
    };
  }, []);

  const lines = useMemo(() => buildPanoramicFrame(tick, reveal), [tick, reveal]);

  return (
    <figure className="ascii-pano-frame" aria-label="Panoramic ASCII landscape and film timeline">
      <div className="ascii-frame-bar">
        <span>FIG. 01 // TEXT-TO-MOTION FIELD</span>
        <span>128x22 MONOSPACE MATRIX · 30FPS</span>
      </div>
      <pre className="ascii-pano-canvas">{lines.join("\n")}</pre>
    </figure>
  );
};

import React, { useEffect, useMemo, useState } from "react";

const COLS = 74;
const ROWS = 26;
const RAMP = " .,:;+*x#@";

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
    0.28 * smoothNoise(x * 2.05 + 4.1, y * 2.05 + 1.7) +
    0.14 * smoothNoise(x * 4.2 + 8.3, y * 4.2 + 3.9)
  );
}

function buildFrame(tick: number, revealProgress: number): string[] {
  const phase = tick * 0.045;
  const lines: string[] = [];
  const maxRevealRow = Math.floor(revealProgress * ROWS);

  for (let r = 0; r < ROWS; r++) {
    if (r > maxRevealRow) {
      lines.push(" ".repeat(COLS));
      continue;
    }

    const rowRatio = r / ROWS;
    let rowChars: string[] = [];

    for (let c = 0; c < COLS; c++) {
      const colRatio = c / COLS;

      // Upper sky dither + billowing cloud ridge inspired by stipple ASCII art
      const n = fbm(colRatio * 4.4 + phase, rowRatio * 3.1);
      const ridge = 0.42 + 0.14 * Math.sin(colRatio * 5.2 + 0.6) + 0.06 * Math.cos(colRatio * 11.0);

      let density = 0;
      if (rowRatio < ridge - 0.08) {
        // Textured sky with soft cloud cutouts
        density = n > 0.56 ? (n - 0.56) * 0.45 : 0.62 - n * 0.65;
      } else if (rowRatio < ridge + 0.06) {
        // Crisp sunlit cloud crest (open negative space)
        density = n > 0.68 ? 0.25 : 0.04;
      } else {
        // Lower cinema horizon / water reflection ripples
        const ripple = Math.sin(rowRatio * 42 - tick * 0.22 + colRatio * 6) * 0.5 + 0.5;
        density = (0.28 + 0.45 * n) * (0.45 + 0.55 * ripple) * (0.55 + rowRatio * 0.45);
      }

      // Bayer-like subtle dithering for crisp ASCII halftone texture
      const bayer = ((c % 2) * 2 + (r % 2)) * 0.06 - 0.09;
      const clamped = Math.max(0, Math.min(0.99, density + bayer));
      const idx = Math.floor(clamped * RAMP.length);
      rowChars.push(RAMP[idx]);
    }

    lines.push(rowChars.join(""));
  }

  // Overlay crisp editorial film-frame markers on specific rows
  const putOverlay = (row: number, col: number, text: string) => {
    if (row >= lines.length || row > maxRevealRow) return;
    const arr = lines[row].split("");
    for (let i = 0; i < text.length && col + i < COLS; i++) {
      arr[col + i] = text[i];
    }
    lines[row] = arr.join("");
  };

  if (maxRevealRow >= 3) {
    putOverlay(1, 2, "+-- SEQ // 01 ------------------------+");
  }
  if (maxRevealRow >= 22) {
    const playStep = tick % 16;
    const bar = "=".repeat(playStep) + ">" + ".".repeat(15 - playStep);
    const frameNum = String((tick % 240) + 1).padStart(3, "0");
    putOverlay(22, 2, `+-- [ ${bar} ]  FRM:${frameNum}  30FPS --+`);
  }
  if (maxRevealRow >= 24) {
    putOverlay(24, 2, "  IDEA  --->  STORYBOARD  --->  MOVING PICTURE  ");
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
    }, 38);

    const driftTimer = window.setInterval(() => {
      setTick((t) => (t + 1) % 2400);
    }, 150);

    return () => {
      window.clearInterval(revealTimer);
      window.clearInterval(driftTimer);
    };
  }, []);

  const lines = useMemo(() => buildFrame(tick, reveal), [tick, reveal]);

  return (
    <figure className="ascii-frame" aria-label="ASCII illustration of an idea becoming a moving picture">
      <div className="ascii-frame-bar">
        <span>FIG. 01 — TEXT TO MOTION</span>
        <span>9:16 // 1080x1920</span>
      </div>
      <pre className="ascii-canvas">{lines.join("\n")}</pre>
      <div className="ascii-frame-bar ascii-frame-foot">
        <span>[01] PREMISE</span>
        <span>[02] BEATS</span>
        <span>[03] VOICE</span>
        <span>[04] RENDER</span>
      </div>
    </figure>
  );
};

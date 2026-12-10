import React, { useEffect, useMemo, useState } from "react";

const COLS = 84;
const ROWS = 28;

// Base 84x28 cinematic noir rooftop + skyline + film camera scene
const SCENE_TEMPLATE: string[] = [
  "....................................................................................",
  "..+------------------------------------------------------------------------------+..",
  "..| REC  00:00:14:08                                            9:16 // 1080p    |..",
  "..|                                                                      _.._    |..",
  "..|       .        *            .                 .            *        .'  .'   |..",
  "..|                        .                           .               /   /     |..",
  "..|    .        .                  .         +                        |   |      |..",
  "..|                                                 .          .       \\   \\     |..",
  "..|           .          ._______.        ._______                      '._.'    |..",
  "..|    ._______          |::   ::|        |  :::  |     ._____                   |..",
  "..|    | :: :: |   ._____|::   ::|  ._____|  :::  |     | ::: |   .______.       |..",
  "..|    | :: :: |   | : : |:: : ::|  | ::: |  :::  |  .__| ::: |___| :  : |  .___ |..",
  "..|    | :: :: |   | : : |:: : ::|  | ::: |  :::  |  |  | ::: |   | :  : |  |:::||..",
  "..|    | :: :: |___| : : |:: : ::|__| ::: |  :::  |__|  | ::: |   | :  : |__|:::||..",
  "..|____| :: :: |   | : : |:: : ::|  | ::: |  :::  |  |  | ::: |   | :  : |  |:::||..",
  "..|====|=======|===|=====|=======|==|=====|=======|==|==|=====|===|======|==|====|..",
  "..|                                                                              |..",
  "..|       (O)==(O)                                                               |..",
  "..|       [======]====\\          /\\                                              |..",
  "..|        \\____/     \\\\        /  \\      *  SCENE 01 // ROOFTOP NOIR            |..",
  "..|         /||\\       \\\\      /    \\        EXT. SUBWAY OVERPASS - NIGHT        |..",
  "..|        / || \\       \\\\____/      \\                                           |..",
  "..|_______/__||__\\_______\\____________\\__________________________________________|..",
  "..|::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::|..",
  "..|;;:::;;:::;;:::;;:::;;:::;;:::;;:::;;:::;;:::;;:::;;:::;;:::;;:::;;:::;;:::;;:|..",
  "..|  [====================>............]   FRM:001   30FPS   AUDIO:SYNCED        |..",
  "..+------------------------------------------------------------------------------+..",
  "....................................................................................",
];

function buildSceneFrame(tick: number, revealProgress: number): string[] {
  const maxRevealRow = Math.floor(revealProgress * ROWS);
  const lines: string[] = [];

  for (let r = 0; r < ROWS; r++) {
    if (r > maxRevealRow) {
      lines.push(" ".repeat(COLS));
      continue;
    }

    const base = (SCENE_TEMPLATE[r] || "").padEnd(COLS, " ").slice(0, COLS);
    const chars = base.split("");

    // Subtle twinkling stars in upper sky rows (rows 4..8)
    if (r >= 4 && r <= 8) {
      for (let c = 4; c < COLS - 4; c++) {
        if (chars[c] === "." && ((c * 17 + r * 31 + tick) % 29 === 0)) {
          chars[c] = "*";
        } else if (chars[c] === "*" && ((c * 13 + r * 19 + tick) % 11 === 0)) {
          chars[c] = "+";
        }
      }
    }

    // Subtle animated spotlight beam sweeping gently from camera lens (rows 17..21)
    if (r >= 17 && r <= 20) {
      const beamPhase = Math.floor((tick % 16) / 4);
      const beamStart = 24 + (r - 17) * 2 + beamPhase;
      if (beamStart < 40 && chars[beamStart] === " ") {
        chars[beamStart] = ":";
      }
      if (beamStart + 3 < 42 && chars[beamStart + 3] === " ") {
        chars[beamStart + 3] = ".";
      }
    }

    // Subtle water/asphalt shimmer in rows 23..24
    if (r === 23 || r === 24) {
      for (let c = 4; c < COLS - 4; c++) {
        if ((c + tick + r * 3) % 13 === 0) {
          chars[c] = chars[c] === ":" ? ";" : ":";
        }
      }
    }

    // Live REC dot & timecode on row 2
    if (r === 2) {
      const sec = Math.floor(tick / 6) % 60;
      const frm = (tick * 5) % 30;
      const tc = `00:00:${String(14 + sec).padStart(2, "0")}:${String(frm).padStart(2, "0")}`;
      const recChar = tick % 6 < 3 ? "*" : "o";
      const headerText = `${recChar} REC  ${tc}`;
      for (let i = 0; i < headerText.length && 4 + i < COLS - 2; i++) {
        chars[4 + i] = headerText[i];
      }
    }

    // Live timeline progress bar on row 25
    if (r === 25) {
      const playStep = tick % 30;
      const bar = "=".repeat(playStep) + ">" + ".".repeat(29 - playStep);
      const frmStr = String((tick % 240) + 1).padStart(3, "0");
      const barText = `[${bar}]   FRM:${frmStr}   30FPS   AUDIO:SYNCED`.padEnd(74, " ");
      for (let i = 0; i < barText.length && 5 + i < COLS - 4; i++) {
        chars[5 + i] = barText[i];
      }
    }

    lines.push(chars.join(""));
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
    }, 32);

    const animTimer = window.setInterval(() => {
      setTick((t) => (t + 1) % 1800);
    }, 160);

    return () => {
      window.clearInterval(revealTimer);
      window.clearInterval(animTimer);
    };
  }, []);

  const lines = useMemo(() => buildSceneFrame(tick, reveal), [tick, reveal]);

  return (
    <figure className="mac-window" aria-label="macOS ASCII cinema scene preview">
      <div className="mac-titlebar">
        <div className="mac-traffic-lights" aria-hidden="true">
          <span className="mac-dot mac-dot-close" />
          <span className="mac-dot mac-dot-min" />
          <span className="mac-dot mac-dot-max" />
        </div>
        <div className="mac-title">RinoShek — scene_01.mov</div>
        <div className="mac-meta">9:16 // 1080x1920</div>
      </div>

      <div className="mac-ascii-body">
        <pre className="mac-ascii-pre">{lines.join("\n")}</pre>
      </div>

      <div className="mac-statusbar">
        <span>[01] PREMISE</span>
        <span>[02] BEATS</span>
        <span>[03] VOICE</span>
        <span>[04] RENDER</span>
      </div>
    </figure>
  );
};

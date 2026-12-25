/**
 * Single-Browser @remotion/renderer Bundle Worker (2D Noir SVG/DOM Engine)
 * Uses pure software Chromium (no --gl=angle WebGL overhead) + safe multi-tab concurrency.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  ensureBrowser,
  openBrowser,
  renderMedia,
  renderStill,
  selectComposition,
} from "@remotion/renderer";

function parseArgs() {
  const cfgArg = process.argv.find((a) => a.startsWith("--config="));
  if (!cfgArg) {
    throw new Error("Missing --config=<path> argument");
  }
  const cfgPath = path.resolve(cfgArg.slice("--config=".length));
  return JSON.parse(fs.readFileSync(cfgPath, "utf8"));
}

async function main() {
  const cfg = parseArgs();
  const serveUrl = cfg.serveUrl;
  const inputProps = JSON.parse(fs.readFileSync(cfg.propsPath, "utf8"));

  // Safe CPU-scaled concurrency (2-4) for pure SVG/DOM rendering without saturating RAM
  const cpuCount = os.cpus()?.length || 4;
  const renderConcurrency = Math.min(4, Math.max(2, Math.floor(cpuCount / 2) || 2));

  // A local Chrome installation avoids a large Chromium download on Windows.
  const chromePath = process.platform === "win32" && process.env.ProgramFiles
    ? path.join(process.env.ProgramFiles, "Google", "Chrome", "Application", "chrome.exe")
    : null;
  const browserExecutable = chromePath && fs.existsSync(chromePath) ? chromePath : null;
  if (!browserExecutable) await ensureBrowser();
  const browser = await openBrowser("chrome", { browserExecutable });

  let lastPct = -1;
  try {
    const masterComp = await selectComposition({
      serveUrl,
      id: "FernMaster",
      inputProps,
      browserExecutable,
      puppeteerInstance: browser,
    });

    if (cfg.mp4Out) {
      const endFrame = Math.max(1, Number(cfg.mp4EndFrame ?? masterComp.durationInFrames - 1));
      console.log(`STAGE:Rendering MP4 (0-${endFrame}, concurrency=${renderConcurrency})`);
      await renderMedia({
        composition: masterComp,
        serveUrl,
        codec: "h264",
        crf: 16,
        jpegQuality: 96,
        audioBitrate: "192k",
        pixelFormat: "yuv420p",
        outputLocation: cfg.mp4Out,
        inputProps,
        frameRange: [0, endFrame],
        concurrency: renderConcurrency,
        overwrite: true,
        browserExecutable,
        puppeteerInstance: browser,
        onProgress: ({ progress }) => {
          const pct = Math.min(100, Math.max(0, Math.round(progress * 100)));
          if (pct !== lastPct && (pct % 5 === 0 || pct === 100)) {
            lastPct = pct;
            console.log(`PROGRESS:${pct}`);
          }
        },
      });
    }

    if (cfg.climaxOut) {
      const clxFrame = Math.max(0, Math.min(masterComp.durationInFrames - 1, Number(cfg.climaxFrame ?? 0)));
      console.log(`STAGE:Capturing climax frame ${clxFrame}`);
      await renderStill({
        composition: masterComp,
        serveUrl,
        output: cfg.climaxOut,
        inputProps,
        frame: clxFrame,
        imageFormat: "jpeg",
        jpegQuality: 92,
        overwrite: true,
        browserExecutable,
        puppeteerInstance: browser,
      });
    }

    if (Array.isArray(cfg.stills)) {
      for (let i = 0; i < cfg.stills.length; i += 1) {
        const item = cfg.stills[i];
        const fNum = Math.max(0, Math.min(masterComp.durationInFrames - 1, Number(item.frame ?? 0)));
        console.log(`STAGE:Rendering still ${i + 1}/${cfg.stills.length} (frame ${fNum})`);
        await renderStill({
          composition: masterComp,
          serveUrl,
          output: item.out,
          inputProps,
          frame: fNum,
          imageFormat: "jpeg",
          jpegQuality: 92,
          overwrite: true,
          browserExecutable,
          puppeteerInstance: browser,
        });
      }
    }

    if (cfg.coverOut) {
      console.log("STAGE:Capturing 9:16 Cover (FernCover)");
      const coverComp = await selectComposition({
        serveUrl,
        id: "FernCover",
        inputProps,
        browserExecutable,
        puppeteerInstance: browser,
      });
      await renderStill({
        composition: coverComp,
        serveUrl,
        output: cfg.coverOut,
        inputProps,
        frame: 0,
        imageFormat: "jpeg",
        jpegQuality: 92,
        overwrite: true,
        browserExecutable,
        puppeteerInstance: browser,
      });
    }

    console.log("DONE:OK");
  } finally {
    await browser.close({ silent: true });
  }
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});

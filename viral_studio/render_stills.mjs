#!/usr/bin/env node
import path from "node:path";
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const jobsPath = process.argv[2];
if (!jobsPath || !fs.existsSync(jobsPath)) {
  console.error("Usage: node render_stills.mjs <jobs.json>");
  process.exit(1);
}
const jobs = JSON.parse(fs.readFileSync(jobsPath, "utf8"));

const entry = path.resolve("src/index.ts");
console.log("[ViralStills] Bundling 2D studio once...");
const serveUrl = await bundle({ entryPoint: entry });
let browser = await openBrowser("chrome");

try {
  let comp = await selectComposition({
    serveUrl,
    id: "ViralReelMaster",
    puppeteerInstance: browser,
  });

  for (const job of jobs) {
    fs.mkdirSync(path.dirname(job.output), { recursive: true });
    let ok = false;
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        await renderStill({
          composition: comp,
          serveUrl,
          output: job.output,
          frame: job.frame,
          imageFormat: "jpeg",
          jpegQuality: 92,
          puppeteerInstance: browser,
        });
        ok = true;
      } catch (err) {
        console.warn(`[ViralStills] Retry ${attempt}/3 on f${job.frame}: ${err.message}`);
        if (attempt === 3) throw err;
        try { await browser.close({ silent: true }); } catch {}
        browser = await openBrowser("chrome");
        comp = await selectComposition({ serveUrl, id: "ViralReelMaster", puppeteerInstance: browser });
      }
    }
    console.log(`[ViralStills] f${job.frame} -> ${job.output}`);
  }
} finally {
  try { await browser.close({ silent: true }); } catch {}
}

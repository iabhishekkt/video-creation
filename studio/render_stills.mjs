#!/usr/bin/env node
import path from "node:path";
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const args = process.argv.slice(2);
// Expect pairs or JSON specs: node render_stills.mjs <jobsJsonPath>
const jobsPath = args[0];
const compId = args[1] || "ToonShortMaster";
if (!jobsPath || !fs.existsSync(jobsPath)) {
  console.error("Usage: node render_stills.mjs <jobs.json> [CompId]");
  process.exit(1);
}
const jobs = JSON.parse(fs.readFileSync(jobsPath, "utf8"));

const entry = path.resolve("src/index.ts");
console.log(`[FastStills] Bundling studio once (${compId})...`);
const serveUrl = await bundle({ entryPoint: entry });
const browser = await openBrowser("chrome", { chromiumOptions: { gl: "angle" } });

try {
  const comp = await selectComposition({
    serveUrl,
    id: compId,
    puppeteerInstance: browser,
    chromiumOptions: { gl: "angle" },
  });

  for (const job of jobs) {
    fs.mkdirSync(path.dirname(job.output), { recursive: true });
    await renderStill({
      composition: comp,
      serveUrl,
      output: job.output,
      frame: job.frame,
      imageFormat: "jpeg",
      jpegQuality: 90,
      puppeteerInstance: browser,
      chromiumOptions: { gl: "angle" },
    });
    console.log(`[FastStills] Rendered f${job.frame} -> ${job.output}`);
  }
} finally {
  await browser.close({ silent: true });
}

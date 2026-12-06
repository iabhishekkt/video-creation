import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT_DIR = "e:/Reels/viral_studio/public/art_v3";
fs.mkdirSync(OUT_DIR, { recursive: true });

const BACKDROPS = [
  {
    src: "C:/Users/monga/.gemini/antigravity/brain/2a82035d-96e1-41ae-8f7c-2d573ef5b7ed/bg_bedroom_night_1795721209558.jpg",
    dst: "bg_bedroom_night.jpg",
  },
  {
    src: "C:/Users/monga/.gemini/antigravity/brain/2a82035d-96e1-41ae-8f7c-2d573ef5b7ed/bg_doorway_tense_1795721350913.jpg",
    dst: "bg_doorway_tense.jpg",
  },
  {
    src: "C:/Users/monga/.gemini/antigravity/brain/2a82035d-96e1-41ae-8f7c-2d573ef5b7ed/john_room_bg_1794285222660.jpg",
    dst: "bg_desk_night.jpg",
  },
];

const CHARS = [
  {
    src: "C:/Users/monga/.gemini/antigravity/brain/2a82035d-96e1-41ae-8f7c-2d573ef5b7ed/char_protagonist_panic_1795721216531.jpg",
    dst: "char_protagonist_panic.png",
  },
  {
    src: "C:/Users/monga/.gemini/antigravity/brain/2a82035d-96e1-41ae-8f7c-2d573ef5b7ed/char_protagonist_dread_1795721365891.jpg",
    dst: "char_protagonist_dread.png",
  },
];

async function extractCharacter(srcPath, dstPath) {
  const { data, info } = await sharp(srcPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const px = Buffer.from(data);

  // Outer BFS flood-fill from image perimeter so internal eye whites, teeth, and glow stay opaque
  const visited = new Uint8Array(w * h);
  const bgMask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgLike = (idx) => {
    const o = idx * 4;
    const r = px[o];
    const g = px[o + 1];
    const b = px[o + 2];
    const mn = Math.min(r, g, b);
    const mx = Math.max(r, g, b);
    // Crisp white/near-white low-chroma background detector
    return mn >= 232 && mx - mn <= 24;
  };

  const pushIfBg = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isBgLike(idx)) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx / w) | 0;
    if (x > 0) pushIfBg(x - 1, y);
    if (x + 1 < w) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y + 1 < h) pushIfBg(x, y + 1);
  }

  // Apply alpha=0 to exterior background & smooth 1px transition fringe
  for (let idx = 0; idx < w * h; idx++) {
    const o = idx * 4;
    if (bgMask[idx]) {
      px[o + 3] = 0;
      continue;
    }
    const x = idx % w;
    const y = (idx / w) | 0;
    let bgNeighbors = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && bgMask[ny * w + nx]) {
          bgNeighbors++;
        }
      }
    }
    if (bgNeighbors > 0) {
      const lum = (px[o] + px[o + 1] + px[o + 2]) / 3;
      if (lum > 185) {
        // De-fringe bright JPEG white spill along ink edges
        const keep = Math.max(0.15, 1.0 - (bgNeighbors / 8) * ((lum - 180) / 75));
        px[o + 3] = Math.round(px[o + 3] * keep);
        px[o] = Math.round(px[o] * 0.72);
        px[o + 1] = Math.round(px[o + 1] * 0.72);
        px[o + 2] = Math.round(px[o + 2] * 0.72);
      }
    }
  }

  await sharp(px, { raw: { width: w, height: h, channels: 4 } })
    .resize(1024, 1024, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(dstPath);
  console.log(`Extracted ${dstPath} (${w}x${h} -> 1024x1024 RGBA)`);
}

async function main() {
  for (const b of BACKDROPS) {
    const out = path.join(OUT_DIR, b.dst);
    await sharp(b.src).resize(1080, 1920, { fit: "cover" }).jpeg({ quality: 92 }).toFile(out);
    console.log(`Prepared backdrop ${out} (1080x1920)`);
  }
  for (const c of CHARS) {
    const out = path.join(OUT_DIR, c.dst);
    await extractCharacter(c.src, out);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

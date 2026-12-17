/**
 * Multi-Provider Real Raster Image Engine (Zero-Key + Cloud Pro Fallbacks)
 * Priority:
 *  Tier 1: Google Gemini Image / Imagen 3 (if GEMINI_API_KEY provided)
 *  Tier 2: HuggingFace FLUX.1-schnell (if HF_TOKEN) / Fal FLUX (if FAL_KEY)
 *  Tier 3: Pollinations.ai FLUX (zero API key required, real raster JPEG/PNG)
 *
 * Strictly returns real raster image bytes (never SVG puppets).
 */

const GEMINI_IMAGE_CANDIDATES = [
  "gemini-2.5-flash-image",
  "gemini-2.0-flash-preview-image-generation",
];

function clampDim(n, fallback) {
  const v = Number(n || fallback);
  return Math.max(256, Math.min(1280, Math.round(v / 8) * 8));
}

function isValidRaster(buf, contentType) {
  if (!buf || buf.length < 4096) return false;
  const ct = String(contentType || "").toLowerCase();
  if (ct.includes("svg") || ct.includes("text/") || ct.includes("json") || ct.includes("html")) {
    return false;
  }
  // Check magic bytes for PNG, JPEG, WEBP
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return true;
  return ct.startsWith("image/") && !ct.includes("svg");
}

async function tryGeminiImages(promptText, refParts, keys, aspectRatio) {
  if (!keys.GEMINI_API_KEY) return { ok: false, reason: "no_gemini_key" };
  let lastErr = "gemini_image_failed";

  for (const model of GEMINI_IMAGE_CANDIDATES) {
    try {
      const parts = [...(refParts || []), { text: promptText }];
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keys.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { responseModalities: ["IMAGE"] },
          }),
          signal: AbortSignal.timeout(24000),
        }
      );
      if (!resp.ok) {
        lastErr = `${model}:HTTP_${resp.status}`;
        continue;
      }
      const d = await resp.json();
      const outParts = d?.candidates?.[0]?.content?.parts || [];
      const imgPart = outParts.find((p) => p?.inlineData?.data);
      if (!imgPart) {
        lastErr = `${model}:no_image`;
        continue;
      }
      const buf = Buffer.from(imgPart.inlineData.data, "base64");
      const mime = imgPart.inlineData.mimeType || "image/png";
      if (isValidRaster(buf, mime)) {
        return { ok: true, buf, mime, provider: `Gemini (${model})` };
      }
    } catch (err) {
      lastErr = `${model}:${err?.message || "err"}`;
    }
  }

  // Try Imagen 3 predict endpoint if Gemini flash-image returned 404/429
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(keys.GEMINI_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instances: [{ prompt: promptText }],
          parameters: { sampleCount: 1, aspectRatio: aspectRatio === "3:4" ? "3:4" : "9:16" },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );
    if (resp.ok) {
      const d = await resp.json();
      const b64 = d?.predictions?.[0]?.bytesBase64Encoded;
      if (b64) {
        const buf = Buffer.from(b64, "base64");
        if (isValidRaster(buf, "image/png")) {
          return { ok: true, buf, mime: "image/png", provider: "Google Imagen 3" };
        }
      }
    } else {
      lastErr = `imagen-3.0:HTTP_${resp.status}`;
    }
  } catch (err) {
    lastErr = `imagen-3.0:${err?.message || "err"}`;
  }

  return { ok: false, reason: lastErr };
}

async function tryHuggingFaceFlux(promptText, width, height, seed, keys) {
  if (!keys.HF_TOKEN) return { ok: false, reason: "no_hf_token" };
  try {
    const resp = await fetch(
      "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${keys.HF_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: promptText.slice(0, 950),
          parameters: { width: clampDim(width, 576), height: clampDim(height, 1024), seed: Number(seed || 1) },
        }),
        signal: AbortSignal.timeout(30000),
      }
    );
    if (!resp.ok) return { ok: false, reason: `hf_flux:HTTP_${resp.status}` };
    const ct = resp.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await resp.arrayBuffer());
    if (!isValidRaster(buf, ct)) return { ok: false, reason: "hf_flux:invalid_image" };
    return { ok: true, buf, mime: ct.includes("png") ? "image/png" : "image/jpeg", provider: "HuggingFace FLUX.1-schnell" };
  } catch (err) {
    return { ok: false, reason: `hf_flux:${err?.message || "err"}` };
  }
}

async function tryFalFlux(promptText, width, height, seed, keys) {
  if (!keys.FAL_KEY) return { ok: false, reason: "no_fal_key" };
  try {
    const resp = await fetch("https://fal.run/fal-ai/flux/schnell", {
      method: "POST",
      headers: {
        Authorization: `Key ${keys.FAL_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: promptText.slice(0, 950),
        image_size: { width: clampDim(width, 576), height: clampDim(height, 1024) },
        seed: Number(seed || 1),
        num_images: 1,
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!resp.ok) return { ok: false, reason: `fal_flux:HTTP_${resp.status}` };
    const data = await resp.json();
    const imgUrl = data?.images?.[0]?.url;
    if (!imgUrl) return { ok: false, reason: "fal_flux:no_url" };
    const imgResp = await fetch(imgUrl, { signal: AbortSignal.timeout(20000) });
    if (!imgResp.ok) return { ok: false, reason: `fal_fetch:HTTP_${imgResp.status}` };
    const ct = imgResp.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await imgResp.arrayBuffer());
    if (!isValidRaster(buf, ct)) return { ok: false, reason: "fal_flux:invalid_image" };
    return { ok: true, buf, mime: ct.includes("png") ? "image/png" : "image/jpeg", provider: "Fal.ai FLUX.1-schnell" };
  } catch (err) {
    return { ok: false, reason: `fal_flux:${err?.message || "err"}` };
  }
}

const HF_FLUX_SPACES = [
  {
    host: "black-forest-labs-flux-1-schnell",
    label: "FLUX.1-schnell",
    buildData: (p, s, w, h) => [p, s, false, w, h, 4],
  },
  {
    host: "evalstate-flux1-schnell",
    label: "FLUX.1-schnell (Mirror)",
    buildData: (p, s, w, h) => [p, s, false, w, h, 4],
  },
  {
    host: "multimodalart-flux-1-merged",
    label: "FLUX.1-merged",
    buildData: (p, s, w, h) => [p, s, false, w, h, 3.5, 8],
  },
  {
    host: "black-forest-labs-flux-1-dev",
    label: "FLUX.1-dev",
    buildData: (p, s, w, h) => [p, s, false, w, h, 3.5, 16],
  },
];

async function tryHfSpaceFlux(promptText, width, height, seed, keys) {
  const cleanP = String(promptText || "").slice(0, 720);
  const w = clampDim(width, 576);
  const h = clampDim(height, 1024);
  const s = Math.max(1, Number(seed || 1));
  const headers = { "Content-Type": "application/json" };
  if (keys?.HF_TOKEN) headers.Authorization = `Bearer ${keys.HF_TOKEN}`;
  const startIdx = Math.abs(s) % HF_FLUX_SPACES.length;
  const reasons = [];

  for (let offset = 0; offset < HF_FLUX_SPACES.length; offset += 1) {
    const sp = HF_FLUX_SPACES[(startIdx + offset) % HF_FLUX_SPACES.length];
    try {
      const postResp = await fetch(`https://${sp.host}.hf.space/gradio_api/call/infer`, {
        method: "POST",
        headers,
        body: JSON.stringify({ data: sp.buildData(cleanP, s, w, h) }),
        signal: AbortSignal.timeout(12000),
      });
      if (!postResp.ok) {
        reasons.push(`${sp.host}:HTTP_${postResp.status}`);
        continue;
      }
      const { event_id } = await postResp.json();
      if (!event_id) {
        reasons.push(`${sp.host}:no_event_id`);
        continue;
      }

      const sseResp = await fetch(
        `https://${sp.host}.hf.space/gradio_api/call/infer/${encodeURIComponent(event_id)}`,
        { headers: keys?.HF_TOKEN ? { Authorization: `Bearer ${keys.HF_TOKEN}` } : {}, signal: AbortSignal.timeout(26000) }
      );
      if (!sseResp.ok) {
        reasons.push(`${sp.host}_sse:HTTP_${sseResp.status}`);
        continue;
      }
      const sseText = await sseResp.text();
      const completeMatch = sseText.match(/event:\s*complete[\s\S]*?data:\s*(\[[\s\S]*?\])\s*(?:\n|$)/);
      if (!completeMatch) {
        reasons.push(`${sp.host}:quota_or_err`);
        continue;
      }
      const items = JSON.parse(completeMatch[1]);
      const fileUrl = items?.[0]?.url;
      if (!fileUrl) {
        reasons.push(`${sp.host}:no_file_url`);
        continue;
      }

      const imgResp = await fetch(fileUrl, { signal: AbortSignal.timeout(18000) });
      if (!imgResp.ok) {
        reasons.push(`${sp.host}_file:HTTP_${imgResp.status}`);
        continue;
      }
      const ct = imgResp.headers.get("content-type") || "image/webp";
      const buf = Buffer.from(await imgResp.arrayBuffer());
      if (!isValidRaster(buf, ct)) {
        reasons.push(`${sp.host}:invalid_image`);
        continue;
      }
      return {
        ok: true,
        buf,
        mime: ct.includes("png") ? "image/png" : ct.includes("jpeg") ? "image/jpeg" : "image/webp",
        provider: `HuggingFace Space ${sp.label} (Free Real Image)`,
      };
    } catch (err) {
      reasons.push(`${sp.host}:${err?.message || "err"}`);
    }
  }
  return { ok: false, reason: reasons.join("|") || "hf_space_failed" };
}

async function tryPollinationsFlux(promptText, width, height, seed) {
  const cleanPrompt = String(promptText || "").replace(/\s+/g, " ").trim().slice(0, 720);
  const w = clampDim(width, 576);
  const h = clampDim(height, 1024);
  const s = Math.max(1, Number(seed || Math.floor(Math.random() * 100000)));
  const encoded = encodeURIComponent(cleanPrompt);
  const url = `https://image.pollinations.ai/prompt/${encoded}?model=flux&width=${w}&height=${h}&seed=${s}&nologo=true`;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const resp = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent": "RinoShek-Studio/2.0",
          Accept: "image/jpeg,image/png,image/webp,image/*",
        },
        signal: AbortSignal.timeout(24000),
      });
      if (!resp.ok) {
        const errTxt = await resp.text().catch(() => "");
        if (resp.status === 402 || /FREE_LIMIT/i.test(errTxt)) {
          return { ok: false, reason: "pollinations:FREE_LIMIT_45S (wait 45s or add free HF_TOKEN in Settings)" };
        }
        if (attempt === 0 && (resp.status === 502 || resp.status === 503 || resp.status === 504)) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        return { ok: false, reason: `pollinations:HTTP_${resp.status}` };
      }
      const ct = resp.headers.get("content-type") || "image/jpeg";
      const buf = Buffer.from(await resp.arrayBuffer());
      if (!isValidRaster(buf, ct)) {
        return { ok: false, reason: `pollinations:non_raster(${ct},${buf.length}b)` };
      }
      const mime = ct.includes("png") ? "image/png" : ct.includes("webp") ? "image/webp" : "image/jpeg";
      return { ok: true, buf, mime, provider: "Pollinations FLUX (Free Real Image)" };
    } catch (err) {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      return { ok: false, reason: `pollinations:${err?.message || "timeout"}` };
    }
  }
  return { ok: false, reason: "pollinations_failed" };
}

/**
 * Multi-tier real raster image generator.
 * Always tries configured pro keys first, then HuggingFace Space FLUX.1-schnell, then Pollinations FLUX.
 */
export async function generateRealImage({
  prompt,
  refParts = [],
  keys = {},
  width = 576,
  height = 1024,
  seed = 1,
  aspectRatio = "9:16",
  skipGemini = false,
}) {
  const errors = [];

  if (!skipGemini && keys.GEMINI_API_KEY) {
    const t1 = await tryGeminiImages(prompt, refParts, keys, aspectRatio);
    if (t1.ok) return t1;
    errors.push(t1.reason);
  }

  if (keys.HF_TOKEN) {
    const t2 = await tryHuggingFaceFlux(prompt, width, height, seed, keys);
    if (t2.ok) return t2;
    errors.push(t2.reason);
  }

  if (keys.FAL_KEY) {
    const t2b = await tryFalFlux(prompt, width, height, seed, keys);
    if (t2b.ok) return t2b;
    errors.push(t2b.reason);
  }

  const t3 = await tryHfSpaceFlux(prompt, width, height, seed, keys);
  if (t3.ok) return t3;
  errors.push(t3.reason);

  const t4 = await tryPollinationsFlux(prompt, width, height, seed);
  if (t4.ok) return t4;
  errors.push(t4.reason);

  const err = new Error(`All real image providers failed (${errors.join(" -> ")}). Retry in a moment or add HF_TOKEN / FAL_KEY in Settings.`);
  err.code = "IMAGE_GENERATION_FAILED";
  err.retryable = true;
  err.details = errors;
  throw err;
}

export async function generateI2VClip({ imageUrlOrDataUri, motionPrompt, keys = {} }) {
  if (!keys.FAL_KEY) {
    const err = new Error("Image-to-Video animation requires a Fal.ai API key (FAL_KEY) in Settings -> API Keys. Animated camera motion + parallax layers work free without it.");
    err.code = "I2V_KEY_MISSING";
    err.retryable = false;
    throw err;
  }
  const resp = await fetch("https://fal.run/fal-ai/kling-video/v1.6/standard/image-to-video", {
    method: "POST",
    headers: {
      Authorization: `Key ${keys.FAL_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: motionPrompt || "Cinematic slow camera motion, subtle character movement, moody atmospheric depth",
      image_url: imageUrlOrDataUri,
      duration: "5",
      aspect_ratio: "9:16",
    }),
    signal: AbortSignal.timeout(90000),
  });
  if (!resp.ok) {
    const txt = await resp.text().catch(() => "");
    throw new Error(`Fal I2V HTTP ${resp.status}: ${txt.slice(0, 140)}`);
  }
  const d = await resp.json();
  const videoUrl = d?.video?.url;
  if (!videoUrl) throw new Error("Fal I2V returned no video URL");
  return { ok: true, videoUrl, provider: "Fal Kling v1.6 I2V" };
}

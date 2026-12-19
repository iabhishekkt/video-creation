import crypto from "node:crypto";

/**
 * Multi-Provider Real Raster Image Engine (Optional — Animated Cast Engine is default & $0 offline)
 *  Tier 1: Cloudflare Workers AI (CF_ACCOUNT_ID + CF_API_TOKEN, 10k neurons/day) -> badge: FLUX-CF
 *  Tier 2: Hugging Face Free Inference (HF_TOKEN)                                -> badge: FLUX-HF
 *  Tier 3: Google Gemini Image / Imagen 3 (GEMINI_API_KEY, multimodal cast refs) -> badge: Gemini
 *  Optional: Fal.ai FLUX (FAL_KEY)                                               -> badge: FLUX-Fal
 */

const GEMINI_IMAGE_CANDIDATES = [
  "gemini-2.5-flash-image",
  "gemini-2.0-flash-preview-image-generation",
];

function clampDim(n, fallback) {
  const v = Number(n || fallback);
  return Math.max(256, Math.min(1344, Math.round(v / 8) * 8));
}

function sha256Hex(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 24);
}

function isValidRaster(buf, contentType) {
  if (!buf || buf.length < 4096) return false;
  const ct = String(contentType || "").toLowerCase();
  if (ct.includes("svg") || ct.includes("text/") || ct.includes("json") || ct.includes("html")) {
    return false;
  }
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return true;
  return ct.startsWith("image/") && !ct.includes("svg");
}

async function tryCloudflareFlux(promptText, width, height, seed, keys) {
  const accId = String(keys.CF_ACCOUNT_ID || "").trim();
  const token = String(keys.CF_API_TOKEN || "").trim();
  if (!accId || !token) return { ok: false, reason: "no_cf_creds" };
  try {
    const resp = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accId)}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: String(promptText || "").slice(0, 950),
          num_steps: 4,
          width: clampDim(width, 768),
          height: clampDim(height, 1344),
          seed: Math.max(1, Number(seed || Math.floor(Math.random() * 99999999))),
        }),
        signal: AbortSignal.timeout(30000),
      }
    );
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      return { ok: false, reason: `cf_flux:HTTP_${resp.status}${txt ? `:${txt.slice(0, 80)}` : ""}` };
    }
    const ct = (resp.headers.get("content-type") || "").toLowerCase();
    let buf;
    let mime = "image/jpeg";
    if (ct.includes("application/json")) {
      const data = await resp.json();
      const b64 = data?.result?.image;
      if (!b64) return { ok: false, reason: "cf_flux:no_image_b64" };
      buf = Buffer.from(b64, "base64");
      mime = buf[0] === 0x89 ? "image/png" : "image/jpeg";
    } else {
      buf = Buffer.from(await resp.arrayBuffer());
      mime = ct.includes("png") ? "image/png" : "image/jpeg";
    }
    if (!isValidRaster(buf, mime)) return { ok: false, reason: "cf_flux:invalid_image" };
    return {
      ok: true,
      buf,
      mime,
      provider: "Cloudflare FLUX.1-schnell",
      providerBadge: "FLUX-CF",
      imageHash: sha256Hex(buf),
    };
  } catch (err) {
    return { ok: false, reason: `cf_flux:${err?.message || "err"}` };
  }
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
          inputs: String(promptText || "").slice(0, 950),
          parameters: {
            width: clampDim(width, 768),
            height: clampDim(height, 1344),
            seed: Math.max(1, Number(seed || Math.floor(Math.random() * 99999999))),
          },
        }),
        signal: AbortSignal.timeout(30000),
      }
    );
    if (!resp.ok) return { ok: false, reason: `hf_flux:HTTP_${resp.status}` };
    const ct = resp.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await resp.arrayBuffer());
    if (!isValidRaster(buf, ct)) return { ok: false, reason: "hf_flux:invalid_image" };
    return {
      ok: true,
      buf,
      mime: ct.includes("png") ? "image/png" : "image/jpeg",
      provider: "HuggingFace FLUX.1-schnell",
      providerBadge: "FLUX-HF",
      imageHash: sha256Hex(buf),
    };
  } catch (err) {
    return { ok: false, reason: `hf_flux:${err?.message || "err"}` };
  }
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
        return {
          ok: true,
          buf,
          mime,
          provider: `Gemini (${model})`,
          providerBadge: "Gemini",
          imageHash: sha256Hex(buf),
        };
      }
    } catch (err) {
      lastErr = `${model}:${err?.message || "err"}`;
    }
  }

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
          return {
            ok: true,
            buf,
            mime: "image/png",
            provider: "Google Imagen 3",
            providerBadge: "Gemini",
            imageHash: sha256Hex(buf),
          };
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
        prompt: String(promptText || "").slice(0, 950),
        image_size: { width: clampDim(width, 768), height: clampDim(height, 1344) },
        seed: Math.max(1, Number(seed || Math.floor(Math.random() * 99999999))),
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
    return {
      ok: true,
      buf,
      mime: ct.includes("png") ? "image/png" : "image/jpeg",
      provider: "Fal.ai FLUX.1-schnell",
      providerBadge: "FLUX-Fal",
      imageHash: sha256Hex(buf),
    };
  } catch (err) {
    return { ok: false, reason: `fal_flux:${err?.message || "err"}` };
  }
}

export async function generateRealImage({
  prompt,
  refParts = [],
  keys = {},
  width = 768,
  height = 1344,
  seed,
  aspectRatio = "9:16",
  skipGemini = false,
  prevHashes = [],
}) {
  const uniqueSeed = Math.max(1, Number(seed || Math.floor(Math.random() * 99999999)));
  const errors = [];

  // Tier 1: Cloudflare Workers AI ($0, 10k neurons/day, watermark-free)
  if (keys.CF_ACCOUNT_ID && keys.CF_API_TOKEN) {
    const t1 = await tryCloudflareFlux(prompt, width, height, uniqueSeed, keys);
    if (t1.ok) return t1;
    errors.push(t1.reason);
  }

  // Tier 2: Hugging Face Free Inference ($0, watermark-free)
  if (keys.HF_TOKEN) {
    const t2 = await tryHuggingFaceFlux(prompt, width, height, uniqueSeed, keys);
    if (t2.ok) return t2;
    errors.push(t2.reason);
  }

  // Tier 3: Gemini Image / Imagen 3 (multimodal cast references when quota allows)
  if (!skipGemini && keys.GEMINI_API_KEY) {
    const t3 = await tryGeminiImages(prompt, refParts, keys, aspectRatio);
    if (t3.ok) return t3;
    errors.push(t3.reason);
  }

  // Optional Fal.ai FLUX if user configured FAL_KEY
  if (keys.FAL_KEY) {
    const tFal = await tryFalFlux(prompt, width, height, uniqueSeed, keys);
    if (tFal.ok) return tFal;
    errors.push(tFal.reason);
  }

  const reason = errors.length > 0 ? errors.join(" -> ") : "No optional image API key configured";
  const err = new Error(
    `Optional AI image generation unavailable (${reason}). Story-driven animated cast scenes play free without any API key.`
  );
  err.code = "IMAGE_GENERATION_FAILED";
  err.retryable = true;
  err.details = errors;
  throw err;
}

export async function generateI2VClip({ imageUrlOrDataUri, motionPrompt, keys = {} }) {
  if (!keys.FAL_KEY) {
    const err = new Error(
      "Image-to-Video animation requires a Fal.ai API key (FAL_KEY) in Settings -> API Keys. Animated camera motion + parallax layers work free without it."
    );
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

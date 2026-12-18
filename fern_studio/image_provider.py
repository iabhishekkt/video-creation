"""Multi-provider real raster image generator for Fern Studio ($0 Free Tier Priority).

Priority:
  Tier 1: Cloudflare Workers AI (CF_ACCOUNT_ID + CF_API_TOKEN, 10k neurons/day, watermark-free) -> FLUX-CF
  Tier 2: Hugging Face Free Inference (HF_TOKEN, watermark-free)                                -> FLUX-HF
  Tier 3: Google Gemini Image / Imagen 3 (GEMINI_API_KEY, multimodal cast refs)                 -> Gemini
  Tier 4: Pollinations.ai (last-resort keyless fallback w/ unique seed + dup-hash retry)        -> Pollinations
"""

from __future__ import annotations

import base64
import hashlib
import random
import time
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote

import requests

GEMINI_IMAGE_MODELS = (
    "gemini-2.5-flash-image",
    "gemini-2.0-flash-preview-image-generation",
)


def _clamp_dim(val: int, fallback: int) -> int:
    v = int(val or fallback)
    return max(256, min(1344, round(v / 8) * 8))


def _sha256_short(buf: bytes) -> str:
    return hashlib.sha256(buf).hexdigest()[:24]


def _is_valid_raster(buf: bytes, content_type: str = "") -> bool:
    if not buf or len(buf) < 4096:
        return False
    ct = (content_type or "").lower()
    if any(bad in ct for bad in ("svg", "text/", "json", "html")):
        return False
    if buf.startswith(b"\x89PNG\r\n\x1a\n") or buf.startswith(b"\xff\xd8\xff"):
        return True
    if buf[:4] == b"RIFF" and buf[8:12] == b"WEBP":
        return True
    return ct.startswith("image/") and "svg" not in ct


def _provider_badge(label: str) -> str:
    low = (label or "").lower()
    if "cloudflare" in low or "flux-cf" in low:
        return "FLUX-CF"
    if "huggingface" in low or "flux-hf" in low:
        return "FLUX-HF"
    if "gemini" in low or "imagen" in low:
        return "Gemini"
    if "fal" in low:
        return "FLUX-Fal"
    return "Pollinations"


def _try_cloudflare_flux(
    prompt_text: str, width: int, height: int, seed: int, acc_id: str, token: str
) -> Tuple[Optional[bytes], str, str]:
    if not acc_id or not token:
        return None, "", "no_cf_creds"
    try:
        resp = requests.post(
            f"https://api.cloudflare.com/client/v4/accounts/{quote(acc_id, safe='')}/ai/run/@cf/black-forest-labs/flux-1-schnell",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            json={
                "prompt": str(prompt_text or "")[:950],
                "num_steps": 4,
                "width": _clamp_dim(width, 768),
                "height": _clamp_dim(height, 1344),
                "seed": max(1, int(seed or random.randint(1, 99999999))),
            },
            timeout=30,
        )
        if resp.status_code != 200:
            return None, "", f"cf_flux:HTTP_{resp.status_code}"
        ct = (resp.headers.get("content-type") or "").lower()
        if "application/json" in ct:
            b64 = ((resp.json().get("result") or {}).get("image") or "").strip()
            if not b64:
                return None, "", "cf_flux:no_image_b64"
            raw = base64.b64decode(b64)
            mime = "image/png" if raw.startswith(b"\x89PNG") else "image/jpeg"
        else:
            raw = resp.content
            mime = "image/png" if "png" in ct else "image/jpeg"
        if not _is_valid_raster(raw, mime):
            return None, "", "cf_flux:invalid_image"
        return raw, mime, "Cloudflare FLUX.1-schnell"
    except Exception as exc:
        return None, "", f"cf_flux:{exc}"


def _try_hf_flux(prompt_text: str, width: int, height: int, seed: int, hf_token: str) -> Tuple[Optional[bytes], str, str]:
    if not hf_token:
        return None, "", "no_hf_token"
    try:
        resp = requests.post(
            "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
            headers={"Authorization": f"Bearer {hf_token}", "Content-Type": "application/json"},
            json={
                "inputs": str(prompt_text or "")[:950],
                "parameters": {
                    "width": _clamp_dim(width, 768),
                    "height": _clamp_dim(height, 1344),
                    "seed": max(1, int(seed or random.randint(1, 99999999))),
                },
            },
            timeout=30,
        )
        if resp.status_code != 200:
            return None, "", f"hf_flux:HTTP_{resp.status_code}"
        ct = resp.headers.get("content-type", "image/jpeg")
        if not _is_valid_raster(resp.content, ct):
            return None, "", "hf_flux:invalid_image"
        mime = "image/png" if "png" in ct.lower() else "image/jpeg"
        return resp.content, mime, "HuggingFace FLUX.1-schnell"
    except Exception as exc:
        return None, "", f"hf_flux:{exc}"


def _try_gemini_image(
    prompt_text: str,
    ref_parts: List[Dict[str, Any]],
    gemini_key: str,
    aspect_ratio: str = "9:16",
) -> Tuple[Optional[bytes], str, str]:
    if not gemini_key:
        return None, "", "no_gemini_key"

    last_err = "gemini_image_failed"
    for model in GEMINI_IMAGE_MODELS:
        try:
            parts = list(ref_parts or []) + [{"text": prompt_text}]
            resp = requests.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                params={"key": gemini_key},
                json={"contents": [{"parts": parts}], "generationConfig": {"responseModalities": ["IMAGE"]}},
                timeout=26,
            )
            if resp.status_code != 200:
                last_err = f"{model}:HTTP_{resp.status_code}"
                continue
            d = resp.json()
            for part in (d.get("candidates") or [{}])[0].get("content", {}).get("parts", []):
                b64 = (part.get("inlineData") or {}).get("data")
                mime = (part.get("inlineData") or {}).get("mimeType") or "image/png"
                if b64:
                    raw = base64.b64decode(b64)
                    if _is_valid_raster(raw, mime):
                        return raw, mime, f"Gemini ({model})"
            last_err = f"{model}:no_image"
        except Exception as exc:
            last_err = f"{model}:{exc}"

    try:
        resp = requests.post(
            "https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict",
            params={"key": gemini_key},
            json={
                "instances": [{"prompt": prompt_text}],
                "parameters": {"sampleCount": 1, "aspectRatio": "3:4" if aspect_ratio == "3:4" else "9:16"},
            },
            timeout=26,
        )
        if resp.status_code == 200:
            b64 = ((resp.json().get("predictions") or [{}])[0]).get("bytesBase64Encoded")
            if b64:
                raw = base64.b64decode(b64)
                if _is_valid_raster(raw, "image/png"):
                    return raw, "image/png", "Google Imagen 3"
        else:
            last_err = f"imagen-3.0:HTTP_{resp.status_code}"
    except Exception as exc:
        last_err = f"imagen-3.0:{exc}"

    return None, "", last_err


def _try_fal_flux(prompt_text: str, width: int, height: int, seed: int, fal_key: str) -> Tuple[Optional[bytes], str, str]:
    if not fal_key:
        return None, "", "no_fal_key"
    try:
        resp = requests.post(
            "https://fal.run/fal-ai/flux/schnell",
            headers={"Authorization": f"Key {fal_key}", "Content-Type": "application/json"},
            json={
                "prompt": str(prompt_text or "")[:950],
                "image_size": {"width": _clamp_dim(width, 768), "height": _clamp_dim(height, 1344)},
                "seed": max(1, int(seed or random.randint(1, 99999999))),
                "num_images": 1,
            },
            timeout=30,
        )
        if resp.status_code != 200:
            return None, "", f"fal_flux:HTTP_{resp.status_code}"
        img_url = ((resp.json().get("images") or [{}])[0]).get("url")
        if not img_url:
            return None, "", "fal_flux:no_url"
        ir = requests.get(img_url, timeout=20)
        if ir.status_code != 200:
            return None, "", f"fal_fetch:HTTP_{ir.status_code}"
        ct = ir.headers.get("content-type", "image/jpeg")
        if not _is_valid_raster(ir.content, ct):
            return None, "", "fal_flux:invalid_image"
        mime = "image/png" if "png" in ct.lower() else "image/jpeg"
        return ir.content, mime, "Fal.ai FLUX.1-schnell"
    except Exception as exc:
        return None, "", f"fal_flux:{exc}"


def _try_pollinations_flux(
    prompt_text: str, width: int, height: int, seed: int, prev_hashes: Optional[List[str]] = None
) -> Tuple[Optional[bytes], str, str]:
    clean = " ".join(str(prompt_text or "").split()).strip()[:420]
    w = _clamp_dim(width, 768)
    h = _clamp_dim(height, 1344)
    blocked = {x for x in (prev_hashes or []) if x}
    last_err = "pollinations_failed"

    for attempt in range(2):
        s = max(1, int(seed or random.randint(1, 99999999)) + attempt * (7919 + random.randint(1, 9999)))
        enc = quote(clean, safe="")
        u = f"https://image.pollinations.ai/prompt/{enc}?model=flux&width={w}&height={h}&seed={s}&nologo=true&private=true"
        try:
            resp = requests.get(
                u,
                headers={
                    "User-Agent": "RinoShek-Studio/2.1",
                    "Accept": "image/jpeg,image/png,image/webp,image/*",
                    "Cache-Control": "no-cache",
                },
                timeout=26,
            )
            if resp.status_code != 200:
                if resp.status_code == 402 or "FREE_LIMIT" in resp.text:
                    return None, "", "pollinations:FREE_LIMIT_45S (add free CF_API_TOKEN or HF_TOKEN in Settings)"
                last_err = f"pollinations:HTTP_{resp.status_code}"
                if attempt == 0 and resp.status_code in (502, 503, 504):
                    time.sleep(1.5)
                    continue
                return None, "", last_err
            ct = resp.headers.get("content-type", "image/jpeg")
            if not _is_valid_raster(resp.content, ct):
                last_err = f"pollinations:non_raster({ct},{len(resp.content)}b)"
                continue
            digest = _sha256_short(resp.content)
            if digest in blocked and attempt == 0:
                last_err = "pollinations:duplicate_hash"
                time.sleep(0.9)
                continue
            if digest in blocked:
                return None, "", "pollinations:duplicate_image_returned"
            mime = "image/png" if "png" in ct.lower() else ("image/webp" if "webp" in ct.lower() else "image/jpeg")
            return resp.content, mime, "Pollinations FLUX"
        except Exception as exc:
            last_err = f"pollinations:{exc}"
            if attempt == 0:
                time.sleep(1.2)
                continue
    return None, "", last_err


def generate_real_image(
    prompt: str,
    env: Dict[str, str],
    ref_parts: Optional[List[Dict[str, Any]]] = None,
    width: int = 768,
    height: int = 1344,
    seed: Optional[int] = None,
    aspect_ratio: str = "9:16",
    skip_gemini: bool = False,
    prev_hashes: Optional[List[str]] = None,
) -> Tuple[bytes, str, str]:
    """Generate real raster PNG/JPEG/WEBP bytes across Tier 1-4 providers or raise RuntimeError."""
    unique_seed = max(1, int(seed if seed else random.randint(1, 99999999)))
    errors: List[str] = []

    cf_acc = (env.get("CF_ACCOUNT_ID") or "").strip()
    cf_tok = (env.get("CF_API_TOKEN") or "").strip()
    if cf_acc and cf_tok:
        raw, mime, label_or_err = _try_cloudflare_flux(prompt, width, height, unique_seed, cf_acc, cf_tok)
        if raw:
            return raw, mime, label_or_err
        errors.append(label_or_err)

    hf_token = (env.get("HF_TOKEN") or "").strip()
    if hf_token:
        raw, mime, label_or_err = _try_hf_flux(prompt, width, height, unique_seed, hf_token)
        if raw:
            return raw, mime, label_or_err
        errors.append(label_or_err)

    gem_key = (env.get("GEMINI_API_KEY") or "").strip()
    if not skip_gemini and gem_key:
        raw, mime, label_or_err = _try_gemini_image(prompt, ref_parts or [], gem_key, aspect_ratio)
        if raw:
            return raw, mime, label_or_err
        errors.append(label_or_err)

    fal_key = (env.get("FAL_KEY") or "").strip()
    if fal_key:
        raw, mime, label_or_err = _try_fal_flux(prompt, width, height, unique_seed, fal_key)
        if raw:
            return raw, mime, label_or_err
        errors.append(label_or_err)

    raw, mime, label_or_err = _try_pollinations_flux(prompt, width, height, unique_seed, prev_hashes)
    if raw:
        return raw, mime, label_or_err
    errors.append(label_or_err)

    raise RuntimeError(
        f"Image generation failed ({' -> '.join(errors)}). Add free CF_ACCOUNT_ID/CF_API_TOKEN or HF_TOKEN in Settings -> API Keys for watermark-free FLUX."
    )

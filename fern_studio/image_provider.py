"""Multi-provider real raster image generator for Fern Studio (Python backend).

Priority:
  Tier 1: Google Gemini Image / Imagen 3 (if GEMINI_API_KEY configured)
  Tier 2: HuggingFace Inference FLUX.1-schnell (if HF_TOKEN) / Fal FLUX (if FAL_KEY)
  Tier 3: Pollinations.ai FLUX (zero API key required, real raster PNG/JPEG bytes)
"""

from __future__ import annotations

import base64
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
    return max(256, min(1280, round(v / 8) * 8))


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


def _try_hf_flux(prompt_text: str, width: int, height: int, seed: int, hf_token: str) -> Tuple[Optional[bytes], str, str]:
    if not hf_token:
        return None, "", "no_hf_token"
    try:
        resp = requests.post(
            "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
            headers={"Authorization": f"Bearer {hf_token}", "Content-Type": "application/json"},
            json={
                "inputs": prompt_text[:950],
                "parameters": {"width": _clamp_dim(width, 576), "height": _clamp_dim(height, 1024), "seed": int(seed or 1)},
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


def _try_fal_flux(prompt_text: str, width: int, height: int, seed: int, fal_key: str) -> Tuple[Optional[bytes], str, str]:
    if not fal_key:
        return None, "", "no_fal_key"
    try:
        resp = requests.post(
            "https://fal.run/fal-ai/flux/schnell",
            headers={"Authorization": f"Key {fal_key}", "Content-Type": "application/json"},
            json={
                "prompt": prompt_text[:950],
                "image_size": {"width": _clamp_dim(width, 576), "height": _clamp_dim(height, 1024)},
                "seed": int(seed or 1),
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


_HF_FLUX_SPACES = (
    ("black-forest-labs-flux-1-schnell", "FLUX.1-schnell", lambda p, s, w, h: [p, s, False, w, h, 4]),
    ("evalstate-flux1-schnell", "FLUX.1-schnell (Mirror)", lambda p, s, w, h: [p, s, False, w, h, 4]),
    ("multimodalart-flux-1-merged", "FLUX.1-merged", lambda p, s, w, h: [p, s, False, w, h, 3.5, 8]),
    ("black-forest-labs-flux-1-dev", "FLUX.1-dev", lambda p, s, w, h: [p, s, False, w, h, 3.5, 16]),
)


def _try_hf_space_flux(prompt_text: str, width: int, height: int, seed: int, hf_token: str = "") -> Tuple[Optional[bytes], str, str]:
    import json as _json
    import re as _re

    clean_p = str(prompt_text or "")[:720]
    w = _clamp_dim(width, 576)
    h = _clamp_dim(height, 1024)
    s = max(1, int(seed or 1))
    headers = {"Content-Type": "application/json"}
    if hf_token:
        headers["Authorization"] = f"Bearer {hf_token}"
    start_idx = abs(s) % len(_HF_FLUX_SPACES)
    reasons: List[str] = []

    for offset in range(len(_HF_FLUX_SPACES)):
        host, label, build_data = _HF_FLUX_SPACES[(start_idx + offset) % len(_HF_FLUX_SPACES)]
        try:
            post_resp = requests.post(
                f"https://{host}.hf.space/gradio_api/call/infer",
                headers=headers,
                json={"data": build_data(clean_p, s, w, h)},
                timeout=12,
            )
            if post_resp.status_code != 200:
                reasons.append(f"{host}:HTTP_{post_resp.status_code}")
                continue
            event_id = (post_resp.json() or {}).get("event_id")
            if not event_id:
                reasons.append(f"{host}:no_event_id")
                continue

            sse_headers = {"Authorization": f"Bearer {hf_token}"} if hf_token else {}
            sse_resp = requests.get(
                f"https://{host}.hf.space/gradio_api/call/infer/{quote(str(event_id), safe='')}",
                headers=sse_headers,
                timeout=26,
            )
            if sse_resp.status_code != 200:
                reasons.append(f"{host}_sse:HTTP_{sse_resp.status_code}")
                continue
            m = _re.search(r"event:\s*complete[\s\S]*?data:\s*(\[[\s\S]*?\])\s*(?:\n|$)", sse_resp.text)
            if not m:
                reasons.append(f"{host}:quota_or_err")
                continue
            items = _json.loads(m.group(1))
            file_url = (items[0] or {}).get("url") if items else None
            if not file_url:
                reasons.append(f"{host}:no_file_url")
                continue
            ir = requests.get(file_url, timeout=18)
            if ir.status_code != 200:
                reasons.append(f"{host}_file:HTTP_{ir.status_code}")
                continue
            ct = ir.headers.get("content-type", "image/webp")
            if not _is_valid_raster(ir.content, ct):
                reasons.append(f"{host}:invalid_image")
                continue
            mime = "image/png" if "png" in ct.lower() else ("image/jpeg" if "jpeg" in ct.lower() else "image/webp")
            return ir.content, mime, f"HuggingFace Space {label} (Free Real Image)"
        except Exception as exc:
            reasons.append(f"{host}:{exc}")

    return None, "", "|".join(reasons) or "hf_space_failed"


def _try_pollinations_flux(prompt_text: str, width: int, height: int, seed: int) -> Tuple[Optional[bytes], str, str]:
    clean = " ".join(str(prompt_text or "").split()).strip()[:720]
    w = _clamp_dim(width, 576)
    h = _clamp_dim(height, 1024)
    s = max(1, int(seed or random.randint(1, 99999)))
    enc = quote(clean, safe="")
    u = f"https://image.pollinations.ai/prompt/{enc}?model=flux&width={w}&height={h}&seed={s}&nologo=true"
    for attempt in range(2):
        try:
            resp = requests.get(
                u,
                headers={"User-Agent": "RinoShek-Studio/2.0", "Accept": "image/jpeg,image/png,image/webp,image/*"},
                timeout=24,
            )
            if resp.status_code != 200:
                if resp.status_code == 402 or "FREE_LIMIT" in resp.text:
                    return None, "", "pollinations:FREE_LIMIT_45S (wait 45s or add free HF_TOKEN in Settings)"
                if attempt == 0 and resp.status_code in (502, 503, 504):
                    time.sleep(1.5)
                    continue
                return None, "", f"pollinations:HTTP_{resp.status_code}"
            ct = resp.headers.get("content-type", "image/jpeg")
            if not _is_valid_raster(resp.content, ct):
                return None, "", f"pollinations:non_raster({ct},{len(resp.content)}b)"
            mime = "image/png" if "png" in ct.lower() else ("image/webp" if "webp" in ct.lower() else "image/jpeg")
            return resp.content, mime, "Pollinations FLUX (Free Real Image)"
        except Exception as exc:
            if attempt == 0:
                time.sleep(1.2)
                continue
            return None, "", f"pollinations:{exc}"
    return None, "", "pollinations_failed"


def generate_real_image(
    prompt: str,
    env: Dict[str, str],
    ref_parts: Optional[List[Dict[str, Any]]] = None,
    width: int = 576,
    height: int = 1024,
    seed: int = 1,
    aspect_ratio: str = "9:16",
    skip_gemini: bool = False,
) -> Tuple[bytes, str, str]:
    """Generate real raster PNG/JPEG/WEBP bytes across Tier 1-4 providers or raise RuntimeError."""
    errors: List[str] = []

    gem_key = (env.get("GEMINI_API_KEY") or "").strip()
    if not skip_gemini and gem_key:
        raw, mime, label_or_err = _try_gemini_image(prompt, ref_parts or [], gem_key, aspect_ratio)
        if raw:
            return raw, mime, label_or_err
        errors.append(label_or_err)

    hf_token = (env.get("HF_TOKEN") or "").strip()
    if hf_token:
        raw, mime, label_or_err = _try_hf_flux(prompt, width, height, seed, hf_token)
        if raw:
            return raw, mime, label_or_err
        errors.append(label_or_err)

    fal_key = (env.get("FAL_KEY") or "").strip()
    if fal_key:
        raw, mime, label_or_err = _try_fal_flux(prompt, width, height, seed, fal_key)
        if raw:
            return raw, mime, label_or_err
        errors.append(label_or_err)

    raw, mime, label_or_err = _try_hf_space_flux(prompt, width, height, seed, hf_token)
    if raw:
        return raw, mime, label_or_err
    errors.append(label_or_err)

    raw, mime, label_or_err = _try_pollinations_flux(prompt, width, height, seed)
    if raw:
        return raw, mime, label_or_err
    errors.append(label_or_err)

    raise RuntimeError(
        f"All real image providers failed ({' -> '.join(errors)}). Retry in a moment or add HF_TOKEN / FAL_KEY in Settings."
    )

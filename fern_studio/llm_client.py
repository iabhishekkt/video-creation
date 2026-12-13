"""Shared Gemini & Groq JSON/Multimodal API client helpers with safe fallbacks."""
from __future__ import annotations

import base64
import json
import os
import re
import time
from typing import Any, Callable, Dict, List, Optional, Tuple

import requests

from . import load_env

GEMINI_DEFAULT_MODELS = [
    "gemini-3-flash-preview",
    "gemini-4-hydrogen",
    "gemini-3.5-flash-lite",
]
GROQ_TEXT_MODEL = "openai/gpt-oss-120b"


def _resolve_gemini_models(models: Optional[List[str]], env: Dict[str, str]) -> List[str]:
    if models:
        return models
    pref = (env.get("GEMINI_DIRECTOR_MODEL") or "").strip()
    ordered: List[str] = []
    if pref and pref not in ("gemini-4-hydrogen",):
        ordered.append(pref)
    for m in GEMINI_DEFAULT_MODELS:
        if m not in ordered:
            ordered.append(m)
    if pref and pref not in ordered:
        ordered.append(pref)
    return ordered


def _extract_json_block(raw: str) -> Any:
    """Parse JSON from an LLM response even if wrapped in markdown fences or prose."""
    text = (raw or "").strip()
    if not text:
        raise ValueError("Empty LLM response")
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    fenced = re.search(r"```(?:json)?\s*(\{.*?\}|\[.*?\])\s*```", text, flags=re.DOTALL)
    if fenced:
        return json.loads(fenced.group(1))
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end > start:
        return json.loads(text[start : end + 1])
    raise ValueError(f"Could not extract JSON from LLM output: {text[:240]}")


def call_gemini_json(
    prompt: str,
    system_instruction: str = "",
    image_paths: Optional[List[str]] = None,
    models: Optional[List[str]] = None,
    temperature: float = 0.55,
    timeout: int = 38,
    on_status: Optional[Callable[[str, str], None]] = None,
    should_cancel: Optional[Callable[[], bool]] = None,
    meta_out: Optional[Dict[str, str]] = None,
    response_schema: Optional[Dict[str, Any]] = None,
) -> Tuple[Optional[Dict[str, Any]], str]:
    """Call Gemini generateContent REST API returning parsed dict and status note."""
    env = load_env()
    api_key = env.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None, "missing_gemini_key"

    parts: List[Dict[str, Any]] = []
    if image_paths:
        for img_path in image_paths[:8]:
            if os.path.isfile(img_path):
                with open(img_path, "rb") as f:
                    b64 = base64.b64encode(f.read()).decode("ascii")
                mime = "image/png" if img_path.lower().endswith(".png") else "image/jpeg"
                parts.append({"inlineData": {"mimeType": mime, "data": b64}})
    parts.append({"text": prompt})

    gen_cfg: Dict[str, Any] = {
        "temperature": temperature,
        "responseMimeType": "application/json",
    }
    if response_schema:
        gen_cfg["responseSchema"] = response_schema

    payload: Dict[str, Any] = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": gen_cfg,
    }
    if system_instruction:
        payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

    errors: List[str] = []
    for model in _resolve_gemini_models(models, env):
        if should_cancel and should_cancel():
            return None, "cancelled"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        attempts = 2 if model == "gemini-3-flash-preview" else 1
        for attempt in range(attempts):
            if should_cancel and should_cancel():
                return None, "cancelled"
            if on_status:
                suffix = f" (retry {attempt + 1}/{attempts})" if attempt > 0 else ""
                on_status(f"Calling {model}{suffix}...", model)
            try:
                resp = requests.post(
                    url,
                    params={"key": api_key},
                    json=payload,
                    timeout=timeout,
                )
                if resp.status_code in (429, 503) and attempt < attempts - 1:
                    if on_status:
                        on_status(f"{model} busy (HTTP {resp.status_code}) — pacing 2.5s before retry...", model)
                    time.sleep(2.5)
                    continue
                if resp.status_code != 200:
                    errors.append(f"{model}:HTTP_{resp.status_code}")
                    if on_status:
                        on_status(f"{model} returned HTTP {resp.status_code} — switching to backup...", model)
                    break
                data = resp.json()
                candidates = data.get("candidates") or []
                if not candidates:
                    errors.append(f"{model}:no_candidates")
                    break
                text_out = "".join(
                    p.get("text", "")
                    for p in candidates[0].get("content", {}).get("parts", [])
                    if "text" in p
                )
                parsed = _extract_json_block(text_out)
                if isinstance(parsed, dict):
                    if meta_out is not None and errors:
                        meta_out["fallbackReason"] = "; ".join(errors)
                    return parsed, f"gemini:{model}"
                errors.append(f"{model}:non_dict_json")
                break
            except Exception as exc:
                if attempt < attempts - 1:
                    if on_status:
                        on_status(f"{model} {type(exc).__name__} — retrying in 2s...", model)
                    time.sleep(2.0)
                    continue
                errors.append(f"{model}:{type(exc).__name__}")
                break
    if meta_out is not None and errors:
        meta_out["fallbackReason"] = "; ".join(errors)
    return None, ";".join(errors) or "gemini_failed"


def call_groq_json(
    prompt: str,
    system_instruction: str = "",
    model: str = GROQ_TEXT_MODEL,
    temperature: float = 0.55,
    timeout: int = 60,
) -> Tuple[Optional[Dict[str, Any]], str]:
    """Call Groq OpenAI-compatible JSON endpoint as fast fallback."""
    env = load_env()
    api_key = env.get("GROQ_API_KEY", "").strip()
    if not api_key:
        return None, "missing_groq_key"

    messages: List[Dict[str, str]] = []
    if system_instruction:
        messages.append({"role": "system", "content": system_instruction})
    messages.append({"role": "user", "content": prompt})

    try:
        resp = requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "messages": messages,
                "temperature": temperature,
                "response_format": {"type": "json_object"},
            },
            timeout=timeout,
        )
        if resp.status_code != 200:
            return None, f"groq:HTTP_{resp.status_code}"
        content = resp.json()["choices"][0]["message"]["content"]
        parsed = _extract_json_block(content)
        if isinstance(parsed, dict):
            return parsed, f"groq:{model}"
        return None, "groq:non_dict_json"
    except Exception as exc:
        return None, f"groq:{type(exc).__name__}"


def call_best_text_json(
    prompt: str,
    system_instruction: str = "",
    prefer: str = "gemini",
    temperature: float = 0.55,
    on_status: Optional[Callable[[str, str], None]] = None,
    should_cancel: Optional[Callable[[], bool]] = None,
    meta_out: Optional[Dict[str, str]] = None,
    response_schema: Optional[Dict[str, Any]] = None,
) -> Tuple[Optional[Dict[str, Any]], str]:
    """Try preferred provider then fallback automatically."""
    if prefer == "groq":
        if on_status:
            on_status(f"Calling {GROQ_TEXT_MODEL}...", GROQ_TEXT_MODEL)
        res, tag = call_groq_json(prompt, system_instruction, temperature=temperature)
        if res is not None:
            return res, tag
        res2, tag2 = call_gemini_json(
            prompt,
            system_instruction,
            temperature=temperature,
            on_status=on_status,
            should_cancel=should_cancel,
            meta_out=meta_out,
            response_schema=response_schema,
        )
        if meta_out is not None:
            meta_out["fallbackReason"] = f"groq ({tag}) -> {meta_out.get('fallbackReason', '')}".strip(" ->")
        return res2, f"{tag} -> {tag2}"
    res, tag = call_gemini_json(
        prompt,
        system_instruction,
        temperature=temperature,
        on_status=on_status,
        should_cancel=should_cancel,
        meta_out=meta_out,
        response_schema=response_schema,
    )
    if res is not None or (should_cancel and should_cancel()):
        return res, tag
    if on_status:
        on_status(f"Falling back to {GROQ_TEXT_MODEL}...", GROQ_TEXT_MODEL)
    res2, tag2 = call_groq_json(prompt, system_instruction, temperature=temperature)
    if meta_out is not None:
        meta_out["fallbackReason"] = tag
    return res2, f"{tag} -> {tag2}"


def transcribe_with_groq_whisper(audio_path: str, timeout: int = 90) -> Tuple[str, List[Dict[str, Any]], str]:
    """Transcribe audio file via Groq whisper-large-v3-turbo returning (full_text, words, status)."""
    env = load_env()
    api_key = env.get("GROQ_API_KEY", "").strip()
    if not api_key:
        return "", [], "missing_groq_key"
    if not os.path.isfile(audio_path):
        return "", [], "missing_audio_file"

    try:
        with open(audio_path, "rb") as f:
            resp = requests.post(
                "https://api.groq.com/openai/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {api_key}"},
                files={"file": (os.path.basename(audio_path), f, "audio/wav")},
                data={
                    "model": "whisper-large-v3-turbo",
                    "response_format": "verbose_json",
                    "timestamp_granularities[]": "word",
                },
                timeout=timeout,
            )
        if resp.status_code != 200:
            return "", [], f"groq_whisper:HTTP_{resp.status_code}"
        data = resp.json()
        text = (data.get("text") or "").strip()
        words = [
            {
                "text": str(w.get("word", "")).strip(),
                "startSec": round(float(w.get("start", 0.0)), 3),
                "endSec": round(float(w.get("end", 0.1)), 3),
            }
            for w in (data.get("words") or [])
            if str(w.get("word", "")).strip()
        ]
        return text, words, "groq:whisper-large-v3-turbo"
    except Exception as exc:
        return "", [], f"groq_whisper:{type(exc).__name__}"

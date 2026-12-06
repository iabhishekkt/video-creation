"""Unified Non-Blocking Background Task Queue, SSE Event Bus & Model Provenance."""
from __future__ import annotations

import copy
import threading
import uuid
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional

_LOCK = threading.Lock()
_JOBS: Dict[str, Dict[str, Any]] = {}
_EVENT_COND = threading.Condition(_LOCK)
_EVENT_SEQ = 1
_VAULT_REV = 1

MODEL_DISPLAY_NAMES = {
    "gemini-4-hydrogen": "Gemini 4 Hydrogen",
    "gemini-3-flash-preview": "Gemini 3 Flash",
    "gemini-3.5-flash-lite": "Gemini 3.5 Flash-Lite",
    "gemini-3.1-flash-lite-preview": "Gemini 3.1 Flash-Lite",
    "gemini-2.5-flash-preview-tts": "Gemini 2.5 Flash TTS",
    "openai/gpt-oss-120b": "Groq GPT-OSS-120B",
    "whisper-large-v3-turbo": "Groq Whisper v3 Turbo",
    "edge": "Edge-TTS Neural",
    "edge_fallback": "Edge-TTS Neural (Fallback)",
    "gemini": "Gemini 2.5 Flash TTS",
    "offline_fallback": "Offline Safety Template",
}


def human_model_name(raw_tag: str) -> str:
    if not raw_tag:
        return "Unknown"
    clean = raw_tag.split("gemini:")[-1].split("groq:")[-1].strip()
    if clean in MODEL_DISPLAY_NAMES:
        return MODEL_DISPLAY_NAMES[clean]
    for k, label in MODEL_DISPLAY_NAMES.items():
        if k in raw_tag:
            return label
    return clean


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def notify_vault_changed(new_rev: int) -> None:
    global _EVENT_SEQ, _VAULT_REV
    with _LOCK:
        _VAULT_REV = max(_VAULT_REV, int(new_rev))
        _EVENT_SEQ += 1
        _EVENT_COND.notify_all()


def notify_render_event() -> None:
    global _EVENT_SEQ
    with _LOCK:
        _EVENT_SEQ += 1
        _EVENT_COND.notify_all()


def get_event_state() -> tuple[int, int]:
    with _LOCK:
        return _EVENT_SEQ, _VAULT_REV


def wait_for_event_change(last_seq: int, timeout_sec: float = 12.0) -> tuple[int, int]:
    with _LOCK:
        if _EVENT_SEQ == last_seq:
            _EVENT_COND.wait(timeout=timeout_sec)
        return _EVENT_SEQ, _VAULT_REV


def _strip_heavy_result(res: Any) -> Any:
    if not isinstance(res, dict):
        return res
    return {k: v for k, v in res.items() if k != "vault"}


def to_light_summary(job: Dict[str, Any]) -> Dict[str, Any]:
    out = {k: v for k, v in job.items() if k != "result"}
    res = job.get("result")
    if isinstance(res, dict):
        compact: Dict[str, Any] = {}
        for k in ("mp4Url", "mp4Path", "contactSheetUrl", "audioUrl", "integratedLufs", "totalDurationSec", "voiceEngineLabel", "modelProvenance", "qaReport", "batchCount"):
            if k in res:
                compact[k] = res[k]
        out["result"] = compact if compact else None
    else:
        out["result"] = None
    return out


def start_tracked_job(
    kind: str,
    account_id: str,
    series_id: str,
    title: str,
    worker_fn: Callable[[str, Callable[..., None], Callable[[], bool]], Dict[str, Any]],
) -> Dict[str, Any]:
    global _EVENT_SEQ
    job_id = f"{kind[:3]}_{uuid.uuid4().hex[:8]}"
    now = _now_iso()
    job = {
        "jobId": job_id,
        "kind": kind,
        "accountId": account_id,
        "seriesId": series_id,
        "title": title,
        "status": "queued",
        "stage": "Queued",
        "progressPct": 5,
        "progressText": f"Starting {kind} task...",
        "modelsUsed": {},
        "cancelRequested": False,
        "createdAt": now,
        "updatedAt": now,
        "finishedAt": None,
        "result": None,
        "error": "",
    }
    with _LOCK:
        _JOBS[job_id] = job
        _EVENT_SEQ += 1
        _EVENT_COND.notify_all()
        if len(_JOBS) > 30:
            oldest = sorted(_JOBS.keys(), key=lambda k: _JOBS[k]["createdAt"])[:-30]
            for old_k in oldest:
                if _JOBS[old_k]["status"] not in ("queued", "running"):
                    _JOBS.pop(old_k, None)

    def _update(
        *,
        stage: Optional[str] = None,
        pct: Optional[int] = None,
        text: Optional[str] = None,
        model_key: Optional[str] = None,
        model_val: Optional[str] = None,
    ) -> None:
        global _EVENT_SEQ
        with _LOCK:
            j = _JOBS.get(job_id)
            if not j:
                return
            if j["status"] == "queued":
                j["status"] = "running"
            if stage is not None:
                j["stage"] = stage
            if pct is not None:
                j["progressPct"] = max(0, min(100, int(pct)))
            if text is not None:
                j["progressText"] = text
            if model_key and model_val:
                j["modelsUsed"][model_key] = human_model_name(model_val)
            j["updatedAt"] = _now_iso()
            _EVENT_SEQ += 1
            _EVENT_COND.notify_all()

    def _is_cancelled() -> bool:
        with _LOCK:
            return bool(_JOBS.get(job_id, {}).get("cancelRequested"))

    def _runner() -> None:
        global _EVENT_SEQ
        try:
            _update(stage="Running", pct=10)
            res = worker_fn(job_id, _update, _is_cancelled)
            with _LOCK:
                j = _JOBS[job_id]
                if j["cancelRequested"]:
                    j["status"] = "cancelled"
                    j["stage"] = "Cancelled"
                    j["progressText"] = "Cancelled by creator."
                else:
                    j["status"] = "done"
                    j["stage"] = "Complete"
                    j["progressPct"] = 100
                    j["result"] = _strip_heavy_result(res)
                    if isinstance(res, dict) and res.get("summaryText"):
                        j["progressText"] = str(res["summaryText"])
                j["updatedAt"] = _now_iso()
                j["finishedAt"] = _now_iso()
                _EVENT_SEQ += 1
                _EVENT_COND.notify_all()
        except Exception as exc:
            with _LOCK:
                j = _JOBS[job_id]
                j["status"] = "cancelled" if j["cancelRequested"] else "error"
                j["stage"] = "Cancelled" if j["cancelRequested"] else "Error"
                j["error"] = str(exc)
                j["progressText"] = "Cancelled by creator." if j["cancelRequested"] else str(exc)[:200]
                j["updatedAt"] = _now_iso()
                j["finishedAt"] = _now_iso()
                _EVENT_SEQ += 1
                _EVENT_COND.notify_all()

    threading.Thread(target=_runner, daemon=True).start()
    return to_light_summary(job)


def request_cancel_job(job_id: str) -> Dict[str, Any]:
    global _EVENT_SEQ
    with _LOCK:
        j = _JOBS.get(job_id)
        if not j:
            raise KeyError(f"Job not found: {job_id}")
        if j["status"] in ("queued", "running"):
            j["cancelRequested"] = True
            j["progressText"] = "Cancelling after current step..."
            j["updatedAt"] = _now_iso()
            _EVENT_SEQ += 1
            _EVENT_COND.notify_all()
        return to_light_summary(j)


def get_job(job_id: str) -> Dict[str, Any]:
    with _LOCK:
        if job_id not in _JOBS:
            raise KeyError(f"Job not found: {job_id}")
        return copy.deepcopy(_JOBS[job_id])


def list_jobs(limit: int = 16) -> List[Dict[str, Any]]:
    with _LOCK:
        items = sorted(_JOBS.values(), key=lambda x: x["createdAt"], reverse=True)
        return [to_light_summary(j) for j in items[:limit]]

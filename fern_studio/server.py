"""FastAPI Showrunner Studio Server (127.0.0.1:8765).

Serves the React/Remotion-Player Dashboard UI, multi-account Vault APIs,
2-Pass Showrunner Writer, Edge-TTS/Gemini Audio Mixer, Rolling Backups,
Video-to-Memory MP4 Recovery, and Cost-Gated 3D MP4 Exports.
"""
from __future__ import annotations

import asyncio
import base64
import copy
import json
import os
import re
import shutil
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict, List, Optional

import uvicorn
import requests
from fastapi import Body, Depends, FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response as FastAPIResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import (
    AUDIO_DIR,
    DASHBOARD_DIST_DIR,
    EXPORTS_DIR,
    FERN_ASSETS_DIR,
    PUBLIC_DIR,
    REELS_ROOT,
    WORK_DIR,
    ensure_dirs,
    load_env,
)
from .audio import build_episode_audio, synthesize_beat_preview
from .auth import (
    authenticate_user,
    clear_session_cookie,
    get_optional_user,
    is_auth_required,
    issue_session_token,
    list_collaborators,
    require_user,
    set_session_cookie,
    upsert_collaborator,
)
from .jobs import (
    get_event_state,
    get_job,
    list_jobs,
    notify_vault_changed,
    request_cancel_job,
    start_tracked_job,
    wait_for_event_change,
)
from .renderer import cancel_render_job, get_render_job, list_recent_jobs, start_render_job
from .vault import (
    DraftConflictError,
    DraftOccupiedError,
    add_account,
    add_series,
    commit_episode_record,
    create_backup,
    delete_character,
    delete_series,
    find_account_series,
    import_vault_bundle,
    list_backups,
    load_episode_into_draft,
    load_vault,
    mark_episode_posted,
    redo_depth,
    redo_last,
    register_vault_change_hook,
    restore_backup,
    sanitize_character,
    save_vault,
    start_next_episode_draft,
    undo_depth,
    undo_last,
    update_series_memory,
    upsert_character,
)
from .video_recovery import recover_from_script_text, recover_from_video_file
from .storage import get_storage_status, sync_drive_vault
from .image_provider import generate_real_image
from .writer import apply_beats_to_draft, beat_ai_action, generate_hooks_and_draft, pitch_story_directions, suggest_premises

ensure_dirs()
register_vault_change_hook(notify_vault_changed)

app = FastAPI(title="Fern 3D Showrunner Studio", version="3.0.0")
_frontend_origins = [
    o.strip()
    for o in (load_env().get("CORS_ORIGINS") or "").split(",")
    if o.strip()
] or ["http://localhost:5173", "http://127.0.0.1:5173", "http://127.0.0.1:8765"]
_explicit_frontend = (load_env().get("FRONTEND_ORIGIN") or "").strip().rstrip("/")
if _explicit_frontend and _explicit_frontend not in _frontend_origins:
    _frontend_origins.append(_explicit_frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=_frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def _static_cache_headers(request: Request, call_next):
    resp = await call_next(request)
    path = request.url.path
    if path.startswith("/api/") or "text/event-stream" in (resp.headers.get("content-type") or ""):
        return resp
    if path.startswith(("/fern_assets/mugshots/", "/fern_assets/cast/", "/fern_assets/scenes/")):
        resp.headers["Cache-Control"] = "no-cache, must-revalidate"
    elif path.startswith("/fern_assets/") or path.startswith("/fonts/") or path.startswith("/assets/"):
        resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    elif path == "/" or path.endswith(".html") or (resp.headers.get("content-type") or "").startswith("text/html"):
        resp.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    return resp


class CreateAccountReq(BaseModel):
    handle: str
    platform: str = "YT"
    displayName: str = ""
    niche: str = "Viral Visual Storytelling"
    defaultVoice: str = "andrew"
    initialSeriesTitle: str = "Untitled Story"
    initialSeriesPremise: str = ""
    storyFormat: str = "story_explainer"
    visualStyle: str = "auto"
    customFormatNote: str = ""


class CreateSeriesReq(BaseModel):
    title: str
    premise: str = ""
    genreTone: str = "Viral visual storytelling"
    defaultSet: str = "auto"
    defaultMood: str = "auto"
    targetDurationSec: int = 45
    plannedParts: Optional[int] = None
    storyFormat: str = "story_explainer"
    visualStyle: str = "auto"
    customFormatNote: str = ""


class UpdateMemoryReq(BaseModel):
    title: Optional[str] = None
    premise: Optional[str] = None
    genreTone: Optional[str] = None
    viewerTopComment: Optional[str] = None
    defaultSet: Optional[str] = None
    defaultMood: Optional[str] = None
    targetDurationSec: Optional[int] = None
    plannedParts: Optional[int] = None
    storyStatus: Optional[str] = None
    storyFormat: Optional[str] = None
    visualStyle: Optional[str] = None
    customFormatNote: Optional[str] = None
    loreFacts: Optional[List[str]] = None
    unresolvedThreads: Optional[List[str]] = None
    locationsSeen: Optional[List[str]] = None
    pronunciationMap: Optional[Dict[str, str]] = None
    locationStates: Optional[Dict[str, Any]] = None
    signatureProps: Optional[Dict[str, Any]] = None


class SuggestPremiseReq(BaseModel):
    projectName: str = ""
    storyFormat: str = "story_explainer"
    visualStyle: str = "auto"
    previousSuggestions: List[str] = []


class PitchReq(BaseModel):
    viewerComment: str = ""


class BeatAiReq(BaseModel):
    action: str = "punch_up"
    beatIndex: int = 0
    narration: str = ""
    toneMode: str = "sharper"
    promptNote: str = ""
    beats: Optional[List[Dict[str, Any]]] = None


class WriterReq(BaseModel):
    topicHint: str = ""
    viewerComment: str = ""
    targetDurationSec: int = 35
    preferProvider: str = "gemini"
    endingMode: str = "cliffhanger"
    targetEpisodeNumber: Optional[int] = None


class LoginReq(BaseModel):
    username: str
    password: str


class CollaboratorReq(BaseModel):
    username: str
    password: str
    displayName: str = ""


class UndoRedoReq(BaseModel):
    seriesId: str = ""


class BeatsSaveReq(BaseModel):
    title: str
    logline: str = ""
    beats: List[Dict[str, Any]]
    hookVariants: Optional[Dict[str, str]] = None
    recapLine: Optional[str] = None
    coverHeadline: Optional[str] = None
    hookHeadline: Optional[str] = None
    publishKit: Optional[Dict[str, Any]] = None
    endingMode: Optional[str] = None
    expectedVersion: Optional[int] = None


class NextEpReq(BaseModel):
    archiveCurrent: bool = False
    endingMode: str = ""


class CastMugshotReq(BaseModel):
    castId: str
    dataUrl: str


class CastCustomizeReq(BaseModel):
    accountId: str
    seriesId: str
    castId: str
    action: str = "save"
    patch: Dict[str, Any] = {}
    tweakInstruction: str = ""
    artDirection: Optional[str] = None
    referenceDataUrl: str = ""


class CastGenerateReq(BaseModel):
    customPrompt: Optional[str] = None
    patch: Optional[Dict[str, Any]] = None


class CastRefineReq(BaseModel):
    instruction: str = ""
    customPrompt: Optional[str] = None
    patch: Optional[Dict[str, Any]] = None


class CastApproveReq(BaseModel):
    approved: bool = True


class GenerateScenesReq(BaseModel):
    shotGroupId: Optional[str] = None
    force: bool = False


class MarkPostedReq(BaseModel):
    platformUrl: str = ""


class AudioReq(BaseModel):
    voiceEngine: str = "edge"


class PreviewBeatReq(BaseModel):
    text: str
    voice: str = "andrew"
    voiceEngine: str = "edge"
    pronunciationMap: Optional[Dict[str, str]] = None


class CommitReq(BaseModel):
    title: str
    summary: str = ""
    newLoreFacts: List[str] = []
    resolvedThreads: List[str] = []
    newThreads: List[str] = []


class RenderReq(BaseModel):
    mode: str = "hook_6s"


class LocalRecoverReq(BaseModel):
    videoPath: str = ""
    scriptText: str = ""
    autoMerge: bool = True


class RestoreBackupReq(BaseModel):
    filename: str


class SettingsEnvUpdateReq(BaseModel):
    updates: Dict[str, str] = {}
    clearKeys: List[str] = []


class TestKeyReq(BaseModel):
    provider: str
    apiKey: str = ""


MANAGED_ENV_KEYS = (
    "GEMINI_API_KEY",
    "GROQ_API_KEY",
    "HF_TOKEN",
    "FAL_KEY",
    "ELEVENLABS_API_KEY",
    "OPENAI_API_KEY",
    "GEMINI_DIRECTOR_MODEL",
    "GEMINI_VISION_MODEL",
    "RINOSHEK_DRIVE_DIR",
    "RINOSHEK_DRIVE_FOLDER_ID",
    "AUTH_REQUIRED",
)
SECRET_ENV_KEYS = {"GEMINI_API_KEY", "GROQ_API_KEY", "HF_TOKEN", "FAL_KEY", "ELEVENLABS_API_KEY", "OPENAI_API_KEY"}


def _mask_secret(val: str) -> str:
    clean = (val or "").strip()
    if not clean:
        return ""
    if len(clean) <= 8:
        return "••••••••"
    return f"{clean[:4]}••••{clean[-4:]}"


def _build_settings_env_payload() -> Dict[str, Any]:
    env_path = os.path.join(REELS_ROOT, ".env")
    env_vals = load_env(env_path)
    return {
        "workspaceRoot": REELS_ROOT,
        "envFileExists": os.path.isfile(env_path),
        "environment": {
            "ffmpeg": bool(shutil.which("ffmpeg")),
            "ffprobe": bool(shutil.which("ffprobe")),
            "node": bool(shutil.which("node")),
            "npm": bool(shutil.which("npm") or shutil.which("npm.cmd")),
            "dashboardBuilt": os.path.isfile(os.path.join(DASHBOARD_DIST_DIR, "index.html")),
        },
        "keys": {
            k: {
                "configured": bool(env_vals.get(k, "").strip()),
                "maskedPreview": _mask_secret(env_vals.get(k, "")) if k in SECRET_ENV_KEYS else env_vals.get(k, "").strip(),
                "isSecret": k in SECRET_ENV_KEYS,
            }
            for k in MANAGED_ENV_KEYS
        },
    }


def _update_env_file(updates: Dict[str, str], clear_keys: List[str]) -> None:
    env_path = os.path.join(REELS_ROOT, ".env")
    example_path = os.path.join(REELS_ROOT, ".env.example")
    src_path = env_path if os.path.isfile(env_path) else (example_path if os.path.isfile(example_path) else "")
    lines: List[str] = []
    if src_path:
        with open(src_path, "r", encoding="utf-8", errors="ignore") as f:
            lines = f.read().splitlines()

    clean_updates: Dict[str, str] = {}
    for k, v in (updates or {}).items():
        if k in MANAGED_ENV_KEYS:
            clean_val = str(v or "").replace("\r", "").replace("\n", "").strip()
            if clean_val:
                clean_updates[k] = clean_val
    clear_set = {k for k in (clear_keys or []) if k in MANAGED_ENV_KEYS}

    written: set[str] = set()
    out_lines: List[str] = []
    for raw_line in lines:
        stripped = raw_line.strip()
        if stripped and not stripped.startswith("#") and "=" in stripped:
            k = stripped.split("=", 1)[0].strip()
            if k in clear_set:
                out_lines.append(f"{k}=")
                os.environ.pop(k, None)
                written.add(k)
                continue
            if k in clean_updates:
                out_lines.append(f"{k}={clean_updates[k]}")
                os.environ[k] = clean_updates[k]
                written.add(k)
                continue
        out_lines.append(raw_line)

    for k, val in clean_updates.items():
        if k not in written:
            out_lines.append(f"{k}={val}")
            os.environ[k] = val
            written.add(k)
    for k in clear_set:
        if k not in written:
            out_lines.append(f"{k}=")
            os.environ.pop(k, None)

    tmp_path = f"{env_path}.{uuid.uuid4().hex[:6]}.tmp"
    with open(tmp_path, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(out_lines).rstrip() + "\n")
    os.replace(tmp_path, env_path)


@app.get("/api/settings/env")
def api_get_settings_env():
    return _build_settings_env_payload()


@app.put("/api/settings/env")
def api_put_settings_env(req: SettingsEnvUpdateReq):
    _update_env_file(req.updates, req.clearKeys)
    return _build_settings_env_payload()


@app.post("/api/settings/test-key")
def api_test_settings_key(req: TestKeyReq):
    provider = (req.provider or "").strip().lower()
    key_map = {
        "gemini": "GEMINI_API_KEY",
        "groq": "GROQ_API_KEY",
        "huggingface": "HF_TOKEN",
        "fal": "FAL_KEY",
        "elevenlabs": "ELEVENLABS_API_KEY",
        "openai": "OPENAI_API_KEY",
    }
    env_var = key_map.get(provider)
    if not env_var:
        raise HTTPException(status_code=400, detail=f"Unsupported provider: {req.provider}")

    candidate = (req.apiKey or "").strip() or load_env().get(env_var, "").strip()
    if not candidate:
        return {"ok": False, "provider": provider, "detail": f"{env_var} is not configured yet."}

    try:
        if provider == "gemini":
            resp = requests.get(
                "https://generativelanguage.googleapis.com/v1beta/models",
                params={"key": candidate},
                timeout=10,
            )
            if resp.status_code == 200:
                count = len((resp.json() or {}).get("models", []))
                return {"ok": True, "provider": provider, "detail": f"Connected to Google AI Studio ({count} models available)."}
            return {"ok": False, "provider": provider, "detail": f"Gemini rejected key (HTTP {resp.status_code})."}
        if provider == "groq":
            resp = requests.get(
                "https://api.groq.com/openai/v1/models",
                headers={"Authorization": f"Bearer {candidate}"},
                timeout=10,
            )
            if resp.status_code == 200:
                return {"ok": True, "provider": provider, "detail": "Connected to Groq API & Whisper alignment."}
            return {"ok": False, "provider": provider, "detail": f"Groq rejected key (HTTP {resp.status_code})."}
        if provider == "huggingface":
            resp = requests.get(
                "https://huggingface.co/api/whoami-v2",
                headers={"Authorization": f"Bearer {candidate}"},
                timeout=10,
            )
            if resp.status_code == 200:
                return {"ok": True, "provider": provider, "detail": "Connected to HuggingFace FLUX.1-schnell."}
            return {"ok": False, "provider": provider, "detail": f"HuggingFace rejected token (HTTP {resp.status_code})."}
        if provider == "fal":
            return {"ok": len(candidate) > 10, "provider": provider, "detail": "Fal.ai key saved for FLUX & Kling I2V." if len(candidate) > 10 else "Invalid Fal.ai key format."}
        if provider == "elevenlabs":
            resp = requests.get(
                "https://api.elevenlabs.io/v1/user",
                headers={"xi-api-key": candidate},
                timeout=10,
            )
            if resp.status_code == 200:
                return {"ok": True, "provider": provider, "detail": "Connected to ElevenLabs Pro Voices."}
            return {"ok": False, "provider": provider, "detail": f"ElevenLabs rejected key (HTTP {resp.status_code})."}
        if provider == "openai":
            resp = requests.get(
                "https://api.openai.com/v1/models",
                headers={"Authorization": f"Bearer {candidate}"},
                timeout=10,
            )
            if resp.status_code == 200:
                return {"ok": True, "provider": provider, "detail": "Connected to OpenAI API."}
            return {"ok": False, "provider": provider, "detail": f"OpenAI rejected key (HTTP {resp.status_code})."}
    except Exception as exc:
        return {"ok": False, "provider": provider, "detail": f"Network error: {type(exc).__name__}"}

    return {"ok": False, "provider": provider, "detail": "Unknown error"}


@app.get("/api/health")
def api_health():
    env = load_env()
    return {
        "ok": True,
        "service": "fern_studio",
        "mode": "full",
        "canRenderVideo": True,
        "canGenerateAi": bool((env.get("GEMINI_API_KEY") or "").strip() or (env.get("GROQ_API_KEY") or "").strip()),
        "persistence": "disk",
        "driveFolderId": (env.get("RINOSHEK_DRIVE_FOLDER_ID") or "").strip(),
        "dashboardBuilt": os.path.isfile(os.path.join(DASHBOARD_DIST_DIR, "index.html")),
        "authRequired": is_auth_required(),
    }


@app.post("/api/auth/login")
def api_auth_login(req: LoginReq, request: Request, response: FastAPIResponse):
    user = authenticate_user(req.username, req.password)
    if not user:
        raise HTTPException(
            status_code=401,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Invalid username or password.",
                "retryable": False,
            },
        )
    token = issue_session_token(user)
    set_session_cookie(response, token, request)
    return {"ok": True, "user": user}


@app.post("/api/auth/logout")
def api_auth_logout(response: FastAPIResponse):
    clear_session_cookie(response)
    return {"ok": True}


@app.get("/api/auth/me")
def api_auth_me(user: Optional[Dict[str, str]] = Depends(get_optional_user)):
    return {
        "authenticated": bool(user),
        "authRequired": is_auth_required(),
        "user": user,
    }


@app.get("/api/auth/collaborators")
def api_auth_list_collaborators(_user: Dict[str, str] = Depends(require_user)):
    return {"collaborators": list_collaborators()}


@app.post("/api/auth/collaborators")
def api_auth_upsert_collaborator(req: CollaboratorReq, _user: Dict[str, str] = Depends(require_user)):
    try:
        user = upsert_collaborator(req.username, req.password, req.displayName)
        return {"ok": True, "user": user, "collaborators": list_collaborators()}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.get("/api/vault")
def api_get_vault(request: Request, seriesId: str = "", _user: Dict[str, str] = Depends(require_user)):
    v = load_vault()
    u = undo_depth(seriesId)
    r = redo_depth(seriesId)
    rev = int(v.get("vaultRevision") or 1)
    etag = f'W/"rev-{rev}-s{seriesId or "all"}-u{u}-r{r}"'
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=304, headers={"ETag": etag, "Cache-Control": "no-cache"})
    v["undoDepth"] = u
    v["redoDepth"] = r
    v["persistence"] = "disk"
    v["mode"] = "full"
    return JSONResponse(content=v, headers={"ETag": etag, "Cache-Control": "no-cache"})


@app.post("/api/undo")
def api_undo(req: Optional[UndoRedoReq] = Body(default=None), seriesId: str = "", _user: Dict[str, str] = Depends(require_user)):
    sid = (req.seriesId if req else "") or seriesId
    try:
        v = undo_last(sid)
        v["undoDepth"] = undo_depth(sid)
        v["redoDepth"] = redo_depth(sid)
        return {"ok": True, "vault": v, "undoDepth": v["undoDepth"], "redoDepth": v["redoDepth"]}
    except (ValueError, KeyError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/redo")
def api_redo(req: Optional[UndoRedoReq] = Body(default=None), seriesId: str = "", _user: Dict[str, str] = Depends(require_user)):
    sid = (req.seriesId if req else "") or seriesId
    try:
        v = redo_last(sid)
        v["undoDepth"] = undo_depth(sid)
        v["redoDepth"] = redo_depth(sid)
        return {"ok": True, "vault": v, "undoDepth": v["undoDepth"], "redoDepth": v["redoDepth"]}
    except (ValueError, KeyError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.get("/api/vault/export")
def api_export_vault():
    vault = load_vault()
    import json
    content = json.dumps(vault, indent=2, ensure_ascii=False)
    return Response(
        content=content,
        media_type="application/json",
        headers={"Content-Disposition": 'attachment; filename="fern_studio_vault_backup.json"'},
    )


@app.post("/api/vault/import")
def api_import_vault(payload: Dict[str, Any] = Body(...), mode: str = "replace"):
    bundle = payload.get("bundle") if "bundle" in payload else payload
    try:
        return import_vault_bundle(bundle, mode=mode)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.get("/api/storage/status")
def api_storage_status(_user: Dict[str, str] = Depends(require_user)):
    return get_storage_status()


@app.post("/api/storage/sync-drive")
def api_storage_sync_drive(
    payload: Dict[str, Any] = Body(default={"direction": "auto"}),
    _user: Dict[str, str] = Depends(require_user),
):
    direction = str((payload or {}).get("direction") or "auto")
    try:
        return sync_drive_vault(direction=direction)
    except (ValueError, FileNotFoundError) as exc:
        raise HTTPException(status_code=400, detail={"code": "DRIVE_SYNC_ERROR", "message": str(exc), "retryable": False})


@app.get("/api/backups")
def api_list_backups():
    return {"backups": list_backups()}


@app.post("/api/backups/create")
def api_create_backup(reason: str = "manual_snapshot"):
    vault = load_vault()
    fname = create_backup(vault, reason=reason)
    return {"filename": fname, "backups": list_backups()}


@app.post("/api/backups/restore")
def api_restore_backup(req: RestoreBackupReq):
    try:
        vault = restore_backup(req.filename)
        return {"ok": True, "vault": vault, "backups": list_backups()}
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/accounts")
def api_add_account(req: CreateAccountReq):
    return add_account(
        handle=req.handle,
        platform=req.platform,
        display_name=req.displayName,
        niche=req.niche,
        default_voice=req.defaultVoice,
        initial_series_title=req.initialSeriesTitle,
        initial_series_premise=req.initialSeriesPremise,
        story_format=req.storyFormat,
        visual_style=req.visualStyle,
        custom_format_note=req.customFormatNote,
    )


@app.post("/api/accounts/{account_id}/series")
def api_add_series(account_id: str, req: CreateSeriesReq):
    try:
        return add_series(
            account_id=account_id,
            title=req.title,
            premise=req.premise,
            genre_tone=req.genreTone,
            default_set=req.defaultSet,
            default_mood=req.defaultMood,
            target_duration_sec=req.targetDurationSec,
            planned_parts=req.plannedParts,
            story_format=req.storyFormat,
            visual_style=req.visualStyle,
            custom_format_note=req.customFormatNote,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.delete("/api/accounts/{account_id}/series/{series_id}")
def api_delete_series(account_id: str, series_id: str) -> Dict[str, Any]:
    try:
        return delete_series(account_id, series_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.patch("/api/accounts/{account_id}/series/{series_id}/memory")
def api_update_memory(account_id: str, series_id: str, req: UpdateMemoryReq):
    try:
        return update_series_memory(account_id, series_id, req.model_dump())
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.put("/api/accounts/{account_id}/series/{series_id}/cast")
def api_upsert_character(account_id: str, series_id: str, char_data: Dict[str, Any] = Body(...)):
    try:
        return upsert_character(account_id, series_id, char_data)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.delete("/api/accounts/{account_id}/series/{series_id}/cast/{cast_id}")
def api_delete_character(account_id: str, series_id: str, cast_id: str):
    try:
        return delete_character(account_id, series_id, cast_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/ai/suggest-premise")
def api_suggest_premise(
    req: SuggestPremiseReq = Body(default=SuggestPremiseReq()),
    _user: Dict[str, str] = Depends(require_user),
):
    return suggest_premises(
        project_name=req.projectName,
        story_format=req.storyFormat,
        visual_style=req.visualStyle,
        previous_suggestions=req.previousSuggestions,
    )


@app.post("/api/accounts/{account_id}/series/{series_id}/pitch-directions")
def api_pitch_directions(
    account_id: str,
    series_id: str,
    req: PitchReq = Body(default=PitchReq()),
    _user: Dict[str, str] = Depends(require_user),
):
    try:
        return pitch_story_directions(account_id, series_id, viewer_comment=req.viewerComment)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": str(exc), "retryable": False})


@app.post("/api/accounts/{account_id}/series/{series_id}/beat-ai")
def api_beat_ai(
    account_id: str,
    series_id: str,
    req: BeatAiReq,
    _user: Dict[str, str] = Depends(require_user),
):
    try:
        return beat_ai_action(
            account_id=account_id,
            series_id=series_id,
            action=req.action,
            beat_index=req.beatIndex,
            narration=req.narration,
            tone_mode=req.toneMode,
            prompt_note=req.promptNote,
            context_beats=req.beats,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": str(exc), "retryable": False})


@app.post("/api/accounts/{account_id}/series/{series_id}/writer")
def api_writer(account_id: str, series_id: str, req: WriterReq):
    try:
        return generate_hooks_and_draft(
            account_id=account_id,
            series_id=series_id,
            topic_hint=req.topicHint,
            viewer_comment=req.viewerComment,
            target_duration_sec=req.targetDurationSec,
            prefer_provider=req.preferProvider,
            ending_mode=req.endingMode,
            target_episode_number=req.targetEpisodeNumber,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.put("/api/accounts/{account_id}/series/{series_id}/draft")
def api_save_draft(
    account_id: str,
    series_id: str,
    req: BeatsSaveReq,
    user: Dict[str, str] = Depends(require_user),
):
    try:
        return apply_beats_to_draft(
            account_id,
            series_id,
            req.title,
            req.logline,
            req.beats,
            hook_variants=req.hookVariants,
            recap_line=req.recapLine,
            cover_headline=req.coverHeadline,
            hook_headline=req.hookHeadline,
            publish_kit=req.publishKit,
            ending_mode=req.endingMode,
            expected_version=req.expectedVersion,
            edited_by=user.get("username", ""),
        )
    except DraftConflictError as exc:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "CONFLICT",
                "message": str(exc),
                "retryable": False,
                "currentVersion": exc.current_version,
                "expectedVersion": exc.expected_version,
                "serverDraft": exc.current_draft,
            },
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": str(exc), "retryable": False})


@app.post("/api/cast/mugshot")
def api_save_cast_mugshot(req: CastMugshotReq):
    safe_id = re.sub(r"[^a-zA-Z0-9_-]", "_", req.castId or "char")[:48]
    raw = req.dataUrl or ""
    if "," in raw:
        raw = raw.split(",", 1)[1]
    try:
        img_bytes = base64.b64decode(raw)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 image data")
    mug_dir = os.path.join(FERN_ASSETS_DIR, "mugshots")
    os.makedirs(mug_dir, exist_ok=True)
    out_path = os.path.join(mug_dir, f"{safe_id}.png")
    with open(out_path, "wb") as f:
        f.write(img_bytes)
    return {"ok": True, "mugshotUrl": f"/fern_assets/mugshots/{safe_id}.png"}


def _format_cast_anchor(clean: Dict[str, Any]) -> str:
    custom_p = (clean.get("customPrompt") or clean.get("customPromptNotes") or "").strip()
    vp = (clean.get("visualPrompt") or "").strip()
    bits = [
        vp,
        clean.get("physicalTraits") or "",
        f"wearing {clean['signatureAttire']}" if clean.get("signatureAttire") else "",
        f"iconic markers: {', '.join(clean.get('iconicMarkers') or [])}" if clean.get("iconicMarkers") else "",
        custom_p if custom_p and custom_p != vp else "",
    ]
    return "; ".join(x for x in bits if x) or clean.get("baseAppearance") or clean.get("name") or "character"


def _load_asset_as_inline_part(url_or_data: str) -> Optional[Dict[str, Any]]:
    raw = (url_or_data or "").strip()
    if not raw:
        return None
    if raw.startswith("data:image/") and "," in raw:
        hdr, b64d = raw.split(",", 1)
        mime_t = hdr.split(";")[0].split(":", 1)[1]
        return {"inlineData": {"mimeType": mime_t, "data": b64d}}
    clean_path = raw.split("?", 1)[0]
    if clean_path.startswith("/fern_assets/"):
        disk_p = os.path.join(FERN_ASSETS_DIR, clean_path[len("/fern_assets/"):].replace("/", os.sep))
        if os.path.isfile(disk_p):
            with open(disk_p, "rb") as rf:
                mime_t = "image/jpeg" if disk_p.lower().endswith(".jpg") else "image/png"
                return {"inlineData": {"mimeType": mime_t, "data": base64.b64encode(rf.read()).decode("ascii")}}
    if clean_path.startswith(("http://", "https://")):
        try:
            r = requests.get(clean_path, timeout=12)
            if r.status_code == 200 and r.content:
                ct = r.headers.get("Content-Type", "image/png").split(";")[0]
                return {"inlineData": {"mimeType": ct, "data": base64.b64encode(r.content).decode("ascii")}}
        except Exception:
            pass
    return None


def _multi_image_gen(
    prompt_text: str,
    ref_urls_or_data: Optional[List[str]] = None,
    width: int = 576,
    height: int = 1024,
    aspect_ratio: str = "9:16",
    seed: int = 1,
    skip_gemini: bool = False,
) -> tuple[bytes, str, str]:
    env = load_env()
    ref_parts: List[Dict[str, Any]] = []
    for ref in (ref_urls_or_data or [])[:3]:
        if str(ref).lower().endswith(".svg"):
            continue
        p = _load_asset_as_inline_part(ref)
        if p:
            ref_parts.append(p)
    try:
        raw, mime, used_model = generate_real_image(
            prompt=prompt_text,
            env=env,
            ref_parts=ref_parts,
            width=width,
            height=height,
            seed=seed,
            aspect_ratio=aspect_ratio,
            skip_gemini=skip_gemini,
        )
        ext = "webp" if "webp" in mime else ("jpg" if "jpeg" in mime else "png")
        return raw, ext, used_model
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail={"code": "IMAGE_GENERATION_FAILED", "message": str(exc), "retryable": True},
        )


def _save_cast_png(series_id: str, cast_id: str, img_bytes: bytes, ext: str = "png") -> str:
    safe_s = re.sub(r"[^a-zA-Z0-9_-]", "_", series_id)[:24]
    safe_c = re.sub(r"[^a-zA-Z0-9_-]", "_", cast_id)[:32]
    cast_dir = os.path.join(FERN_ASSETS_DIR, "cast")
    os.makedirs(cast_dir, exist_ok=True)
    fname = f"{safe_s}_{safe_c}_{int(time.time())}.{ext}"
    with open(os.path.join(cast_dir, fname), "wb") as f:
        f.write(img_bytes)
    return f"/fern_assets/cast/{fname}"


@app.post("/api/cast/customize")
def api_customize_cast(req: CastCustomizeReq, _user: Optional[str] = Depends(require_user)):
    vault = load_vault()
    try:
        _, ser = find_account_series(vault, req.accountId, req.seriesId)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    cast_map = ser.setdefault("cast", {})
    prev = copy.deepcopy(cast_map.get(req.castId) or {"id": req.castId})
    merged = {**prev, **(req.patch or {}), "id": req.castId or prev.get("id")}
    clean = sanitize_character(merged)

    if req.artDirection is not None:
        ser.setdefault("worldStyleBible", {})["artDirection"] = str(req.artDirection)[:320]

    used_model = ""
    if req.action in ("regenerate", "refine"):
        bible = ser.get("worldStyleBible") or {}
        art_dir = bible.get("artDirection") or ser.get("genreTone") or "Stylized 2D graphic novel illustration"
        neg = ", ".join(bible.get("negativeRules") or [])
        anchor_str = _format_cast_anchor(clean)
        tweak = (req.tweakInstruction or "").strip()
        prompt_text = (
            f"Edit and refine this character reference portrait keeping exact identity and story iconography. "
            f"Style: {art_dir}. Refinement: {tweak or 'Enhance lighting and framing'}. Details: {clean['name']}: {anchor_str}. Zero text.{f' Avoid: {neg}.' if neg else ''}"
            if req.action == "refine"
            else f"Vertical stylized character reference sheet portrait, centered hero framing, story-authentic atmosphere behind, ZERO text or typography. "
            f"Art Direction: {art_dir}. {clean['name']}: {anchor_str}.{f' Extra direction: {tweak}.' if tweak else ''}{f' Avoid: {neg}.' if neg else ''}"
        )
        refs = [req.referenceDataUrl or clean.get("referenceImageUrl") or ""] if req.action == "refine" else []
        seed_val = int(clean.get("regenCount") or 0) + int(time.time() % 1000) + 1
        clean["regenCount"] = seed_val
        img_bytes, ext, used_model = _multi_image_gen(prompt_text, refs, width=768, height=1024, aspect_ratio="3:4", seed=seed_val)
        clean["referenceImageUrl"] = _save_cast_png(req.seriesId, clean["id"], img_bytes, ext)

    cast_map[clean["id"]] = clean
    draft = ser.get("activeDraft") or {}
    if isinstance(draft.get("manifest"), dict):
        draft["manifest"].setdefault("cast", {})[clean["id"]] = clean
        if ser.get("worldStyleBible"):
            draft["manifest"]["worldStyleBible"] = ser["worldStyleBible"]
    save_vault(vault, backup_reason=f"customize_{clean['id']}", series_id=req.seriesId)
    notify_vault_changed()
    return {"ok": True, "vault": vault, "character": clean, "provider": used_model or None}


@app.post("/api/accounts/{account_id}/series/{series_id}/cast/{cast_id}/generate")
def api_generate_cast_portrait(account_id: str, series_id: str, cast_id: str, req: CastGenerateReq = Body(default=CastGenerateReq()), _user: Optional[str] = Depends(require_user)):
    vault = load_vault()
    try:
        _, ser = find_account_series(vault, account_id, series_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    cast_map = ser.setdefault("cast", {})
    if cast_id not in cast_map:
        raise HTTPException(status_code=404, detail=f"Cast member not found: {cast_id}")
    merged = {**cast_map[cast_id], **(req.patch or {}), "id": cast_id}
    if req.customPrompt is not None:
        merged["customPrompt"] = req.customPrompt
    clean = sanitize_character(merged)
    bible = ser.get("worldStyleBible") or {}
    art_dir = bible.get("artDirection") or ser.get("genreTone") or "Cinematic stylized 2D vertical illustration"
    neg = ", ".join(bible.get("negativeRules") or [])
    prompt_text = (
        f"Vertical 9:16 stylized character portrait sheet, clean centered framing, story-authentic atmosphere behind, ZERO embedded text or typography. "
        f"Art Direction: {art_dir}. Character {clean['name']} ({clean.get('role', 'Lead')}): {_format_cast_anchor(clean)}.{f' Avoid: {neg}.' if neg else ''}"
    )
    seed_val = int(clean.get("regenCount") or 0) + int(time.time() % 1000) + 1
    clean["regenCount"] = seed_val
    img_bytes, ext, used_model = _multi_image_gen(prompt_text, [], width=768, height=1024, aspect_ratio="3:4", seed=seed_val)
    clean["referenceImageUrl"] = _save_cast_png(series_id, cast_id, img_bytes, ext)
    clean["approvalStatus"] = "pending"
    clean["lockedReference"] = False
    cast_map[cast_id] = clean
    draft = ser.get("activeDraft") or {}
    if isinstance(draft.get("manifest"), dict):
        draft["manifest"].setdefault("cast", {})[cast_id] = clean
    save_vault(vault, backup_reason=f"cast_gen_{cast_id}", series_id=series_id)
    notify_vault_changed()
    return {"ok": True, "vault": vault, "character": clean, "provider": used_model}


@app.post("/api/accounts/{account_id}/series/{series_id}/cast/{cast_id}/refine")
def api_refine_cast_portrait(account_id: str, series_id: str, cast_id: str, req: CastRefineReq, _user: Optional[str] = Depends(require_user)):
    vault = load_vault()
    try:
        _, ser = find_account_series(vault, account_id, series_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    cast_map = ser.setdefault("cast", {})
    if cast_id not in cast_map:
        raise HTTPException(status_code=404, detail=f"Cast member not found: {cast_id}")
    merged = {**cast_map[cast_id], **(req.patch or {}), "id": cast_id}
    if req.customPrompt is not None or req.instruction:
        merged["customPrompt"] = (req.customPrompt or req.instruction or merged.get("customPrompt") or "")[:280]
    clean = sanitize_character(merged)
    bible = ser.get("worldStyleBible") or {}
    art_dir = bible.get("artDirection") or ser.get("genreTone") or "Cinematic stylized 2D vertical illustration"
    neg = ", ".join(bible.get("negativeRules") or [])
    prompt_text = (
        f"Edit and refine this character reference portrait while preserving identity. Style: {art_dir}. "
        f"Refinement instruction: {req.instruction or clean.get('customPrompt') or 'Enhance fidelity and lighting'}. "
        f"Character details: {clean['name']}: {_format_cast_anchor(clean)}. ZERO embedded text.{f' Avoid: {neg}.' if neg else ''}"
    )
    existing_ref = clean.get("referenceImageUrl") or ""
    seed_val = int(clean.get("regenCount") or 0) + int(time.time() % 1000) + 1
    clean["regenCount"] = seed_val
    img_bytes, ext, used_model = _multi_image_gen(
        prompt_text,
        [existing_ref] if existing_ref else [],
        width=768,
        height=1024,
        aspect_ratio="3:4",
        seed=seed_val,
    )
    clean["referenceImageUrl"] = _save_cast_png(series_id, cast_id, img_bytes, ext)
    clean["approvalStatus"] = "pending"
    clean["lockedReference"] = False
    cast_map[cast_id] = clean
    draft = ser.get("activeDraft") or {}
    if isinstance(draft.get("manifest"), dict):
        draft["manifest"].setdefault("cast", {})[cast_id] = clean
    save_vault(vault, backup_reason=f"cast_refine_{cast_id}", series_id=series_id)
    notify_vault_changed()
    return {"ok": True, "vault": vault, "character": clean, "provider": used_model}


@app.patch("/api/accounts/{account_id}/series/{series_id}/cast/{cast_id}/approve")
def api_approve_cast(account_id: str, series_id: str, cast_id: str, req: CastApproveReq, _user: Optional[str] = Depends(require_user)):
    vault = load_vault()
    try:
        _, ser = find_account_series(vault, account_id, series_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    cast_map = ser.setdefault("cast", {})
    if cast_id not in cast_map:
        raise HTTPException(status_code=404, detail=f"Cast member not found: {cast_id}")
    cast_map[cast_id]["approvalStatus"] = "approved" if req.approved else "pending"
    cast_map[cast_id]["lockedReference"] = bool(req.approved)
    draft = ser.get("activeDraft") or {}
    if isinstance(draft.get("manifest"), dict):
        draft["manifest"].setdefault("cast", {})[cast_id] = cast_map[cast_id]
    save_vault(vault, backup_reason=f"cast_approve_{cast_id}", series_id=series_id)
    notify_vault_changed()
    return {"ok": True, "vault": vault, "character": cast_map[cast_id]}


@app.post("/api/accounts/{account_id}/series/{series_id}/generate-scenes")
def api_generate_story_scenes(account_id: str, series_id: str, req: GenerateScenesReq = Body(default=GenerateScenesReq()), _user: Optional[str] = Depends(require_user)):
    vault = load_vault()
    try:
        _, ser = find_account_series(vault, account_id, series_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    draft = ser.get("activeDraft") or {}
    beats = draft.get("beats") or []
    cast_map = ser.get("cast") or {}
    bible = ser.get("worldStyleBible") or draft.get("worldStyleBible") or {}

    target_beats = [
        b for b in beats
        if (b.get("visualMode") or "ai_scene") in ("ai_scene", "generated_scene")
        and (not req.shotGroupId or b.get("shotGroupId") == req.shotGroupId)
    ]
    missing_cast = sorted({
        cid
        for b in target_beats
        for cid in (b.get("presentCastIds") or ([b.get("speakerCastId")] if b.get("speakerCastId") else []))
        if cid in cast_map and cast_map[cid].get("approvalStatus") != "approved"
    })
    if missing_cast and not req.force:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "CAST_NOT_APPROVED",
                "message": "Approve all present cast portraits before generating story scenes.",
                "missingCastIds": missing_cast,
            },
        )

    groups: Dict[str, Dict[str, Any]] = {}
    for bi, b in enumerate(target_beats):
        sg = b.get("shotGroupId") or f"sg_{bi + 1}"
        if sg in groups:
            continue
        cids = [cid for cid in (b.get("presentCastIds") or ([b.get("speakerCastId")] if b.get("speakerCastId") else [])) if cid in cast_map]
        if not cids:
            cids = [cid for cid in cast_map.keys() if cid != "subject_01"][:2]
        present_cast = [cast_map[cid] for cid in cids if cid in cast_map]
        cast_desc = "; ".join(f"{cast_map[cid]['name']}: {_format_cast_anchor(cast_map[cid])}" for cid in cids)
        refs = [cast_map[cid].get("referenceImageUrl") for cid in cids if cast_map[cid].get("referenceImageUrl")]
        art_dir = bible.get("artDirection") or ser.get("genreTone") or "Cinematic stylized 2D vertical graphic art"
        env = b.get("worldBackdrop") or bible.get("environmentArchetype") or ""
        palette = f" Palette: {bible['colorPalette']}." if bible.get("colorPalette") else ""
        neg = f" NEVER INCLUDE: {', '.join(bible['negativeRules'])}." if bible.get("negativeRules") else ""
        directive = b.get("sceneDirective") or b.get("scenePrompt") or b.get("narration") or ""
        scale_cue = f" Camera Framing: {str(b.get('shotScale')).replace('_', ' ')}." if b.get("shotScale") else ""
        prompt = (
            f"Vertical 9:16 stylized story keyframe, ZERO embedded text or captions, leave dark uncluttered space in bottom 22% for captions.{scale_cue} "
            f"Art Direction: {art_dir}.{palette} Environment: {env}. Scene Directive: {directive}. "
            f"Characters matching attached reference portraits: {cast_desc or 'cinematic scene framing'}.{neg}"
        )
        groups[sg] = {
            "prompt": prompt,
            "refs": refs,
            "directive": directive,
            "backdrop": env,
            "moodGrade": b.get("moodGrade") or "mythic_gold",
            "framing": b.get("framing") or "medium",
            "present_cast": present_cast,
            "shot_index": bi,
        }

    scenes_dir = os.path.join(FERN_ASSETS_DIR, "scenes")
    os.makedirs(scenes_dir, exist_ok=True)
    url_by_group: Dict[str, str] = {}
    used_model = ""
    ep_num = int(draft.get("episodeNumber") or 1)
    safe_s = re.sub(r"[^a-zA-Z0-9_-]", "_", series_id)[:24]

    skip_gemini_batch = False
    for idx_sg, (sg, info) in enumerate(groups.items()):
        safe_sg = re.sub(r"[^a-zA-Z0-9_-]", "_", sg)[:24]
        img_bytes, ext, mdl = _multi_image_gen(
            info["prompt"],
            info["refs"],
            width=576,
            height=1024,
            aspect_ratio="9:16",
            seed=int(time.time() % 100000) + idx_sg * 37,
            skip_gemini=skip_gemini_batch,
        )
        used_model = mdl or used_model
        if "Gemini" not in used_model and "Imagen" not in used_model:
            skip_gemini_batch = True
        fname = f"{safe_s}_ep{ep_num}_{safe_sg}_{int(time.time())}.{ext}"
        with open(os.path.join(scenes_dir, fname), "wb") as wf:
            wf.write(img_bytes)
        url_by_group[sg] = f"/fern_assets/scenes/{fname}"

    for bi, b in enumerate(beats):
        sg = b.get("shotGroupId") or f"sg_{bi + 1}"
        if sg in url_by_group:
            b["sceneAssetUrl"] = url_by_group[sg]
    if isinstance(draft.get("manifest"), dict):
        for si, s in enumerate(draft["manifest"].get("shots") or []):
            sg = s.get("shotGroupId") or f"sg_{si + 1}"
            if sg in url_by_group:
                s["sceneAssetUrl"] = url_by_group[sg]

    save_vault(vault, backup_reason=f"gen_scenes_ep{ep_num}", series_id=series_id)
    notify_vault_changed()
    return {"ok": True, "vault": vault, "generatedCount": len(url_by_group), "shotGroups": len(groups), "provider": used_model}


@app.post("/api/accounts/{account_id}/series/{series_id}/beats/{beat_id}/animate")
def api_animate_beat_shot(
    account_id: str,
    series_id: str,
    beat_id: str,
    body: Dict[str, Any] = Body(default={}),
    _user: Optional[str] = Depends(require_user),
):
    vault = load_vault()
    try:
        _, ser = find_account_series(vault, account_id, series_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    draft = ser.get("activeDraft") or {}
    beat = next((b for b in (draft.get("beats") or []) if b.get("id") == beat_id), None)
    if not beat:
        raise HTTPException(status_code=404, detail=f"Beat not found: {beat_id}")
    env = load_env()
    fal_key = (env.get("FAL_KEY") or "").strip()
    if not fal_key:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "I2V_KEY_MISSING",
                "message": "Image-to-Video animation requires FAL_KEY in Settings -> API Keys. Animated camera motion works free without it.",
                "retryable": False,
            },
        )
    img_url = str(body.get("imageUrl") or beat.get("sceneAssetUrl") or "")
    if not img_url:
        raise HTTPException(status_code=400, detail="Generate a scene image first before animating.")
    img_payload = img_url
    if img_url.startswith("/fern_assets/"):
        part = _load_asset_as_inline_part(img_url)
        if part and part.get("inlineData"):
            img_payload = f"data:{part['inlineData']['mimeType']};base64,{part['inlineData']['data']}"
    resp = requests.post(
        "https://fal.run/fal-ai/kling-video/v1.6/standard/image-to-video",
        headers={"Authorization": f"Key {fal_key}", "Content-Type": "application/json"},
        json={
            "prompt": str(body.get("motionPrompt") or beat.get("sceneDirective") or beat.get("narration") or "Cinematic camera motion"),
            "image_url": img_payload,
            "duration": "5",
            "aspect_ratio": "9:16",
        },
        timeout=90,
    )
    if resp.status_code != 200:
        raise HTTPException(status_code=502, detail=f"Fal I2V HTTP {resp.status_code}: {resp.text[:160]}")
    vid_url = ((resp.json().get("video") or {}).get("url") or "").strip()
    if not vid_url:
        raise HTTPException(status_code=502, detail="Fal I2V returned no video URL.")
    beat["clipVideoUrl"] = vid_url
    beat["visualMode"] = "video_clip"
    draft["manifest"] = compile_manifest_from_beats(account_id, ser, draft.get("episodeId", "ep1"), int(draft.get("episodeNumber") or 1), draft.get("title", ser["title"]), draft.get("beats") or [])
    save_vault(vault, backup_reason=f"anim_{beat_id}", series_id=series_id)
    notify_vault_changed()
    return {"ok": True, "vault": vault, "videoUrl": vid_url, "provider": "Fal Kling v1.6 I2V"}


@app.post("/api/accounts/{account_id}/series/{series_id}/episodes/{episode_id}/mark-posted")
def api_mark_posted(account_id: str, series_id: str, episode_id: str, req: MarkPostedReq):
    try:
        return mark_episode_posted(account_id, series_id, episode_id, req.platformUrl)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/api/accounts/{account_id}/series/{series_id}/episodes/{episode_id}/load-draft")
def api_load_episode_draft(account_id: str, series_id: str, episode_id: str):
    try:
        return load_episode_into_draft(account_id, series_id, episode_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/api/accounts/{account_id}/series/{series_id}/next-episode")
def api_next_episode(account_id: str, series_id: str, req: NextEpReq = Body(default=NextEpReq())):
    try:
        return start_next_episode_draft(
            account_id,
            series_id,
            archive_current=req.archiveCurrent,
            ending_mode=req.endingMode,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/api/audio/preview-beat")
def api_preview_beat(req: PreviewBeatReq):
    try:
        return synthesize_beat_preview(
            text=req.text,
            voice_key=req.voice,
            voice_engine=req.voiceEngine,
            pronunciation_map=req.pronunciationMap,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/accounts/{account_id}/series/{series_id}/audio")
def api_build_audio(account_id: str, series_id: str, req: AudioReq):
    try:
        return build_episode_audio(account_id, series_id, voice_engine=req.voiceEngine)
    except (KeyError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/accounts/{account_id}/series/{series_id}/commit")
def api_commit_episode(account_id: str, series_id: str, req: CommitReq):
    try:
        return commit_episode_record(
            account_id=account_id,
            series_id=series_id,
            title=req.title,
            summary=req.summary,
            new_lore_facts=req.newLoreFacts,
            resolved_threads=req.resolvedThreads,
            new_threads=req.newThreads,
            status="archived",
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/api/accounts/{account_id}/series/{series_id}/recover/upload")
def api_recover_upload(account_id: str, series_id: str, file: UploadFile = File(...)):
    ensure_dirs()
    up_path = os.path.join(WORK_DIR, f"upload_{uuid.uuid4().hex[:8]}_{os.path.basename(file.filename or 'episode.mp4')}")
    with open(up_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    try:
        return recover_from_video_file(account_id, series_id, up_path, auto_merge=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/accounts/{account_id}/series/{series_id}/recover/local")
def api_recover_local(account_id: str, series_id: str, req: LocalRecoverReq):
    try:
        if req.videoPath.strip():
            return recover_from_video_file(account_id, series_id, req.videoPath.strip(), auto_merge=req.autoMerge)
        if req.scriptText.strip():
            return recover_from_script_text(account_id, series_id, req.scriptText.strip(), auto_merge=req.autoMerge)
        raise HTTPException(status_code=400, detail="Provide either videoPath or scriptText")
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/api/accounts/{account_id}/series/{series_id}/render")
def api_start_render(account_id: str, series_id: str, req: RenderReq):
    try:
        return start_render_job(account_id, series_id, mode=req.mode)
    except (KeyError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.get("/api/render/status/{job_id}")
def api_render_status(job_id: str):
    try:
        return get_render_job(job_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.get("/api/render/jobs")
def api_list_jobs():
    return {"jobs": list_recent_jobs()}


@app.post("/api/accounts/{account_id}/series/{series_id}/tasks/writer")
def api_task_writer(account_id: str, series_id: str, req: WriterReq):
    return start_tracked_job(
        kind="writer",
        account_id=account_id,
        series_id=series_id,
        title="2-Pass Showrunner Script",
        worker_fn=lambda _jid, emit, cancelled: generate_hooks_and_draft(
            account_id=account_id,
            series_id=series_id,
            topic_hint=req.topicHint,
            viewer_comment=req.viewerComment,
            target_duration_sec=req.targetDurationSec,
            prefer_provider=req.preferProvider,
            ending_mode=req.endingMode,
            target_episode_number=req.targetEpisodeNumber,
            on_progress=emit,
            should_cancel=cancelled,
        ),
    )


@app.post("/api/accounts/{account_id}/series/{series_id}/tasks/audio")
def api_task_audio(account_id: str, series_id: str, req: AudioReq):
    return start_tracked_job(
        kind="audio",
        account_id=account_id,
        series_id=series_id,
        title=f"Audio Mix ({req.voiceEngine})",
        worker_fn=lambda _jid, emit, cancelled: build_episode_audio(
            account_id=account_id,
            series_id=series_id,
            voice_engine=req.voiceEngine,
            on_progress=emit,
            should_cancel=cancelled,
        ),
    )


@app.post("/api/accounts/{account_id}/series/{series_id}/tasks/recover/local")
def api_task_recover_local(account_id: str, series_id: str, req: LocalRecoverReq):
    if req.videoPath.strip():
        return start_tracked_job(
            kind="recover",
            account_id=account_id,
            series_id=series_id,
            title=f"Video Recovery: {os.path.basename(req.videoPath.strip())}",
            worker_fn=lambda _jid, emit, cancelled: recover_from_video_file(
                account_id=account_id,
                series_id=series_id,
                video_path=req.videoPath.strip(),
                auto_merge=req.autoMerge,
                on_progress=emit,
                should_cancel=cancelled,
            ),
        )
    if req.scriptText.strip():
        return start_tracked_job(
            kind="recover",
            account_id=account_id,
            series_id=series_id,
            title="Script-to-Memory Extraction",
            worker_fn=lambda _jid, emit, cancelled: recover_from_script_text(
                account_id=account_id,
                series_id=series_id,
                script_text=req.scriptText.strip(),
                auto_merge=req.autoMerge,
                on_progress=emit,
                should_cancel=cancelled,
            ),
        )
    raise HTTPException(status_code=400, detail="Provide either videoPath or scriptText")


@app.post("/api/accounts/{account_id}/series/{series_id}/tasks/recover/upload")
def api_task_recover_upload(account_id: str, series_id: str, file: UploadFile = File(...)):
    ensure_dirs()
    up_path = os.path.join(WORK_DIR, f"upload_{uuid.uuid4().hex[:8]}_{os.path.basename(file.filename or 'episode.mp4')}")
    with open(up_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return start_tracked_job(
        kind="recover",
        account_id=account_id,
        series_id=series_id,
        title=f"Video Recovery: {os.path.basename(file.filename or 'episode.mp4')}",
        worker_fn=lambda _jid, emit, cancelled: recover_from_video_file(
            account_id=account_id,
            series_id=series_id,
            video_path=up_path,
            auto_merge=True,
            on_progress=emit,
            should_cancel=cancelled,
        ),
    )


def _format_render_as_unified(rj: Dict[str, Any]) -> Dict[str, Any]:
    st = rj.get("status", "queued")
    pct = int(rj.get("progressPct") or (100 if st == "done" else (12 if st == "queued" else 45)))
    return {
        "jobId": rj["jobId"],
        "kind": "render",
        "accountId": rj["accountId"],
        "seriesId": rj["seriesId"],
        "episodeId": rj.get("episodeId", ""),
        "title": f"{rj.get('mode', 'render').upper()} · {rj.get('title', '')}",
        "status": st,
        "stage": f"Remotion {rj.get('mode', '')}",
        "progressPct": pct,
        "progressText": rj.get("progressText", ""),
        "modelsUsed": {"renderer": "Remotion 3D + Three.js ANGLE"},
        "createdAt": rj.get("createdAt"),
        "finishedAt": rj.get("finishedAt"),
        "result": rj if st == "done" else None,
        "error": rj.get("error", ""),
    }


@app.get("/api/jobs")
def api_unified_jobs():
    all_items = list_jobs() + [_format_render_as_unified(r) for r in list_recent_jobs()]
    all_items.sort(key=lambda x: x.get("createdAt") or "", reverse=True)
    return {"jobs": all_items[:20]}


@app.get("/api/events")
async def api_sse_events(request: Request):
    """Server-Sent Events stream pushing compact job status updates & monotonic vaultRevision."""
    async def event_stream():
        last_seq = -1
        while True:
            if await request.is_disconnected():
                break
            seq, v_rev = get_event_state()
            if seq != last_seq:
                last_seq = seq
                all_items = list_jobs() + [_format_render_as_unified(r) for r in list_recent_jobs()]
                all_items.sort(key=lambda x: x.get("createdAt") or "", reverse=True)
                payload = json.dumps({"seq": seq, "vaultRevision": v_rev, "jobs": all_items[:16]}, ensure_ascii=False)
                yield f"data: {payload}\n\n"
            else:
                yield ": keepalive\n\n"
            next_seq, _ = await asyncio.to_thread(wait_for_event_change, last_seq, 8.0)
            if next_seq == last_seq:
                await asyncio.sleep(0.25)

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
    )


@app.get("/api/jobs/{job_id}")
def api_unified_job_status(job_id: str):
    if job_id.startswith("rnd_"):
        try:
            return _format_render_as_unified(get_render_job(job_id))
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc))
    try:
        return get_job(job_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/api/jobs/{job_id}/cancel")
def api_cancel_job(job_id: str):
    if job_id.startswith("rnd_"):
        try:
            return _format_render_as_unified(cancel_render_job(job_id))
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc))
    try:
        return request_cancel_job(job_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


FONTS_DIR = os.path.join(PUBLIC_DIR, "fonts")
PREV_CLIMAX_DIR = os.path.join(PUBLIC_DIR, "prev_climax")
os.makedirs(FONTS_DIR, exist_ok=True)
os.makedirs(PREV_CLIMAX_DIR, exist_ok=True)
os.makedirs(os.path.join(FERN_ASSETS_DIR, "mugshots"), exist_ok=True)

# Static asset mounts matching studio/src/fern/assets.ts resolveFernAsset() URLs
app.mount("/fern_assets", StaticFiles(directory=FERN_ASSETS_DIR), name="fern_assets")
app.mount("/fonts", StaticFiles(directory=FONTS_DIR), name="fonts")
app.mount("/prev_climax", StaticFiles(directory=PREV_CLIMAX_DIR), name="prev_climax")
app.mount("/audio", StaticFiles(directory=AUDIO_DIR), name="audio")
app.mount("/exports", StaticFiles(directory=EXPORTS_DIR), name="exports")


@app.get("/{full_path:path}")
def serve_dashboard(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API route not found")
    index_html = os.path.join(DASHBOARD_DIST_DIR, "index.html")
    if not os.path.isfile(index_html):
        return JSONResponse(
            status_code=200,
            content={
                "message": "Fern Showrunner API is live. Build dashboard UI via `npm run build` in studio/."
            },
        )
    if full_path and ".." not in full_path:
        candidate = os.path.join(DASHBOARD_DIST_DIR, full_path)
        if os.path.isfile(candidate):
            return FileResponse(candidate)
    return FileResponse(index_html, headers={"Cache-Control": "no-store, must-revalidate"})


if __name__ == "__main__":
    uvicorn.run("fern_studio.server:app", host="127.0.0.1", port=8765, reload=False)

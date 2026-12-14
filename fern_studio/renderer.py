"""Cost-Gated Remotion Render Queue (Beat Stills / 6s Hook Proof / Full 1080p MP4) + QA Auditor."""
from __future__ import annotations

import copy
import hashlib
import json
import os
import shutil
import subprocess
import sys
import threading
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from PIL import Image, ImageDraw

from . import AUDIO_DIR, DIRECTOR_DIR, EXPORTS_DIR, STUDIO_DIR, WORK_DIR, ensure_dirs
from .audio import synthesize_beat_preview
from .jobs import notify_render_event
from .storage import mirror_file_to_drive
from .vault import commit_episode_record, compute_render_sig, find_account_series, load_vault

try:
    from . import qa_auditor  # type: ignore
except ImportError:
    if DIRECTOR_DIR not in sys.path:
        sys.path.insert(0, DIRECTOR_DIR)
    import qa_auditor  # type: ignore

_JOBS_LOCK = threading.Lock()
_BUNDLE_LOCK = threading.Lock()
_JOBS: Dict[str, Dict[str, Any]] = {}
_ACTIVE_PROCS: Dict[str, subprocess.Popen[str]] = {}
_CANCEL_FLAGS: set[str] = set()


def _kill_proc_tree(proc: Optional[subprocess.Popen[str]]) -> None:
    if not proc or proc.poll() is not None:
        return
    try:
        if os.name == "nt":
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], capture_output=True)
        else:
            proc.terminate()
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass


def cancel_render_job(job_id: str) -> Dict[str, Any]:
    with _JOBS_LOCK:
        if job_id not in _JOBS:
            raise KeyError(f"Render job not found: {job_id}")
        _CANCEL_FLAGS.add(job_id)
        proc = _ACTIVE_PROCS.get(job_id)
        j = _JOBS[job_id]
        if j["status"] in ("queued", "running"):
            j["status"] = "cancelled"
            j["progressText"] = "Cancelled by creator."
            j["finishedAt"] = _now_iso()
    if proc:
        _kill_proc_tree(proc)
    notify_render_event()
    return get_render_job(job_id)


def _set_job(job_id: str, **updates: Any) -> None:
    with _JOBS_LOCK:
        if job_id in _JOBS:
            _JOBS[job_id].update(updates)
    notify_render_event()


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _public_rel(abs_path: str) -> str:
    if abs_path.startswith(EXPORTS_DIR):
        rel = os.path.relpath(abs_path, EXPORTS_DIR).replace("\\", "/")
        return f"/exports/{rel}"
    return ""


def _build_contact_sheet(still_items: List[tuple[str, str]], out_path: str) -> str:
    thumbs = []
    for label, sp in still_items:
        if not os.path.isfile(sp):
            continue
        im = Image.open(sp).convert("RGB").resize((360, 640), Image.Resampling.LANCZOS)
        draw = ImageDraw.Draw(im)
        draw.rectangle([8, 8, 220, 42], fill=(10, 15, 30))
        draw.text((16, 16), label[:24], fill=(250, 204, 21))
        thumbs.append(im)
    if not thumbs:
        return ""
    cols = min(4, len(thumbs))
    rows = (len(thumbs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 360, rows * 640), (8, 12, 22))
    for i, th in enumerate(thumbs):
        r, c = divmod(i, cols)
        sheet.paste(th, (c * 360, r * 640))
    sheet.save(out_path, quality=90)
    return out_path


def _remotion_base_cmd() -> List[str]:
    remotion_cmd = os.path.join(STUDIO_DIR, "node_modules", ".bin", "remotion.cmd")
    if os.path.isfile(remotion_cmd):
        return [remotion_cmd]
    return ["npx.cmd", "remotion"]


def _get_or_build_remotion_bundle(job_id: str, manifest: Dict[str, Any]) -> str:
    """Return cached content-hashed Remotion serve bundle & sync fresh audio wavs."""
    h = hashlib.sha1()
    for rel_sub in ("src", "package.json", "tsconfig.json", os.path.join("public", "fern_assets")):
        p = os.path.join(STUDIO_DIR, rel_sub)
        if os.path.isfile(p):
            st = os.stat(p)
            h.update(f"{rel_sub}:{st.st_size}:{int(st.st_mtime_ns)};".encode("utf-8"))
        elif os.path.isdir(p):
            for root_dir, _, files in sorted(os.walk(p)):
                for fn in sorted(files):
                    fp = os.path.join(root_dir, fn)
                    st = os.stat(fp)
                    rp = os.path.relpath(fp, STUDIO_DIR).replace("\\", "/")
                    h.update(f"{rp}:{st.st_size}:{int(st.st_mtime_ns)};".encode("utf-8"))
    src_hash = h.hexdigest()[:12]
    bundles_root = os.path.join(WORK_DIR, "remotion_bundles")
    bundle_dir = os.path.join(bundles_root, f"b_{src_hash}")

    with _BUNDLE_LOCK:
        os.makedirs(bundles_root, exist_ok=True)
        if not os.path.isfile(os.path.join(bundle_dir, "index.html")):
            _set_job(job_id, progressText="Pre-bundling 3D Remotion engine (first-time cache)...")
            tmp_bundle = os.path.join(bundles_root, f"tmp_{src_hash}_{uuid.uuid4().hex[:6]}")
            cmd = _remotion_base_cmd() + ["bundle", "src/index.ts", f"--out-dir={tmp_bundle}"]
            proc = subprocess.run(cmd, cwd=STUDIO_DIR, capture_output=True, text=True)
            if proc.returncode != 0:
                shutil.rmtree(tmp_bundle, ignore_errors=True)
                raise RuntimeError(f"Remotion bundle failed: {(proc.stderr or proc.stdout)[-500:]}")
            if os.path.isdir(bundle_dir):
                shutil.rmtree(bundle_dir, ignore_errors=True)
            os.replace(tmp_bundle, bundle_dir)

            # Prune old cached bundles keeping newest 2
            existing = sorted(
                [
                    os.path.join(bundles_root, d)
                    for d in os.listdir(bundles_root)
                    if d.startswith("b_") and os.path.isdir(os.path.join(bundles_root, d))
                ],
                key=lambda dp: os.path.getmtime(dp),
                reverse=True,
            )
            for stale_dir in existing[2:]:
                shutil.rmtree(stale_dir, ignore_errors=True)

        # Sync fresh audio WAVs, fonts, cast mugshots, characters, env, props & previous climax stills
        for sub_rel in (
            "fonts",
            "prev_climax",
            os.path.join("fern_assets", "mugshots"),
            os.path.join("fern_assets", "env"),
            os.path.join("fern_assets", "characters"),
            os.path.join("fern_assets", "props"),
        ):
            src_dir = os.path.join(STUDIO_DIR, "public", sub_rel)
            if os.path.isdir(src_dir):
                for base_target in (bundle_dir, os.path.join(bundle_dir, "public")):
                    dst_dir = os.path.join(base_target, sub_rel)
                    for r_dir, _, files in os.walk(src_dir):
                        rel_part = os.path.relpath(r_dir, src_dir)
                        target_dir = dst_dir if rel_part == "." else os.path.join(dst_dir, rel_part)
                        os.makedirs(target_dir, exist_ok=True)
                        for fn in files:
                            sf = os.path.join(r_dir, fn)
                            df = os.path.join(target_dir, fn)
                            if os.path.isfile(sf) and (not os.path.isfile(df) or os.path.getmtime(sf) > os.path.getmtime(df)):
                                shutil.copy2(sf, df)

        rel_audio = (manifest.get("audioMixFile") or "").replace("\\", "/").lstrip("/")
        if rel_audio:
            src_wav = os.path.join(STUDIO_DIR, "public", rel_audio.replace("/", os.sep))
            if os.path.isfile(src_wav):
                dst_wav = os.path.join(bundle_dir, rel_audio.replace("/", os.sep))
                os.makedirs(os.path.dirname(dst_wav), exist_ok=True)
                if not os.path.isfile(dst_wav) or os.path.getmtime(src_wav) > os.path.getmtime(dst_wav):
                    shutil.copy2(src_wav, dst_wav)

        rel_climax = (manifest.get("prevClimaxStillUrl") or "").replace("\\", "/").lstrip("/")
        if rel_climax.startswith("exports/"):
            src_clx = os.path.join(EXPORTS_DIR, rel_climax[len("exports/"):].replace("/", os.sep))
            if os.path.isfile(src_clx):
                dst_clx = os.path.join(bundle_dir, rel_climax.replace("/", os.sep))
                os.makedirs(os.path.dirname(dst_clx), exist_ok=True)
                shutil.copy2(src_clx, dst_clx)

    return bundle_dir


def _run_node_bundle_worker(job_id: str, cfg: Dict[str, Any], label: str) -> None:
    """Run studio/scripts/render_bundle.mjs so MP4 + Cover + Climax share one warm Chromium."""
    with _JOBS_LOCK:
        if job_id in _CANCEL_FLAGS:
            raise InterruptedError("Cancelled before browser launch")
    cfg_path = os.path.join(WORK_DIR, f"rb_{job_id}_{uuid.uuid4().hex[:5]}.json")
    with open(cfg_path, "w", encoding="utf-8") as f:
        json.dump(cfg, f)
    script_path = os.path.join(STUDIO_DIR, "scripts", "render_bundle.mjs")
    proc = subprocess.Popen(
        ["node", script_path, f"--config={cfg_path}"],
        cwd=STUDIO_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    with _JOBS_LOCK:
        _ACTIVE_PROCS[job_id] = proc
    tail: List[str] = []
    try:
        if proc.stdout:
            for raw_line in proc.stdout:
                with _JOBS_LOCK:
                    if job_id in _CANCEL_FLAGS:
                        _kill_proc_tree(proc)
                        raise InterruptedError("Cancelled by creator.")
                line = raw_line.strip()
                if not line:
                    continue
                tail.append(line)
                if len(tail) > 40:
                    tail = tail[-40:]
                if line.startswith("PROGRESS:"):
                    pct_raw = int(line.split(":", 1)[1].strip() or "0")
                    mapped = min(92, max(20, 20 + int(pct_raw * 0.72)))
                    _set_job(job_id, progressPct=mapped, progressText=f"{label} ({pct_raw}%)...")
                elif line.startswith("STAGE:"):
                    _set_job(job_id, progressPct=18, progressText=line.split(":", 1)[1].strip() + "...")
        rc = proc.wait()
        with _JOBS_LOCK:
            if job_id in _CANCEL_FLAGS:
                raise InterruptedError("Cancelled by creator.")
        if rc != 0:
            raise RuntimeError(f"Single-browser worker failed (code {rc}): {' | '.join(tail[-8:])[-500:]}")
    finally:
        with _JOBS_LOCK:
            _ACTIVE_PROCS.pop(job_id, None)


def _run_render_worker(
    job_id: str,
    account_id: str,
    series_id: str,
    mode: str,
    manifest: Dict[str, Any],
    hook_variants: Dict[str, str] | None = None,
) -> None:
    try:
        _set_job(job_id, status="running", progressText=f"Preparing {mode} render...")
        manifest = copy.deepcopy(manifest)
        manifest["renderQuality"] = "cinema"

        ep_id = manifest.get("episodeId", "ep")
        out_dir = os.path.join(EXPORTS_DIR, account_id, series_id, f"{ep_id}_{mode}_{job_id[:6]}")
        os.makedirs(out_dir, exist_ok=True)
        serve_url = _get_or_build_remotion_bundle(job_id, manifest)
        base_cmd = _remotion_base_cmd()

        if mode == "ab_hook_pack":
            variants_dict = {
                k: v for k, v in (hook_variants or {}).items() if isinstance(v, str) and v.strip()
            }
            if not variants_dict:
                first_txt = " ".join(w.get("text", "") for w in (manifest.get("words") or []) if w.get("beatId") == (manifest.get("shots") or [{}])[0].get("beatId"))
                variants_dict = {"A": first_txt or "Why did the badge clock freeze?"}

            first_shot = copy.deepcopy((manifest.get("shots") or [{}])[0])
            fps = int(manifest.get("fps", 30))
            variant_results: List[Dict[str, Any]] = []
            sheet_items: List[tuple[str, str]] = []

            for v_label, v_line in list(variants_dict.items())[:3]:
                _set_job(job_id, progressText=f"Rendering A/B Hook {v_label}...")
                prev = synthesize_beat_preview(v_line, voice_key=first_shot.get("voice", "andrew"), voice_engine="edge")
                rel_mix = prev["audioUrl"].lstrip("/")
                v_dur = max(2.2, float(prev["durationSec"]) + 0.35)
                v_frames = int(round(v_dur * fps))
                toks = [t for t in v_line.split() if t]
                v_words = []
                cur_t = 0.06
                step_t = max(0.14, (v_dur - 0.3) / max(1, len(toks)))
                for ti, tok in enumerate(toks):
                    sf = int(round(cur_t * fps))
                    ef = max(sf + 3, int(round((cur_t + step_t) * fps)))
                    v_words.append({
                        "text": tok, "startSec": round(cur_t, 3), "endSec": round(cur_t + step_t, 3),
                        "startFrame": sf, "endFrame": ef, "beatId": first_shot.get("beatId", "b1"), "isHighlight": ti < 3,
                    })
                    cur_t += step_t
                v_pages = []
                for pi in range(0, len(v_words), 3):
                    grp = v_words[pi : pi + 3]
                    v_pages.append({"pageIndex": len(v_pages), "startFrame": grp[0]["startFrame"], "endFrame": grp[-1]["endFrame"] + 2, "words": grp})
                if v_pages:
                    v_pages[0]["startFrame"] = 0
                    v_pages[-1]["endFrame"] = v_frames

                v_shot = copy.deepcopy(first_shot)
                v_shot["startFrame"] = 0
                v_shot["endFrame"] = v_frames
                v_manifest = {
                    "episodeId": f"{ep_id}_hook_{v_label}",
                    "accountId": account_id,
                    "seriesId": series_id,
                    "title": manifest.get("title", "UNTITLED"),
                    "episodeNumber": int(manifest.get("episodeNumber", 1)),
                    "fps": fps,
                    "totalDurationSec": round(v_dur, 2),
                    "totalFrames": v_frames,
                    "renderQuality": "cinema",
                    "audioMixFile": rel_mix,
                    "cast": copy.deepcopy(manifest.get("cast", {})),
                    "shots": [v_shot],
                    "words": v_words,
                    "captionPages": v_pages,
                }
                # Copy preview wav into cached Remotion bundle dir
                src_pv = os.path.join(STUDIO_DIR, "public", rel_mix.replace("/", os.sep))
                dst_pv = os.path.join(serve_url, rel_mix.replace("/", os.sep))
                if os.path.isfile(src_pv):
                    os.makedirs(os.path.dirname(dst_pv), exist_ok=True)
                    shutil.copy2(src_pv, dst_pv)

                vp_path = os.path.join(WORK_DIR, f"props_{job_id}_{v_label}.json")
                with open(vp_path, "w", encoding="utf-8") as f:
                    json.dump({"manifest": v_manifest}, f)
                v_mp4 = os.path.join(out_dir, f"{ep_id}_hook_{v_label}.mp4")
                cmd = base_cmd + [
                    "render", serve_url, "FernMaster", v_mp4,
                    f"--props={vp_path}", f"--frames=0-{max(30, v_frames - 1)}", "--gl=angle", "--overwrite",
                ]
                proc = subprocess.Popen(cmd, cwd=STUDIO_DIR, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
                with _JOBS_LOCK:
                    _ACTIVE_PROCS[job_id] = proc
                try:
                    out_txt, _ = proc.communicate()
                finally:
                    with _JOBS_LOCK:
                        _ACTIVE_PROCS.pop(job_id, None)
                with _JOBS_LOCK:
                    if job_id in _CANCEL_FLAGS:
                        raise InterruptedError("Cancelled by creator.")
                if proc.returncode != 0:
                    raise RuntimeError(f"Hook {v_label} failed: {(out_txt or '')[-400:]}")
                v_qa_dir = os.path.join(out_dir, f"qa_{v_label}")
                os.makedirs(v_qa_dir, exist_ok=True)
                v_qa = qa_auditor.audit_video(v_mp4, v_manifest, v_qa_dir)
                stills = (v_qa.get("visual") or {}).get("stillPaths") or []
                if stills:
                    sheet_items.append((f"HOOK {v_label}", stills[min(1, len(stills) - 1)]))
                variant_results.append({
                    "label": v_label,
                    "hookLine": v_line,
                    "mp4Url": _public_rel(v_mp4),
                    "qaPassed": bool(v_qa.get("passed")),
                    "durationSec": round(v_dur, 2),
                })

            pack_sheet = _build_contact_sheet(sheet_items, os.path.join(out_dir, "ab_hooks_sheet.jpg"))
            _set_job(
                job_id,
                status="done",
                progressText=f"Rendered {len(variant_results)} A/B Hook variants cleanly.",
                contactSheetUrl=_public_rel(pack_sheet) if pack_sheet else "",
                mp4Url=variant_results[0]["mp4Url"] if variant_results else "",
                variantUrls=variant_results,
                finishedAt=_now_iso(),
            )
            return

        props_path = os.path.join(WORK_DIR, f"props_{job_id}.json")
        with open(props_path, "w", encoding="utf-8") as f:
            json.dump({"manifest": manifest}, f, indent=2)

        if mode == "stills":
            shots = manifest.get("shots") or []
            stills: List[tuple[str, str]] = []
            stills_cfg: List[Dict[str, Any]] = []
            for s in shots[:6]:
                mid = int(round(0.5 * (s["startFrame"] + s["endFrame"])))
                out_jpg = os.path.join(out_dir, f"still_{s['id']}_f{mid}.jpg")
                stills_cfg.append({"frame": mid, "out": out_jpg})
                stills.append((f"{s['id']}@{mid}", out_jpg))

            _set_job(job_id, progressText=f"Rendering {len(stills_cfg)} beat stills (single browser)...")
            _run_node_bundle_worker(
                job_id,
                {"serveUrl": serve_url, "propsPath": props_path, "stills": stills_cfg},
                "Rendering Stills",
            )
            sheet_abs = _build_contact_sheet(stills, os.path.join(out_dir, "contact_sheet.jpg"))
            _set_job(
                job_id,
                status="done",
                progressText=f"Rendered {len(stills)} beat stills cleanly.",
                contactSheetUrl=_public_rel(sheet_abs) if sheet_abs else "",
                stillUrls=[_public_rel(p) for _, p in stills],
                finishedAt=_now_iso(),
            )
            return

        total_frames = int(manifest.get("totalFrames", 180))
        shots = manifest.get("shots") or []
        if mode == "hook_6s":
            # Render at least first 2 shots (capped around 195 frames for fast ~6.5s proof)
            two_shot_end = shots[1]["endFrame"] if len(shots) >= 2 else min(180, total_frames)
            end_frame = max(89, min(total_frames - 1, max(165, two_shot_end - 1), 194))
            mp4_name = f"{ep_id}_hook6s.mp4"
        else:
            end_frame = max(30, total_frames - 1)
            mp4_name = f"{ep_id}_full.mp4"

        mp4_path = os.path.join(out_dir, mp4_name)
        is_full_bundle = mode in ("full_mp4", "publish_bundle")
        cover_abs = os.path.join(out_dir, f"{ep_id}_cover.jpg") if is_full_bundle else ""
        climax_abs = ""
        climax_f = 0
        if is_full_bundle and shots:
            last_sh = shots[-1]
            climax_f = max(0, min(end_frame, int(round(0.5 * (last_sh["startFrame"] + last_sh["endFrame"])))))
            climax_abs = os.path.join(out_dir, f"{ep_id}_climax.jpg")

        bundle_cfg: Dict[str, Any] = {
            "serveUrl": serve_url,
            "propsPath": props_path,
            "mp4Out": mp4_path,
            "mp4EndFrame": end_frame,
        }
        if cover_abs:
            bundle_cfg["coverOut"] = cover_abs
        if climax_abs:
            bundle_cfg["climaxOut"] = climax_abs
            bundle_cfg["climaxFrame"] = climax_f

        _set_job(job_id, progressText=f"Rendering 0-{end_frame} (single-browser pipeline)...")
        _run_node_bundle_worker(job_id, bundle_cfg, f"Rendering {ep_id}")

        # Build trimmed manifest for QA auditor if partial 6s hook clip
        qa_manifest = copy.deepcopy(manifest)
        trimmed_shots = []
        for s in qa_manifest.get("shots", []):
            if s["startFrame"] <= end_frame:
                s_copy = copy.deepcopy(s)
                s_copy["endFrame"] = min(s_copy["endFrame"], end_frame + 1)
                if s_copy["endFrame"] > s_copy["startFrame"] + 4:
                    trimmed_shots.append(s_copy)
        qa_manifest["shots"] = trimmed_shots

        qa_dir = os.path.join(out_dir, "qa")
        os.makedirs(qa_dir, exist_ok=True)
        qa_report = qa_auditor.audit_video(mp4_path, qa_manifest, qa_dir)

        sheet_abs = (qa_report.get("visual") or {}).get("contactSheet", "")
        still_paths = (qa_report.get("visual") or {}).get("stillPaths") or []
        still_urls = [_public_rel(p) for p in still_paths]

        if is_full_bundle:
            if climax_abs and os.path.isfile(climax_abs):
                pub_clx_dir = os.path.join(STUDIO_DIR, "public", "prev_climax")
                os.makedirs(pub_clx_dir, exist_ok=True)
                pub_clx = os.path.join(pub_clx_dir, f"{ep_id}.jpg")
                shutil.copy2(climax_abs, pub_clx)
                climax_rel = f"prev_climax/{ep_id}.jpg"
            else:
                climax_abs = ""
                climax_rel = ""

            if not (cover_abs and os.path.isfile(cover_abs)):
                cover_abs = ""

            cover_rel_url = _public_rel(cover_abs) if cover_abs else ""
            commit_episode_record(
                account_id=account_id,
                series_id=series_id,
                title=manifest.get("title", "UNTITLED"),
                summary=f"Rendered {qa_report.get('durationSec', 0):.1f}s master MP4 ({mp4_name}).",
                new_lore_facts=[],
                resolved_threads=[],
                new_threads=[],
                status="rendered",
                audio_mix_file=manifest.get("audioMixFile", ""),
                last_export_mp4=mp4_path,
                qa_report=qa_report,
                cover_image_file=cover_rel_url,
                climax_still_file=climax_rel,
                last_render_sig=compute_render_sig(manifest),
            )

        try:
            rel_export_dir = os.path.relpath(os.path.dirname(mp4_path), EXPORTS_DIR)
            drive_sub = os.path.join("exports", rel_export_dir) if rel_export_dir != "." else "exports"
            mirror_file_to_drive(mp4_path, subdir=drive_sub)
            if cover_abs:
                mirror_file_to_drive(cover_abs, subdir=drive_sub)
        except Exception:
            pass

        _set_job(
            job_id,
            status="done",
            progressPct=100,
            progressText=f"Done ({qa_report.get('durationSec', 0):.2f}s, {qa_report.get('sizeMB', 0)} MB, QA Pass={qa_report.get('passed')})",
            mp4Path=mp4_path,
            mp4Url=_public_rel(mp4_path),
            coverImageUrl=_public_rel(cover_abs) if cover_abs else "",
            climaxStillUrl=_public_rel(climax_abs) if climax_abs else "",
            contactSheetUrl=_public_rel(sheet_abs) if sheet_abs else "",
            stillUrls=still_urls,
            qaReport=qa_report,
            finishedAt=_now_iso(),
        )
    except InterruptedError:
        _set_job(
            job_id,
            status="cancelled",
            error="",
            progressText="Cancelled by creator.",
            finishedAt=_now_iso(),
        )
    except Exception as exc:
        _set_job(
            job_id,
            status="error",
            error=str(exc),
            progressText=f"Failed: {str(exc)[:180]}",
            finishedAt=_now_iso(),
        )
    finally:
        with _JOBS_LOCK:
            _CANCEL_FLAGS.discard(job_id)
            _ACTIVE_PROCS.pop(job_id, None)


def start_render_job(account_id: str, series_id: str, mode: str = "hook_6s") -> Dict[str, Any]:
    ensure_dirs()
    if mode not in {"stills", "hook_6s", "full_mp4", "ab_hook_pack", "publish_bundle"}:
        raise ValueError("Render mode must be 'stills', 'hook_6s', 'full_mp4', 'ab_hook_pack', or 'publish_bundle'")

    vault = load_vault()
    _, ser = find_account_series(vault, account_id, series_id)
    draft = ser.get("activeDraft") or {}
    manifest = copy.deepcopy(draft.get("manifest") or {})
    if not manifest.get("shots"):
        raise ValueError("No compiled shots found in activeDraft manifest")

    job_id = f"rnd_{uuid.uuid4().hex[:10]}"
    job_info = {
        "jobId": job_id,
        "accountId": account_id,
        "seriesId": series_id,
        "episodeId": manifest.get("episodeId", ""),
        "mode": mode,
        "title": manifest.get("title", "UNTITLED"),
        "status": "queued",
        "progressPct": 8,
        "progressText": "Queued render job...",
        "createdAt": _now_iso(),
        "finishedAt": None,
        "mp4Url": "",
        "mp4Path": "",
        "coverImageUrl": "",
        "climaxStillUrl": "",
        "contactSheetUrl": "",
        "stillUrls": [],
        "variantUrls": [],
        "qaReport": None,
        "error": "",
    }
    with _JOBS_LOCK:
        _JOBS[job_id] = job_info
    notify_render_event()

    th = threading.Thread(
        target=_run_render_worker,
        args=(job_id, account_id, series_id, mode, manifest, draft.get("hookVariants")),
        daemon=True,
    )
    th.start()
    return job_info


def get_render_job(job_id: str) -> Dict[str, Any]:
    with _JOBS_LOCK:
        if job_id not in _JOBS:
            raise KeyError(f"Render job not found: {job_id}")
        return copy.deepcopy(_JOBS[job_id])


def list_recent_jobs() -> List[Dict[str, Any]]:
    with _JOBS_LOCK:
        items = sorted(_JOBS.values(), key=lambda j: j["createdAt"], reverse=True)
        return copy.deepcopy(items[:15])

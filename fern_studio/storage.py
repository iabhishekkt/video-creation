"""Shared Storage Adapter: Local Google Drive Folder Sync, gdrive CLI Folder Sync & Cloud Media Readiness."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
from typing import Any, Dict, Optional

from . import EXPORTS_DIR, VAULT_PATH, load_env


def get_drive_sync_dir() -> str:
    env = load_env()
    return (env.get("RINOSHEK_DRIVE_DIR") or env.get("SHARED_SYNC_DIR") or "").strip()


def get_drive_folder_id() -> str:
    env = load_env()
    return (env.get("RINOSHEK_DRIVE_FOLDER_ID") or "").strip()


def _run_gdrive(args: list[str]) -> tuple[int, str]:
    exe = shutil.which("gdrive")
    if not exe:
        return 127, "gdrive CLI not on PATH"
    try:
        proc = subprocess.run([exe, *args], capture_output=True, text=True, timeout=120)
        return proc.returncode, (proc.stdout or "") + (proc.stderr or "")
    except Exception as exc:
        return 1, str(exc)


def get_storage_status() -> Dict[str, Any]:
    drive_dir = get_drive_sync_dir()
    folder_id = get_drive_folder_id()
    has_cli = bool(shutil.which("gdrive"))
    configured = bool(drive_dir or folder_id)
    exists = bool(drive_dir and os.path.isdir(drive_dir))
    drive_vault = os.path.join(drive_dir, "vault.json") if exists else ""
    drive_rev = 0
    if drive_vault and os.path.isfile(drive_vault):
        try:
            with open(drive_vault, "r", encoding="utf-8") as f:
                drive_rev = int((json.load(f) or {}).get("vaultRevision") or 0)
        except Exception:
            pass
    return {
        "driveDir": drive_dir,
        "driveFolderId": folder_id,
        "gdriveCli": has_cli,
        "configured": configured,
        "connected": exists or bool(folder_id and has_cli),
        "driveVaultExists": bool(drive_vault and os.path.isfile(drive_vault)),
        "driveVaultRevision": drive_rev,
    }


def mirror_file_to_drive(local_path: str, subdir: str = "exports") -> Optional[str]:
    """Copy a rendered MP4 or image asset into the configured shared Google Drive folder."""
    if not local_path or not os.path.isfile(local_path):
        return None
    drive_dir = get_drive_sync_dir()
    dest_path: Optional[str] = None
    if drive_dir and os.path.isdir(drive_dir):
        dest_dir = os.path.join(drive_dir, subdir)
        os.makedirs(dest_dir, exist_ok=True)
        dest_path = os.path.join(dest_dir, os.path.basename(local_path))
        tmp_path = f"{dest_path}.tmp"
        shutil.copy2(local_path, tmp_path)
        os.replace(tmp_path, dest_path)

    folder_id = get_drive_folder_id()
    if folder_id and shutil.which("gdrive"):
        rc, _ = _run_gdrive(["mutate", "upload", local_path, "--parent", folder_id, "--json"])
        if rc == 0 and not dest_path:
            dest_path = f"gdrive://{folder_id}/{os.path.basename(local_path)}"
    return dest_path


def mirror_vault_to_drive(vault: Dict[str, Any]) -> Optional[str]:
    drive_dir = get_drive_sync_dir()
    if not drive_dir or not os.path.isdir(drive_dir):
        return None
    os.makedirs(drive_dir, exist_ok=True)
    dest = os.path.join(drive_dir, "vault.json")
    tmp = f"{dest}.tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(vault, f, indent=2, ensure_ascii=False)
    os.replace(tmp, dest)
    return dest


def sync_drive_vault(direction: str = "auto") -> Dict[str, Any]:
    """Synchronize vault.json and recent exports with the configured shared Google Drive folder."""
    from .vault import import_vault_bundle, load_vault

    drive_dir = get_drive_sync_dir()
    if not drive_dir:
        raise ValueError("Set RINOSHEK_DRIVE_DIR in API Keys / Settings to your shared Google Drive folder first.")
    if not os.path.isdir(drive_dir):
        raise FileNotFoundError(f"Shared Google Drive folder not found on disk: {drive_dir}")

    local_v = load_vault()
    local_rev = int(local_v.get("vaultRevision") or 0)
    drive_vault_path = os.path.join(drive_dir, "vault.json")
    drive_v: Optional[Dict[str, Any]] = None
    drive_rev = 0
    if os.path.isfile(drive_vault_path):
        with open(drive_vault_path, "r", encoding="utf-8") as f:
            raw = json.load(f)
        if isinstance(raw, dict) and "accounts" in raw:
            drive_v = raw
            drive_rev = int(raw.get("vaultRevision") or 0)

    resolved_dir = direction
    if direction == "auto":
        resolved_dir = "pull" if (drive_v is not None and drive_rev > local_rev) else "push"

    copied_exports = 0
    if resolved_dir == "pull":
        if not drive_v:
            raise FileNotFoundError("No vault.json found inside the shared Google Drive folder yet.")
        merged = import_vault_bundle(drive_v, mode="merge")
        drive_exports = os.path.join(drive_dir, "exports")
        if os.path.isdir(drive_exports):
            os.makedirs(EXPORTS_DIR, exist_ok=True)
            for root_d, _, files in os.walk(drive_exports):
                rel_d = os.path.relpath(root_d, drive_exports)
                target_d = os.path.join(EXPORTS_DIR, rel_d) if rel_d != "." else EXPORTS_DIR
                os.makedirs(target_d, exist_ok=True)
                for fn in files:
                    src_f = os.path.join(root_d, fn)
                    dst_f = os.path.join(target_d, fn)
                    if not os.path.isfile(dst_f):
                        shutil.copy2(src_f, dst_f)
                        copied_exports += 1
        return {
            "action": "pulled",
            "vault": merged,
            "localRevision": int(merged.get("vaultRevision") or 0),
            "driveRevision": drive_rev,
            "copiedExports": copied_exports,
        }

    # Push local vault + missing exports to Drive
    mirror_vault_to_drive(local_v)
    if os.path.isdir(EXPORTS_DIR):
        for root_d, _, files in os.walk(EXPORTS_DIR):
            rel_d = os.path.relpath(root_d, EXPORTS_DIR)
            subdir = os.path.join("exports", rel_d) if rel_d != "." else "exports"
            for fn in files:
                if fn.lower().endswith((".mp4", ".jpg", ".png")):
                    src_f = os.path.join(root_d, fn)
                    dst_f = os.path.join(drive_dir, subdir, fn)
                    if not os.path.isfile(dst_f):
                        mirror_file_to_drive(src_f, subdir=subdir)
                        copied_exports += 1
    return {
        "action": "pushed",
        "vault": local_v,
        "localRevision": local_rev,
        "driveRevision": local_rev,
        "copiedExports": copied_exports,
    }

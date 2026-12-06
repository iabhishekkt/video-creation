"""Fern 3D Documentary Showrunner Studio & Multi-Account Continuity Engine."""
from __future__ import annotations

import os
from typing import Dict

REELS_ROOT = os.environ.get("REELS_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STUDIO_DIR = os.path.join(REELS_ROOT, "studio")
PUBLIC_DIR = os.path.join(STUDIO_DIR, "public")
FERN_ASSETS_DIR = os.path.join(PUBLIC_DIR, "fern_assets")
AUDIO_DIR = os.path.join(PUBLIC_DIR, "audio")
DASHBOARD_DIST_DIR = os.path.join(STUDIO_DIR, "dist-dashboard")

FERN_STUDIO_DIR = os.path.join(REELS_ROOT, "fern_studio")
DATA_DIR = os.path.join(FERN_STUDIO_DIR, "data")
VAULT_PATH = os.path.join(DATA_DIR, "vault.json")
BACKUPS_DIR = os.path.join(FERN_STUDIO_DIR, "backups")
WORK_DIR = os.path.join(FERN_STUDIO_DIR, "work")
EXPORTS_DIR = os.path.join(REELS_ROOT, "exports")
DIRECTOR_DIR = os.path.join(REELS_ROOT, "director")


def ensure_dirs() -> None:
    for path in (
        DATA_DIR,
        BACKUPS_DIR,
        WORK_DIR,
        EXPORTS_DIR,
        AUDIO_DIR,
    ):
        os.makedirs(path, exist_ok=True)


def load_env(env_path: str | None = None) -> Dict[str, str]:
    """Load key=value pairs from workspace .env alongside os.environ without mutating/logging secrets."""
    merged = dict(os.environ)
    target = env_path or os.path.join(REELS_ROOT, ".env")
    if os.path.isfile(target):
        with open(target, "r", encoding="utf-8", errors="ignore") as f:
            for raw_line in f:
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                k = k.strip()
                v = v.strip().strip('"').strip("'")
                if k and k not in merged:
                    merged[k] = v
                elif k and v:
                    # .env in workspace overrides empty shell values
                    merged[k] = merged.get(k) or v
    return merged

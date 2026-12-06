#!/usr/bin/env python3
"""
Builds and installs permanent PBR 1024x1024 textures and curated CC0 Kenney GLB 3D props
into `e:\Reels\studio\public\fern_assets\` so every Fern episode uses deterministic,
high-resolution, permanent workspace assets.
"""
import os
import shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

STUDIO_ASSETS = r"e:\Reels\studio\public\fern_assets"
PROPS_SRC = r"e:\Reels\vendor_repos\claude-3d-animated-shorts\engine\assets\props\kenney"
PROPS_DST = os.path.join(STUDIO_ASSETS, "props")
TEX_DST = os.path.join(STUDIO_ASSETS, "textures")

CURATED_GLBS = [
    "desk.glb",
    "deskCorner.glb",
    "chairDesk.glb",
    "chair.glb",
    "computerScreen.glb",
    "computerKeyboard.glb",
    "computerMouse.glb",
    "laptop.glb",
    "doorway.glb",
    "doorwayOpen.glb",
    "bench.glb",
    "bedSingle.glb",
    "cardboardBoxClosed.glb",
    "cardboardBoxOpen.glb",
    "books.glb",
    "lampRoundTable.glb",
    "lampSquareFloor.glb",
    "lampWall.glb",
    "table.glb",
    "tableCross.glb",
    "televisionModern.glb",
    "radio.glb",
    "trashcan.glb",
    "LICENSE-Kenney.txt",
]


def _save(arr: np.ndarray, name: str):
    path = os.path.join(TEX_DST, name)
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    img.save(path, optimize=True)
    return path


def build_textures():
    os.makedirs(TEX_DST, exist_ok=True)
    size = 1024
    rng = np.random.default_rng(2026)

    # 1. Wet Slate Tile (Albedo + Roughness)
    tile = np.zeros((size, size, 3), dtype=np.float32)
    tile[..., 0] = 36
    tile[..., 1] = 44
    tile[..., 2] = 58
    noise = rng.normal(0, 4.2, (size, size, 1))
    tile = tile + noise
    for p in range(0, size, 256):
        tile[p : p + 5, :, :] = 14
        tile[:, p : p + 5, :] = 14
    _save(tile, "slate_tile_alb.png")

    rgh_img = Image.new("L", (size, size), 115)
    dr = ImageDraw.Draw(rgh_img)
    for _ in range(95):
        cx, cy = int(rng.integers(0, size)), int(rng.integers(0, size))
        rx, ry = int(rng.integers(45, 160)), int(rng.integers(25, 95))
        val = int(rng.integers(24, 65)) if rng.random() > 0.35 else int(rng.integers(145, 185))
        dr.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=val)
    rgh_img = rgh_img.filter(ImageFilter.GaussianBlur(14))
    rgh_arr = np.array(rgh_img, dtype=np.float32)
    for p in range(0, size, 256):
        rgh_arr[p : p + 5, :] = 220
        rgh_arr[:, p : p + 5] = 220
    Image.fromarray(np.clip(rgh_arr, 0, 255).astype(np.uint8)).save(os.path.join(TEX_DST, "slate_tile_rgh.png"))

    # 2. Architectural Dark Concrete
    conc = np.zeros((size, size, 3), dtype=np.float32)
    conc[..., 0], conc[..., 1], conc[..., 2] = 48, 56, 70
    conc += rng.normal(0, 6.5, (size, size, 1))
    for y in range(0, size, 512):
        conc[y : y + 4, :, :] = 22
    for x in range(0, size, 512):
        conc[:, x : x + 4, :] = 24
    _save(conc, "concrete_dark_alb.png")
    conc_r = np.clip(185 + rng.normal(0, 18, (size, size)), 120, 240)
    Image.fromarray(conc_r.astype(np.uint8)).save(os.path.join(TEX_DST, "concrete_dark_rgh.png"))

    # 3. Wet Night Asphalt
    asp = np.zeros((size, size, 3), dtype=np.float32)
    asp[..., 0], asp[..., 1], asp[..., 2] = 26, 30, 38
    asp += rng.normal(0, 8.5, (size, size, 1))
    _save(asp, "asphalt_wet_alb.png")
    asp_r = Image.new("L", (size, size), 150)
    da = ImageDraw.Draw(asp_r)
    for _ in range(130):
        cx, cy = int(rng.integers(0, size)), int(rng.integers(0, size))
        rx, ry = int(rng.integers(40, 190)), int(rng.integers(25, 110))
        da.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=int(rng.integers(18, 58)))
    asp_r = asp_r.filter(ImageFilter.GaussianBlur(18))
    asp_r.save(os.path.join(TEX_DST, "asphalt_wet_rgh.png"))

    # 4. Dark Walnut Wood Planks
    wood = np.zeros((size, size, 3), dtype=np.float32)
    wood[..., 0], wood[..., 1], wood[..., 2] = 56, 38, 28
    y_idx = np.linspace(0, 40 * np.pi, size)[:, None]
    grain = np.sin(y_idx + rng.normal(0, 0.25, (size, size))) * 6.0
    wood += grain[..., None]
    for x in range(0, size, 128):
        wood[:, x : x + 3, :] = 20
    _save(wood, "wood_dark_alb.png")
    Image.fromarray(np.clip(125 + grain * 2, 70, 210).astype(np.uint8)).save(os.path.join(TEX_DST, "wood_dark_rgh.png"))

    # 5. Architectural Blueprint Grid
    bp = np.zeros((size, size, 3), dtype=np.float32)
    bp[..., 0], bp[..., 1], bp[..., 2] = 9, 13, 22
    for p in range(0, size, 64):
        bp[p : p + 1, :, :] = (24, 34, 54)
        bp[:, p : p + 1, :] = (24, 34, 54)
    for p in range(0, size, 256):
        bp[p : p + 2, :, :] = (42, 62, 95)
        bp[:, p : p + 2, :] = (42, 62, 95)
    _save(bp, "blueprint_grid_alb.png")


def copy_props():
    os.makedirs(PROPS_DST, exist_ok=True)
    copied = []
    if not os.path.isdir(PROPS_SRC):
        raise RuntimeError(f"Missing props source dir: {PROPS_SRC}")
    for fname in CURATED_GLBS:
        src = os.path.join(PROPS_SRC, fname)
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(PROPS_DST, fname))
            copied.append(fname)
    return copied


def main():
    build_textures()
    copied = copy_props()
    tex_files = os.listdir(TEX_DST)
    print(f"[FernAssets] Built {len(tex_files)} permanent PBR textures -> {TEX_DST}")
    print(f"[FernAssets] Installed {len(copied)} permanent Kenney 3D assets -> {PROPS_DST}")


if __name__ == "__main__":
    main()

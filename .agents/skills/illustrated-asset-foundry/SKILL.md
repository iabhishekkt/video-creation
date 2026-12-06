---
name: illustrated-asset-foundry
description: Use when generating, chroma-extracting, animating, vectorizing, or syncing 2D illustrated rooms, transparent character sprites, props, video B-roll, or social covers using Antigravity image-generator, Kling AI MCP, Canva MCP, and Figma MCP.
---

# Illustrated Asset Foundry

Replace flat coded SVG geometry with bespoke illustrated environments, clean transparent sprite cutouts, AI video B-roll plates, and editable vector/design boards across plugins.

## Pipeline Stages

### 1. Native Bespoke Plates (`image-generator` subagent)
- **Backgrounds (`bg_*.jpg`)**: Request vertical `9:16` painterly hand-inked interiors with **no text, no characters, open lower-center foreground** so Remotion owns all typography and actors cleanly.
- **Characters & Props (`char_*.png`)**: Request `1:1` waist-up expressive poses on **FLAT PURE SOLID `#FFFFFF` background, zero floor shadow, zero border, zero text**.
- **Alpha Extraction**: Run `node viral_studio/scripts/extract_sprites.mjs` (`sharp` BFS perimeter flood-fill + anti-fringe edge feathering). BFS preserves eye whites, teeth, phone glows, and sweat drops 100% opaque.

### 2. Kling AI Plugin (`kling-ai_kling-ai` MCP)
- **Session & Credit Gate (Mandatory)**: Follow `kling-ai` + `kling-ai-generate-image` + `kling-ai-generate-video` skills before every job. Generate one RFC 4122 UUIDv7 `taskTraceId`, call `who_am_i` (inspect `availableModels`) and `query_membership_and_credits`, and **never** invoke paid generation (`text_to_image`, `image_to_image`, `text_to_video`, `image_to_video`, `omni_ref_video`, `motion_control`) without explicit user credit/settings approval. Auth is OAuth via `Customizations -> Installed -> MCP Servers`.
- **Character Elements & Continuity**: Upload approved sprite/reference sheets with `file_upload`, register recurring cast via `element_create`, inspect before reuse via `element_get`, and reference `<<<id>>>` in `kling-image-v4_0` / `kling-video-v4_0` / `omni_ref_video` / `kling-video-v3_0` (`motion_control`).
- **9:16 B-Roll & Still Generation**: Use `text_to_video` / `image_to_video` (`kling-video-v4_0` or `kling-video-v4_0_flash`, `aspect_ratio: "9:16"`, muted / sound off when synced under Remotion VO) saved into `viral_studio/public/art_v3/*.mp4` and wired via `shot.backdropVideo`, or generate `2k` `9:16`/`1:1` plates with `kling-image-v4_0` / `gemini-3.1-flash-image` ("Nano Banana 2").

### 3. Canva Plugin (`canva_canva` MCP)
- **Layer & Background Tools**: Upload flat assets via `create-upload-url` -> strip complex textured backgrounds (`remove-background`) or decompose graphics into editable parts (`separate-image-layers`).
- **Covers & Cross-Posting**: Call `create-design` + `list-brand-kits` + `resize-design` + `export-design` to emit 9:16 IG Reel Covers, YouTube Shorts Thumbnails, and 16:9 X promo banners directly from Episode blueprints.

### 4. Figma Plugin (`figma_figma` MCP)
- **Interactive Vector & Artboard Sync**: Load `figma-create-new-file` + `figma-use` before creating/editing Figma files.
- **Asset Sync**: Push PNG/SVG props via `upload_assets`, lay out `1080x1920` safe-zone artboards cleanly, generate bespoke vector badges via `generate_vector_illustration` (consumes Figma AI credits when invoked), and export vector layers back with `download_assets`.
- **Motion Preview**: Animate hero UI frames with `figma-use-motion` and export with `export_video`.

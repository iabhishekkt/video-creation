---
name: remotion-viral-choreography
description: Use when editing Remotion TSX compositions, transitions, camera kinetics, kinetic typography, or phone UI animations inside viral_studio to maintain 9:16 safe zones and 60fps polish.
---

# Remotion Viral Choreography

Implements deterministic React/Remotion motion craft built on `@remotion/transitions`, `@remotion/noise`, `@remotion/paths`, `remotion-animated`, and `vendor_repos/tiktok-video-skills` + `text-message-video-skills`.

## Mandatory Layout & Motion Rules
1. **Universal 9:16 Safe Box (`900x1400` in `1080x1920`)**:
   - Top HUD pills start at `top >= 124px` (below platform profile/audio bar).
   - Captions stay clear of the bottom platform UI strip (`bottom >= 260px`, ideally inside `y: 1460..1650`) and use explicit `columnGap >= 20px` so highlighted spans never glue together.
2. **Smooth Whip & Wipe Scene Seams (`@remotion/transitions`)**:
   - Never overlap sequences without compensating incoming sequence duration by transition length (`dur + overlap`) so word-locked `Audio` never drifts a single frame!
   - Alternate punchy fast `slide` / `wipe` transitions (`6-8 frames`) at location changes with crisp flash/hard cuts at emotional shock beats.
3. **Organic Camera Breath (`@remotion/noise`) + Word-Pulse**:
   - Replace linear robotic pans with `noise2D` micro-drift + subtle panic tremor when `mood === "tense_crimson"` or `expr === "shock"`.
   - Trigger subtle frame-locked `scale` kicks on spoken `isHighlight` words.
4. **Mask-Up Display Reveals (`kinetic-typography-skills`)**:
   - Reveal bold headlines in `overflow: hidden` masks sliding `translateY(105% -> 0)` over `easeOutExpo`.
5. **Authentic Phone UI (`text-message-video-skills`)**:
   - Prefix received `imessage` bubbles with an animated 3-dot `<Typing />` indicator before popping the bubble + optional `Read` receipt & tapback badge.

## Verification
Run `npx tsc --noEmit` in `viral_studio/` and render & inspect contact-sheet stills (`node render_stills.mjs`) across beat boundaries and safe zones before running full MP4 encode.

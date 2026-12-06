---
name: 3d-toon-short-director
description: Use when the user asks for a full 3D animated story world with Kenney/Meshy 3D furniture, 3D cameras, depth of field, bloom, or toon ink outlines instead of 2D motion graphics.
---

# 3D Toon Short Director

Unlocks the 3D engine in `studio/` plus the upgraded `vendor_repos/claude-3d-animated-shorts` (rigged 3D pear-body toon characters + 100+ CC0 Kenney & KayKit `.glb`/`.gltf` furniture/room props + Three.js post-processing).

## Available 3D Toolkits in Workspace
- `studio/src/`: Remotion + Three.js pipeline with GLSL toon shading (`shade.ts`), screen-space ink outlines (`ink.ts`), lens blur DoF (`lensblur.ts`), camera rigs (`camera.ts`), and ACES color grading (`grade.ts`).
- `vendor_repos/claude-3d-animated-shorts/`: Upgraded procedural 3D `stickrig.js`, `post.js`, `world.js`, and 100+ CC0 `.glb` room/office/home props (`engine/assets/props/kenney/`, `kaykit/`).
- Optional **Meshy** Marketplace plugin (`antigravity-plugins-partners/plugin/meshy`): Generate custom textured `.glb`/`.fbx` props or mascots from text/image directly into Three.js scenes.

## Windows Headless Chromium Rule
Always pass `--gl=angle` to Remotion Three.js renders on Windows and keep camera near/far planes tuned cleanly (`0.5..300m`). See `claude-3d-animated-shorts/SKILL.md` for full lighting, luma (`100-130`), and DoF targets.

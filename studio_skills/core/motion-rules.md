# Core Rulebook: Motion Kinetics, Physics & Spatial Safe Zones

## 1. The 3-Zone Viewport Architecture (1080x1920)
- **Zone A: Top HUD Safe Zone (y: 120 – 320 px)**
  - Height: 200px.
  - Contains topic breadcrumb (`// SECTION`), episode badge, live balance counter, streak indicator, or global timer.
  - No character parts or floating dialogue badges may enter Zone A.
- **Zone B: Primary Dynamic Stage (y: 320 – 1520 px)**
  - Height: 1200px.
  - Hosts characters, exploded 3D diagrams, isometric maps, charts, device frames, and split comparisons.
  - Camera zoom, pan, and tilt operate strictly within this zone.
  - **Character Head Exclusion Zone:** `x: 240..840, y: 320..960`. No text badges, location cards, or UI overlays may spawn directly over a character's head or face.
- **Zone C: Kinetic Caption Safe Zone (y: 1540 – 1780 px)**
  - Height: 240px (leaving bottom 140px clean for platform UI: like/comment/remix buttons).
  - Restricted to deterministic 2-line caption pills with word-by-word highlights.
  - Never obscured by characters or scene props.

## 2. Spring Physics Standards
- All UI entrances use standard Remotion `spring()`:
  - `damping: 14, mass: 0.8, stiffness: 120` (snappy, professional motion graphic punch).
  - Subtle bounce without loose wobble.
- Secondary transitions (counters, dials, progress bars):
  - Interpolated with `ease-out` curves or mechanical step-ticking for numeric displays.

## 3. Continuous Camera Kinetics
- Static shots are banned. Every scene applies one of 3 subtle camera moves:
  - `push_in`: 1.00x -> 1.07x over scene duration.
  - `pull_out`: 1.05x -> 1.00x over scene duration.
  - `drift_up`: translateY(0) -> translateY(-35px).
- On major climax or plot twist beats, apply a 4-frame camera shake/punch (+3% scale kick + 6px jitter).

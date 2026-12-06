---
name: viral-story-director
description: Use when planning, scripting, or directing a 40-60s million-view 9:16 interactive reel (human-stakes Frame-0 hook, bespoke per-beat scene plates, forensic 0.25x replay traps, iMessage/evidence audits, speaker casting, and share-driving climax fork).
---

# Viral Story Director (Audience-First Million-View Engine)

Direct stories engineered around **organic shares, rewatches, and heated comments** (distilled from top-performing 2M+ view formats: Caught-on-Camera Relationship Drama, Top-Comment Controlled Comedy, High-Stakes POV Suspense, and Visual Physics).

## Core Blueprint Rules
1. **Human Stakes Over Contrived Riddles**: Lead with relatable human tension viewers immediately have an opinion on (betrayal caught live, ex/partner dilemma, humiliating top-comment dare, survival trap). Never pile 3 synthetic emergencies into one script.
2. **Every Scene Shows the Exact Action (Zero Cloned Cutouts)**: Never copy-paste the same character PNG sprite across multiple scenes. Each `scene_character` / `forensic_replay` beat specifies a concrete **`imagePrompt`** for a unique 9:16 graphic-novel painting depicting *that exact beat* (with zero baked text inside the art), alternating with dense Remotion templates.
3. **Zero Empty Voids**: Never strand tiny labels in 85% blank space.
   - `forensic_replay`: `0.25x REPLAY` broadcast scrub + animated red/cyan target reticles (`leftPin` / `rightPin`) over a freeze-frame visual clue (triggers rewatches & frame-detective comments!).
   - `evidence_board`: Full-width two-row contradiction audit (`DEX CLAIMS` vs `ZOEY TEXTS`) + animated highlighter + slamming red stamp.
   - `phone_ui`: Full-height glowing iPhone lockscreen or live iMessage thread with 3-dot `<TypingBubble />` and tapback reactions.
4. **Rhythm & Breath**: `95-155` crisp spoken words across `8-10` rapid `2.5s-5.5s` beats. Cast distinct voices (`narrator` -> `Charon`, `sam`/`dex` -> `Fenrir`, `mia`/`zoey` -> `Aoede`, `system` -> `Orus`) and add `pauseAfterMs` (`180-260ms`) before major reveals.
5. **Two Virality Traps**:
   - **Mid-Reel Proof Detail** (`0.25x REPLAY` clue viewers debate in comments).
   - **End-Reel Share + Vote Fork** (`climaxFork` with `shareHook`: e.g. `"WHO LEANED IN? · SEND TO A FRIEND"` + crisp A/B debate pills).

## Execution
```bash
e:\Reels\.venv\Scripts\python.exe viral_director\run.py --spec blueprint.json --out ViralReel_v4_Ep1.mp4
```
Always inspect rendered stills in `viral_studio/out/<slug>_stills/` and `qa_auditor` contact sheets visually before shipping.

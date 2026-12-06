# Viral Reels Studio Plugin Rules

Loaded whenever `viral-reels-studio` is active:
1. Keep 100% of vertical subjects, titles, and captions inside the `900x1400` center safe zone of `1080x1920` (top >= `124px`, bottom captions above UI chrome).
2. Always generate/use bespoke illustrated sets (`public/art_v3/`) + clean BFS alpha cutouts or approved Kling AI (`kling-ai_kling-ai` MCP) plates/B-roll rather than stiff flat SVG boxes whenever visual assets exist. Never spend paid Kling credits without first running `who_am_i` + `query_membership_and_credits` and getting explicit user approval.
3. Keep cream stat cards, email stamps, and split choices ultra-minimal (`1-4` words max per badge/headline).
4. Cast distinct voices per speaker beat, align to word-level timestamps, lead transitions with `66ms` SFX pre-lap, and never ship without checking rendered stills + `qa_auditor.py`.

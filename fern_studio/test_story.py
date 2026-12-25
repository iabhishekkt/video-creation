"""Run with python -m unittest fern_studio.test_story."""
import unittest

from .vault import compute_render_sig, shot_visual_fields
from .writer import _enforce_visual_pattern_interrupt, normalize_beat


class StoryTests(unittest.TestCase):
    def test_narrator_and_cast(self):
        cast = {"m": {"name": "Mira", "voice": "ava"}, "r": {"name": "Rajan"}}
        beat = normalize_beat({"narration": "She took the key.", "speakerCastId": "narrator",
                               "presentCastIds": ["m"], "visualMode": "ai_scene"}, 1, 2, cast)
        self.assertEqual(beat["speakerCastId"], "narrator")
        self.assertEqual(beat["voice"], "andrew")
        self.assertEqual(beat["actors"][0]["castId"], "m")
        self.assertIsNone(beat["cliffhangerPoll"])

    def test_shot_groups_preserve_authored_cuts(self):
        beats = [{"visualMode": "ai_scene", "shotGroupId": "A", "sceneDirective": str(i % 2)}
                 for i in range(10)]
        shots = _enforce_visual_pattern_interrupt(beats, "cinematic_story")
        self.assertEqual(len({s["shotGroupId"] for s in shots}), 10)
        self.assertTrue(all(s["visualMode"] == "ai_scene" for s in shots))

    def test_sync_keeps_shot_direction(self):
        visual = {"shotScale": "object_macro", "sceneDirective": "the key", "presentCastIds": [],
                  "labelTape": "Before", "chartData": {"values": [1, 2]}, "clipVideoUrl": "clip.mp4"}
        timed = shot_visual_fields(dict(visual, narration="She waited."))
        self.assertEqual(timed, visual)
        self.assertIsNot(timed["chartData"], visual["chartData"])

    def test_download_freshness_matches_dashboard(self):
        manifest = {"cast": {"m": {"regenCount": 7}}, "shots": [{"startFrame": 0, "shotScale": "2"}]}
        self.assertEqual(compute_render_sig(manifest), "78f199fdaabae46758f3")
        manifest["cast"]["m"]["regenCount"] += 1
        self.assertNotEqual(compute_render_sig(manifest), "78f199fdaabae46758f3")

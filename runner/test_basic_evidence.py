"""Basic Pitch evidence, wheel integrity, and isolated runner execution."""
import hashlib
import io
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import numpy as np
import soundfile as sf

from engine import basic_evidence as basic


class BasicEvidenceTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.tuning = [64, 59, 55, 50, 45, 40, 35]

    def test_raw_rows_keep_weak_harmonics_and_unmerged_continuations(self):
        matrix = {k: np.zeros((100, 88)) for k in ("note", "onset")}
        for pitch in (35, 47, 54):
            matrix["note"][10:, pitch - 21] = .65
            matrix["onset"][10, pitch - 21] = .6889
        raw = [(.10, .25, 54, .49, None), (.10, .18, 47, .40, None),
               (.10, .20, 35, .71, None), (.10, .15, 34, .71, None),
               (.20, .48, 35, .50, None), (.15, .31, 87, .41, None)]
        notes = basic._candidates(np.zeros(22050), 22050, np.arange(100) / 100, matrix, raw, 35, 86)
        self.assertEqual([(n["pitch"], n["kept"]) for n in notes],
                         [(35, True), (47, False), (54, True), (35, False)])
        self.assertEqual(notes[0], dict(start=.10, end=.20, pitch=35, strength=.71, onset=.689, kept=True))
        self.assertEqual(notes[-1]["end"], .48)

    def test_verify_wheels_before_use_including_cached_bytes(self):
        digest = hashlib.sha256(b"official").hexdigest()
        args = (self.root, "ab/runtime.whl", digest)
        with patch.object(basic, "urlopen", return_value=io.BytesIO(b"official")) as get:
            self.assertEqual(basic._wheel(*args), b"official")
            self.assertEqual(basic._wheel(*args), b"official")
            get.assert_called_once_with("https://files.pythonhosted.org/packages/ab/runtime.whl", timeout=120)
        (self.root / "runtime.whl").write_bytes(b"bad cache")
        with patch.object(basic, "urlopen", return_value=io.BytesIO(b"corrupt response")):
            with self.assertRaisesRegex(ValueError, "SHA-256"):
                basic._wheel(*args)
        with patch.object(basic, "urlopen", return_value=io.BytesIO(b"official")):
            self.assertEqual(basic._wheel(*args), b"official")
        self.assertEqual((self.root / "runtime.whl").read_bytes(), b"official")

    def test_child_has_no_provider_credentials_and_cache_tracks_range_and_media(self):
        video = self.root / "clip.mp4"
        video.touch()

        def child(args, *, env, **kwargs):
            self.assertIn("-I", args)
            self.assertNotIn("OPENROUTER_API_KEY", env)
            self.assertNotIn("RUNNER_SECRET", env)
            self.assertNotIn("PYTHONPATH", env)
            (Path(args[-1]) / "result.json").write_text("[]")

        secrets = {"OPENROUTER_API_KEY": "unused", "RUNNER_SECRET": "unused", "PYTHONPATH": "unused"}
        with patch.dict(os.environ, secrets), patch.object(basic.subprocess, "run", side_effect=child) as run:
            for _ in range(2):
                self.assertEqual(basic.detect_raw(video, self.tuning, 22, self.root), [])
            self.assertEqual(run.call_count, 1)
            self.assertEqual(run.call_args.args[0][-3:-1], ["35", "86"])
            basic.detect_raw(video, self.tuning[:-1], 22, self.root)
            basic.detect_raw(video, self.tuning, 24, self.root)
            video.write_bytes(b"new clip")
            basic.detect_raw(video, self.tuning, 22, self.root)
            self.assertEqual(run.call_count, 4)

    def test_real_cpu_model_on_a3_with_octave(self):
        video = self.root / "tone.wav"
        t = np.arange(3 * 22050) / 22050
        audio = np.exp(-3 * (t % 1)) * (.45 * np.sin(2 * np.pi * 220 * t) + .16 * np.sin(2 * np.pi * 440 * t))
        sf.write(video, audio, 22050)
        notes = basic.detect_raw(video, self.tuning, 22, self.root)
        self.assertTrue(any(n["pitch"] == 57 and n["kept"] for n in notes))
        self.assertTrue(any(n["pitch"] == 69 and not n["kept"] for n in notes))
        with patch.object(basic.subprocess, "run", side_effect=AssertionError("expected cached detection")):
            self.assertEqual(basic.detect_raw(video, self.tuning, 22, self.root), notes)

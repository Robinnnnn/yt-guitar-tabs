from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import guitarpro
from guitarpro import models as gp
import pretty_midi
from engine.export_tab import write_outputs


class GuitarEffectsTests(unittest.TestCase):
    def test_octave_harmonic_and_ascending_slide(self):
        events = [
            dict(time=0, notes=[dict(start=0, end=.15, string=1, fret=4, slide_to_fret=5, pitch=68, velocity=75)]),
            dict(time=.15, notes=[dict(start=.15, end=.5, string=1, fret=5, pitch=69, velocity=70)]),
            dict(time=.5, notes=[dict(start=.5, end=1, string=1, fret=7, harmonic_touch_fret=19, pitch=83, velocity=67)]),
        ]
        with TemporaryDirectory() as root:
            out = Path(root)
            write_outputs(out, "Test", "Guitar", "", events, [64,59,55,50,45,40], 0, 22)
            tab = (out / "tab.txt").read_text()
            self.assertIn("7<19>", tab)
            self.assertIn("4/", tab)
            track = guitarpro.parse(out / "tab.gp5").tracks[0]
            notes = [n for m in track.measures for b in m.voices[0].beats
                     for n in b.notes if n.type == gp.NoteType.normal]
            self.assertEqual(notes[0].effect.slides, [gp.SlideType.legatoSlideTo])
            self.assertEqual(notes[-1].value, 7)
            self.assertEqual(notes[-1].effect.harmonic.octave, gp.Octave.ottava)
            midi = pretty_midi.PrettyMIDI(str(out / "performance.mid"))
            self.assertEqual([n.pitch for n in midi.instruments[0].notes], [68, 69, 83])

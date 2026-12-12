from unittest import TestCase
from candidates import landing_rise, movements, RATE


def grip(time, frets):
    return {"time": time, "notes": [
        {"string": string, "fret": fret, "pitch": 59 - 5 * string + fret, "start": time, "end": time + .18}
        for string, fret in enumerate(frets, 1)]}


class SlideTests(TestCase):
    def test_both_directions_without_technique_tags(self):
        events = [grip(0, [5, 5, 5, 5]), grip(.10, [6, 6, 6, 6]), grip(.28, [4, 4])]
        up, down = movements(events)
        self.assertEqual(up["step"], 1)
        self.assertEqual(len(up["fretsByString"]), 4)
        self.assertEqual(down["fretsByString"], {1: [6, 4], 2: [6, 4]})

    def test_open_released_and_diverging_notes_do_not_form_a_slide(self):
        first = grip(0, [0, 5, 5])
        for other in [grip(.2, [1, 6, 4]), grip(.24, [1, 6, 6]), grip(.1, [1, 5, 5])]:
            self.assertFalse(list(movements([first, other])))

    def test_landing_measure_excludes_first_attack_and_reports_no_signal(self):
        block = RATE // 10
        quiet = [0.] * block
        ringing = [.1] * block
        self.assertIsNone(landing_rise(quiet * 4, .1, .15))
        self.assertEqual(landing_rise(quiet + ringing * 3, .1, .15), 0)
        self.assertGreater(landing_rise(quiet + ringing + [.8] * block, .1, .2), 6)

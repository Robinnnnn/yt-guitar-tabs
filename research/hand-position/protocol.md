# Automatic hand position on frozen guitar fingerings

Use all attack groups in five existing benchmark excerpts. The Palm Bay sweep (0–4 s) and vibrato repeat the earlier two-take calibration experiment. RWG alternate picking supplies high-register notes. Sky Guitar's cropped Romance lesson supplies open strings, and the Nocturne excerpt at 20–28 s crosses a documented camera cut. Source/reference familiarity makes this a retrospective comparison. Select the windows by recording condition before generating the new results.

Reproduce the released audio mapping from frozen detections. Keep its note onsets, pitches, exported ends, tuning, capo and at most three candidate grips per group. Only performance imagery and attack time enter visual estimation. The lesson uses the archived performance-only crop. Neither arm receives a human fret grid, fret labels or score. Run the automatic ruler and MediaPipe separately from Gemini Decisions 1. Each arm returns an integer interval relative to the capo, or abstains. Do not combine the arms or transfer estimates across a cut.

## How a range can change the tab

Run the released sequence mapper again with the frozen groups and the same shift, stretch, ringing and beam-search logic. Both visual arms use the same added local cost. Open strings contribute zero. A stopped note inside the inclusive range contributes −0.48. Outside, it contributes +0.48 per fret of distance to the nearest range edge, up to four frets. Average the contributions across all attacked notes in a grip. The unit is the mapper's existing cost of a one-fret hand shift. Fix this weight before observing the new estimates or scores.

Always offer the baseline grip. Admit a frozen alternative only if its visual cost is strictly lower than the baseline grip's visual cost. This pins unknown groups and ties to the released position and lets the mapper weigh any surviving improvement against the rest of the phrase. Preserve frozen note durations. If the proposed path creates any same-string overlap, lock the changed groups involved to their original grips and repeat until the path is playable. Preserve the audio-only path before and after any excerpt where context is available.

## Scoring

After freezing the three outputs, join to the existing reference by one-to-one same-pitch onset alignment within 60 ms. Count exact string/fret, gains and losses versus the audio-only result, annotated positions missing from all offered grips, and correct reference opens spoiled. Report coverage over all attack groups plus exact matches and changes on the aligned notes receiving a range. Keep unaligned changes separate. Record local wall time, provider receipts and incomplete charges. The primary endpoint is the change in matches on all aligned notes. No new human labels, parameter tuning on the scores or production exports are part of the comparison.

# Which video model can locate the guitarist’s hand?

Gemini Decision 1 was the least expensive and most useful of the four models on the electric phrase. None improved the final tab under the same rules for adopting a change. The two HeyGen models made it worse.

## Same question, same clips

We used the existing [electric sweep and classical guitar benchmarks](selective-review.md#paid-comparison-on-two-performances). These are two short excerpts by different players: an 11-second MagCIL sweep and a 15-second Sky Guitar performance of Romance de Amor. Each model received identical muted clips with a green border marking the attack. The classical clip had all instructional notation cropped out. We supplied the same candidate positions in the same order and asked: “Which candidate fret is closest to the fretting hand at the marked instant?” The model could answer “unclear.” No model saw the audio mapper’s preferred answer, the reference tab, or the other models’ replies. No person marked the frets for the models.

We tested every single-note attack with multiple frozen fingering choices: 66 electric and 29 classical. We compared the final tabs across all 93 detected notes aligned within 60 ms to the performers’ authored scores, including 15 aligned notes outside the single-note test. The audio mapper alone matched 28/57 electric positions and 34/36 classical ones. These references specify intended strings and frets; some individual contacts are obscured in the footage.

| Model | Matches gained / lost vs audio | Electric matches / 57 | Classical matches / 36 | Answered unclear / 95 | Cost for 95 clips | Cost per clip |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gemini Decision 1 | 0 / 0 | 28 | 34 | 1 | $0.00404230 | $0.00004255 |
| Clef Omni | 0 / 0 | 28 | 34 | 0 | $0.01568130 | $0.00016507 |
| HeyGen Decision 1 | 0 / 5 | 23 | 34 | 0 | $0.02019570 | $0.00021259 |
| HeyGen Decision 1 Turbo | 0 / 8 | 20 | 34 | 0 | $0.01298295 | $0.00013666 |

Each proposed change needed a top probability of at least 50%, a lead of at least 10 percentage points and an available string. A hand-location vote alone could not switch to or away from an open string. Clef passed no changes; Gemini changed four placements, only one of which aligned to the reference and it remained wrong. HeyGen changed seven placements, and Turbo changed ten. For all four, every adopted change was on the electric excerpt. Per-request median elapsed times in this parallel run were 0.85 s (Gemini), 0.62 s (Clef), 1.68 s (HeyGen), and 1.71 s (Turbo).

## Why the vote and the export differ

On the sweep, Gemini’s top choice matched the score on 42/53 aligned attacks where it named a position. Clef matched 26/54 and both HeyGen models matched 22/54. The prompt asks about hand location. An open string can sound anywhere, making the raw location answer an especially poor guide to the sounding string on the classical excerpt.

There were 12 electric attacks where the baseline was wrong, both placements were fretted and the reference was available among the choices. Gemini preferred the reference on 11. Nine changes conflicted with a string the mapper believed was ringing and two fell below the confidence threshold. The classical clip had zero comparable opportunities. The 11/12 figure describes this subset of baseline errors only.

At 2.103 s in the sweep, Gemini preferred fourth string, fret 7 for A3 (84.2%), agreeing with the score. The existing tab used third string, fret 2. The change would overlap the previous F♯3 on the fourth string by 58 ms. Gemini had also preferred the score’s fifth-string position for that previous note, but with only 42.7%. This is a concrete case for testing whether choosing the two positions together can preserve ringing notes and recover both correct positions. It does not establish that loosening a threshold improves other passages.

## What happens when there is no picture?

We blanked four evenly spaced cases per recording and repeated the same prompts. Gemini answered “unclear” on 8/8, Clef on 7/8, and each HeyGen model on 2/8. Neither HeyGen model ever chose “unclear” on the 95 real clips. A model willing to name a fret on a completely black clip is a poor basis for an automatic edit.

All 412 charges were matched to unique provider generation receipts. The 380 performance requests cost $0.05290225, the 32 black controls cost $0.00423038, and total inference cost was **$0.05713263**, excluding local compute. The experiment used previously studied excerpts, single-note alternatives, and one prompt and response per model per clip. More players, camera angles and chords are needed before generalizing. [Per-note results](video-decision-cases.csv)

[Follow-up: choosing neighboring fingerings together](joint-fingerings/README.md)

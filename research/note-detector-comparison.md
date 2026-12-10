# Which note detector makes a better guitar tab?

**GAPS is the strongest candidate for detecting notes in acoustic guitar recordings.** It removed every extra note in the classical excerpt and recovered thousands of annotated notes on microphone recordings. On six direct-input electric recordings it reduced extras from 110 to 62. In a separate fast sweep, only three of the 12 newly recovered pitches landed on the written string.

We tested GAPS, FretNet and MuScriptor against the Basic Pitch pipeline used by the app. The models used audio, and we supplied MuScriptor with the instrument family. After detection we measured what happened when the same released mapper chose strings and frets. The experiment incurred **$0 in paid inference**. The models ran locally or through public demos. Production server costs were outside the experiment.

## Notes recovered from microphone recordings

A hit is one annotated note paired with a detection of the same pitch within 60 milliseconds. Each detection can match once. Pairing maximizes the number of matches, then minimizes total onset error. An octave pair is two reference notes on different strings, 12 semitones apart, starting within 60 ms of each other. An extra is a detection with no matching annotation. F1 combines the share of real notes recovered and the share of detections that were correct. All scores below are pooled across notes.

**160 GuitarSet recordings, four guitarists, 25,454 annotated notes**

| Detector | Hits | Missed | Extras | F1 |
| --- | ---: | ---: | ---: | ---: |
| Released Basic Pitch | 18,545 | 6,909 | 3,533 | 78.0% |
| GAPS | 23,200 | 2,254 | 2,657 | 90.4% |
| Basic Pitch before the app filter | 21,484 | 3,970 | 12,808 | 71.9% |

GAPS recovered 4,952 attacks that the release missed and lost 297 that the release caught. Its F1 improved on 154 of 160 recordings. For solo playing, F1 was 93.3% with GAPS and 88.6% with the release. For chord accompaniment, the figures were 89.4% and 74.0%. GAPS found both notes of 1,556 of 1,822 annotated octave pairs. The release found 633, and Basic Pitch before the application filter found 1,335.

**20 more GuitarSet recordings, the performer held out by FretNet, 4,306 annotated notes**

| Detector | Hits | Missed | Extras | F1 |
| --- | ---: | ---: | ---: | ---: |
| Released Basic Pitch | 2,738 | 1,568 | 525 | 72.3% |
| GAPS | 3,907 | 399 | 400 | 90.7% |
| FretNet, author decoder | 1,522 | 2,784 | 154 | 50.9% |
| FretNet, frame transitions | 2,281 | 2,025 | 1,826 | 54.2% |

**How many notes made it to the right string and fret?** With the identical mapper, the release placed 11,220 of 25,454 annotated notes correctly on the 160 recordings. GAPS placed 15,656. On the separate performer, those numbers were 1,966 and 3,302 of 4,306. Across the 160 recordings GAPS gained 5,228 correct positions and lost 792. FretNet also predicts strings itself. Its two decoders got 1,324 and 1,900 positions right on that performer.

FretNet’s checkpoint trained on three of the four guitarists in the 160-recording set and used the fourth for validation. Only the separate 20 recordings test an unseen FretNet player. GAPS’s paper describes multiple training recipes, and the published checkpoint has no recording-level training manifest. Its metadata lists numeric segment indices without recording identities. We use independent recordings to check how the results transfer. [GAPS training and evaluation](https://arxiv.org/html/2408.08653v1)

## Two clips with written tabs

| Clip | Released Basic Pitch | GAPS |
| --- | --- | --- |
| *Romance de Amor*, 36 written notes | 36 hits, 18 extras, 34 correct positions | 36 hits, 0 extras, 36 correct positions |
| Electric sweep, 72 identifiable score notes | 57 hits, 28 correct positions | 68 hits, 27 correct positions |

GAPS recovered 12 pitches and lost one on the sweep. Only three of the 12 recovered pitches landed on the written string. The score alignment covers selected notes, so it cannot establish the number of extras in this clip. The references here describe written positions. The player can use another string for the same pitch. [Romance performance and tab](https://www.youtube.com/watch?v=GA4mMvBHTAc&t=113s) · [Electric exercise and score](https://zenodo.org/records/10075352)

![Two aligned note plots for Romance de Amor. Both detectors recovered the 36 written notes. The release added 18 unmatched notes and GAPS added none.](romance-note-starts.png)

**A correct start can still have a wrong ending.** On three written bass notes lasting about 4.2–4.3 seconds each, the released tab sustained them for 1.35, 2.24 and 2.31 seconds. The GAPS tab sustained them for 4.21, 3.19 and 0.44 seconds. The fourth bar extends past the clip boundary and was excluded.

Across the 160 GuitarSet recordings, both detectors matched the same 4,343 low-register notes (MIDI 40–52). Their mean absolute duration error before mapping was 137 ms for the release and 71 ms for GAPS. On the 291 shared bass notes lasting at least one second, it was 472 ms and 173 ms. These errors use GuitarSet's estimated offsets. The Romance comparison uses the sustain written in the score.

## Independent electric recordings

We evaluated six excerpts from one musician recorded through a dry direct input, with 833 MIDI notes from a per-string pickup. This collection was published after the GAPS and FretNet papers. It supplies an independent instrument, player and capture setup. The pickup itself can generate transients and timing errors. [Guitar-TECHS data and attribution](https://zenodo.org/records/14963133)

| Detector | Hits | Missed | Extras | F1 |
| --- | ---: | ---: | ---: | ---: |
| Released Basic Pitch | 607 | 226 | 110 | 78.3% |
| GAPS | 605 | 228 | 62 | 80.7% |
| FretNet, author decoder | 93 | 740 | 11 | 19.9% |
| FretNet, frame transitions | 444 | 389 | 770 | 43.4% |
| MuScriptor official demo, size undisclosed | 564 | 269 | 116 | 74.6% |

GAPS recovered 50 notes and lost 52 relative to the release. Both detectors recovered three of the five annotated octave pairs. The pickup clock ran roughly 30–36 ms behind the audio. Widening the comparison to 100 ms still favored GAPS on F1 (83.6% versus 79.9%), as did applying an offset measured from the waveform (83.2% versus 79.1%).

On exact string and fret, GAPS placed **385 of 832** eligible notes correctly, up from **340** for the release. It gained 89 correct positions and lost 44. Five clips improved, although one supplied 39 of the 45 net gains and another lost 19. One pickup label called for fret 24 and fell outside the mapper’s 22-fret range. All methods missed that attack. FretNet placed 59 notes correctly with its onset decoder and 277 with frame transitions.

## MuScriptor on the same recordings

We requested ten public bossa nova recordings, paired solo and accompaniment takes. The official demo returns timed note events and does not identify its checkpoint size. A separate public host explicitly loads MuScriptor Small. Three Small runs completed. Two MIDI files showed the unshifted 120 BPM placeholder used by the exporter, and every note endpoint agreed with the model’s 10 ms clock within MIDI tick rounding. The third had a beat adjustment with an unreported timing shift, and the next request reached the public GPU quota. The two usable Small takes share a player, progression and tempo.

| Recordings | Detector | Hits | Extras | F1 |
| --- | --- | ---: | ---: | ---: |
| 10 takes, 1,394 reference notes | Released Basic Pitch | 1,126 | 147 | 84.4% |
| 10 takes, 1,394 reference notes | GAPS | 1,323 | 87 | 94.4% |
| 10 takes, 1,394 reference notes | MuScriptor official demo, size undisclosed | 1,257 | 244 | 86.8% |
| 2 takes, 204 reference notes | Released Basic Pitch | 168 | 37 | 82.2% |
| 2 takes, 204 reference notes | GAPS | 189 | 9 | 94.0% |
| 2 takes, 204 reference notes | MuScriptor Small | 170 | 32 | 83.7% |

Small gained 13 reference notes and lost 11 on its two tracks. The official demo gained 183 and lost 52 on ten tracks, while adding 97 more unmatched detections than the release. On the six electric recordings, the same official demo with clean-electric conditioning missed 43 more notes than the release, added six more extras and placed 316 of 832 eligible notes on the correct string and fret. The Small sample is too narrow to establish transfer. The published Small weights have noncommercial terms. [Official demo](https://muscriptor.kyutai.org/) · [Named Small inference host](https://huggingface.co/spaces/teamup-tech/MuScriptor/blob/3e602ad4af3783ab65c185b12021b5efb8231f01/app.py) · [Small model card](https://huggingface.co/MuScriptor/muscriptor-small)

## What to try in the app

Keep the current public tabs as the baseline. Compare GAPS and Basic Pitch side by side on more independently labeled acoustic and electric players. Record pitch, string/fret and duration separately. For the sweep, the next useful test is to hold the 68 recovered pitches fixed and measure whether a fretboard-position cue can put more of them on the written strings. A request for another fingering review cannot recover a pitch absent from every candidate.

The ablation explains why disabling the release’s pluck filter wholesale is risky. On the 160 recordings it would recover 2,939 notes at the cost of 9,275 additional unmatched detections. Of the 4,952 attacks GAPS recovered over the release, 2,690 already had a matching unfiltered Basic Pitch detection and 2,262 did not. Removing the filter on the six electric takes recovered 23 notes and added 656 unmatched detections.

Two simple ways of combining detector outputs also trailed GAPS alone. On the 160 recordings, adding every released detection without a GAPS counterpart recovered 264 additional reference notes and added 2,444 extras, reducing F1 from 90.4% to 86.9%. Requiring both detectors to agree reduced extras to 1,091 and kept 18,279 hits, for 81.6% F1. On the six electric takes, GAPS alone scored 80.7%, the combined list scored 78.8% and agreement alone scored 78.0%. Both rules paired equal pitches within 60 milliseconds and used GAPS timing for shared notes.

## Reproduction notes

- The baseline uses the released Basic Pitch 0.4.0 ONNX path with the application’s pluck filtering. The prefilter control keeps the same audio and decoder thresholds. [Released implementation](https://github.com/Robinnnnn/yt-guitar-tabs/blob/aa9824e07de385fd07df96a3b1e4782024686994/runner/engine/transcribe.py)
- GAPS uses the published 12,200-iteration checkpoint, mono 16 kHz audio and the author decoder with onset/offset/frame thresholds of 0.3/0.3/0.1. Mapping uses the same standard tuning, 22-fret limit and same-string sustain rules as the release. [GAPS checkpoint](https://huggingface.co/xavriley/midi-transcription-models/blob/b7bec65a2b860aca72856b0feef58b5df407b777/guitar-gaps-paper-version-12200_iterations.pth) · [Decoder](https://github.com/xavriley/piano_transcription_inference/tree/7568dc7f78b625e40cf9776e2806d164006610e3) · [Paper](https://arxiv.org/abs/2408.08653)
- FretNet uses the authors’ fold-0 checkpoint with their onset decoder. The second run decodes pitch activity transitions from the same network. The author example reproduced identical notes, times and strings on its published example recording. [Checkpoint](https://github.com/cwitkowitz/guitar-transcription-continuous/issues/1#issuecomment-1680501895) · [Author inference code](https://github.com/cwitkowitz/guitar-transcription-continuous/blob/d481054f54184374c04b1cc27a487dc35c87f353/examples/inference.py)
- GuitarSet references come from individual strings, while detectors hear the mono microphone. The matching range is MIDI 40–86. GuitarSet annotations and pickup MIDI are measurements with known limitations. [GuitarSet data and attribution](https://zenodo.org/records/3371780)

[Per-recording results](note-detector-recordings.csv) · [Earlier filter experiment](note-detection.md)

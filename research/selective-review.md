# When does another video review improve the tab?

On two guitar performances, reducing secondary video reviews from **79 to 10** cut the combined model bill from **$0.37657 to $0.07460**. The exports agreed on all **126 detected notes**. Neither review policy improved on the audio mapper for the 93 notes we could align to the performers’ authored scores. On the electric take, eight of the omitted opinions correctly identified a fingering the exporter had missed.

![Released guitar transcription pipeline and experimental fret ruler and review routing](transcription-flow.svg)

## Paid comparison on two performances

| Recording | GLM calls, selective / full | Selective cost | Full cost | Authored string and fret matched by both |
| --- | ---: | ---: | ---: | ---: |
| Electric sweep, 11.13 s | 5 / 48 | $0.021490 | $0.189630 | 28 / 57 |
| Nylon-string Romance de Amor, 15 s | 5 / 31 | $0.053106 | $0.186941 | 34 / 36 |

Each price includes Gemini Decisions 1 and GLM 5.3 Flash. We froze the audio detections, candidate fingerings, review rule and references before inference. Gemini reviewed every note group in both runs, costing $0.002463 for 69 electric groups and $0.001362 for 37 classical groups. The selective policy asked GLM to review disputes eligible to change the tab, plus the opening and passage spot checks. We then requested the remaining opinions eligible under the released full policy. The prompts, candidate generator and exporter were the released versions, run locally for the experiment.

Both arms reused the same responses wherever their requests overlapped. The entire paired experiment cost **$0.376570644** across **185 unique provider receipts**. Selective reviews accounted for $0.074596102, an 80.2% reduction on these clips. Local compute is excluded. Neither arm gained or lost an accurate placement relative to the audio mapper on the aligned notes, so the cost per additional correct placement is undefined.

## Where the errors entered

**Classical guitar.** We hid the source’s on-screen score and diagrams from both models before inference. All 36 written notes aligned to detected pitches within 40 ms, including 27 open-string notes. The audio detector also returned **18 extra notes**. On two downbeats both video reviewers agreed to move one of those extra notes from open B to D-string fret 9. The 26 additional GLM reviews returned 13 usable opinions and identified zero correct alternatives on fully labeled groups where the export was wrong. Three complete low-E notes were exported at 1.35–2.31 s against written spans of 4.23–4.30 s. Those spans document how long the player intended to hold the bass. [Performance with synchronized tablature](https://www.youtube.com/watch?v=GA4mMvBHTAc&t=113s)

**Electric guitar.** Of 84 written attacks, 57 paired unambiguously with a detected pitch within 60 ms. The reference was the exercise’s authored tab aligned to the played audio. The video confirmed the hand register on both recordings, though some individual contacts were obscured. Neither guitar had per-string sensor labels. [Performance and score dataset](https://zenodo.org/records/10075352)

Six of the 29 missed fingerings were absent from every candidate the reviewer saw. On eight more, Gemini preferred a different option or abstained. It selected the reference position on another eleven, but the vote fell below the threshold for changing the tab. Three proposed changes conflicted with a ringing string. Only one remaining position had a correct primary vote eligible for adoption. The secondary review did not confirm that change.

The 43 additional full-review calls returned 32 usable opinions. Of 26 with complete reference labels, twelve matched the authored shape. Eight correctly favored a different shape from the one exported. Someone inspecting an ambiguous passage would lose those judgments in selective mode.

A separate replay tested a previously specified lower threshold. It recovered one high E played on the G string at fret 9, taking accuracy to 29/57 with zero lost matches on this clip. On the classical recording the same rule spoiled an open G, moving it to D-string fret 5. The two new clips together gained one match and lost one. On three full arrangements, the same thresholds gained 15 matches and lost eleven. Those full-track comparisons measure agreement with the published arrangements. The released adoption thresholds remain in place.

## How the cost result transfers

| Archived evidence | GLM answers retained | Actual charges on omitted answers | Export in replay |
| --- | ---: | ---: | --- |
| Two completely reviewed 15-second previews | 9 of 37 | $0.109482 of $0.168876 | All 90 positions identical |
| Three allowance-limited full tracks | 89 of 720 | $4.471350 of $5.083623 | All 1,853 positions and 27 adopted corrections identical |

On the two previews, 64.8% of secondary charges were attached to calls that selective review would omit. Each preview had one unpriced primary attempt. On the full tracks a newly routed job could reach 29 additional attacks without archived answers. These historical receipts support a replay estimate. The two short comparisons above ran both arms prospectively.

## Can the footage place the hand?

The experimental ruler finds the nut and fret wires across several frames within a camera shot. Across nine clips, it appeared on **10 of 68** sampled frames. Of **83** visible landmarks counted manually, **38** received a number. All 38 matched, across three camera setups. It still withheld guides on clear fretboards. Cross-neck drift reached 19.5 pixels at 960-pixel frame width, which makes exact string contact uncertain.

- A compiled search returned identical geometry across seven clips and shortened local runtime from 70.3 to 17.2 seconds. Adding 576 image crops recovered no extra target frames. A separate search guided by detected hands also recovered none.
- Three shot-level GLM anchor requests cost $0.010539. On one hard angle the model located the nut, but its fret spacing was wrong on all twelve numbered-wire checks. Local image verification withheld the guide.
- One GLM hand-range estimate on another electric take cost $0.014768 and raised exact placements from 3/21 to 5/21. Five target fingerings were missing from the original choices. Adding those options on this development take led to just one further correct selection. On two additional takes, the existing options already covered all 20 aligned targets. A local selector supplied with one manually calibrated image per take improved 9/20 to 12/20, with no losses. Only 20 of 41 written attacks aligned to detected notes. [Guitar style dataset](https://zenodo.org/records/10075352)
- On five further take IDs from an independent still-image dataset, one manually calibrated photo per setup registered onto all ten target photos. Fingertip tracking gave the exact fret for 22/28 annotated pressed fingers, missed one by a fret and abstained on five. Nine of twelve **unpressed** fingers also projected into playable fret cells. A hand location helps establish a candidate while the audio supplies independent evidence that a note sounded. [Guitar Transcription Dataset](https://www.kaggle.com/datasets/jacksonlightfoot/guitar-transcription-dataset)

## Next experiment

Start upstream of fingering review. Freeze a new set of sensor-labeled guitar recordings with open bass, upper harmonics and simultaneous melody notes. Compare the current detector with a filter that flags likely harmonic duplicates. Count how many extra events disappear and how many real attacks are lost, including true octave chords. Check held-note durations separately. Then test the surviving notes on video with camera changes and report whether the ruler adds a previously missing correct option.

Selective second review remains an experimental cost option. The normal generator keeps the released review and export rules. The two paid comparisons and the separate shot-level model experiments cost **$0.401878** in total inference.

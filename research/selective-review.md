# When does another video review improve the tab?

On an 11.13-second electric guitar performance, five secondary reviews produced the same 72 exported notes as 48 reviews. Model charges fell from **$0.18963 to $0.02149**. Both outputs matched the authored string and fret on **28 of 57** attacks we could align. Spending more bought the viewer additional opinions, including eight correct alternatives the exporter passed over.

![Current guitar transcription pipeline and two experiments: a fret ruler and selective secondary review](transcription-flow.svg)

## A paid comparison on one performance

We froze the audio detections, playable fingerings and review rule before requesting any model decisions. Both arms used the same 69 Gemini Decisions 1 responses. The selective arm ran first. It sent GLM 5.3 Flash the disputes that could change the score under the current vote and ringing-string rules, plus the eligible opening and a spot check for each otherwise unsampled pair of eligible passages. We then requested the remaining full-review opinions, reusing every shared response.

| | Selective | Full |
| --- | ---: | ---: |
| Gemini Decisions 1 | $0.002463 | $0.002463 |
| GLM 5.3 Flash | 5 calls · $0.019027 | 48 calls · $0.187167 |
| **Total model charges** | **$0.021490** | **$0.189630** |
| Correct placements gained / lost relative to the audio mapper | 0 / 0 | 0 / 0 |

All 117 unique receipts reconciled to the provider’s generation records. The full run includes the selective run. Its **$0.189630** is the entire paired experiment’s inference spend. Local compute is excluded. With zero additional correct placements, cost per additional correct placement is undefined.

Of 84 written attacks, 57 paired unambiguously with a detected pitch within 60 ms under our matching rule. The reference was the exercise’s authored tab aligned to the played audio. The video supported the hand register, although some individual contacts were obscured. Both arms used the released model prompts, candidate generator and exporter with research-local orchestration. [Performance and score dataset](https://zenodo.org/records/10075352)

## Where the errors entered

Six of the 29 missed fingerings were absent from every candidate the reviewer saw. On eight more, Gemini preferred a different option or abstained. It selected the reference position on another eleven, but the vote fell below the threshold for changing the tab. Three proposed changes conflicted with a ringing string. Only one remaining position had a correct primary vote eligible for adoption. The secondary review did not confirm that change.

The 43 additional full-review calls returned 32 usable opinions. Of 26 with complete reference labels, twelve matched the authored shape. Eight correctly favored a different shape from the one exported. Someone inspecting an ambiguous passage would lose those judgments in selective mode.

A separate replay tested a previously specified lower threshold. It recovered one high E played on the G string at fret 9, taking accuracy to 29/57 with zero lost matches on this clip. On three full arrangements, the same thresholds gained 15 matches and lost eleven. Those full-track comparisons measure agreement with the published arrangements. The released adoption thresholds remain in place.

## How the cost result transfers

| Archived evidence | GLM answers retained | Actual charges on omitted answers | Export in replay |
| --- | ---: | ---: | --- |
| Two completely reviewed 15-second previews | 9 of 37 | $0.109482 of $0.168876 | All 90 positions identical |
| Three allowance-limited full tracks | 89 of 720 | $4.471350 of $5.083623 | All 1,853 positions and 27 adopted corrections identical |

On the two previews, 64.8% of secondary charges were attached to calls that selective review would omit. Each preview had one unpriced primary attempt. On the full tracks a newly routed job could reach 29 additional attacks without archived answers. These historical receipts support a replay estimate. Only the 11.13-second test above ran both arms prospectively.

## Can the footage place the hand?

The experimental ruler finds the nut and fret wires across several frames within a camera shot. Across nine clips, it appeared on **10 of 68** sampled frames. Of **83** visible landmarks counted manually, **38** received a number. All 38 matched, across three camera setups. It still withheld guides on clear fretboards. Cross-neck drift reached 19.5 pixels at 960-pixel frame width, which makes exact string contact uncertain.

- A compiled search returned identical geometry across seven clips and shortened local runtime from 70.3 to 17.2 seconds. Adding 576 image crops recovered no extra target frames. A separate search guided by detected hands also recovered none.
- Three shot-level GLM anchor requests cost $0.010539. On one hard angle the model located the nut, but its fret spacing was wrong on all twelve numbered-wire checks. Local image verification withheld the guide.
- One GLM hand-range estimate on another electric take cost $0.014768 and raised exact placements from 3/21 to 5/21. Five target fingerings were missing from the original choices. Adding those options on this development take led to just one further correct selection. On two additional takes, the existing options already covered all 20 aligned targets. A local selector supplied with one manually calibrated image per take improved 9/20 to 12/20, with no losses. Only 20 of 41 written attacks aligned to detected notes. [Guitar style dataset](https://zenodo.org/records/10075352)
- On five further take IDs from an independent still-image dataset, one manually calibrated photo per setup registered onto all ten target photos. Fingertip tracking gave the exact fret for 22/28 annotated pressed fingers, missed one by a fret and abstained on five. Nine of twelve **unpressed** fingers also projected into playable fret cells. A hand location helps establish a candidate while the audio supplies independent evidence that a note sounded. [Guitar Transcription Dataset](https://www.kaggle.com/datasets/jacksonlightfoot/guitar-transcription-dataset)

The strongest next test for selective review is a new performer with several eligible corrections, sustained notes and open strings. Measure gains and losses against the audio mapper, the cost per additional correct placement when there are gains, and the useful second opinions that disappear. A separate accuracy test should measure whether geometry supplies missing candidates on a new high-register phrase and whether the exporter actually selects them.

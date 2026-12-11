# Which guitar fingering should we keep?

A microphone can capture the same pitch from several strings. These experiments start with a fixed list of playable fingerings per attack. They measure the effect of changing what the visual reviewer sees or how much authority its answer has.

For measured costs and accuracy from a prospective paid run, see [When does another video review improve the tab?](selective-review.md)

For a whole-song test of missed notes, extra notes and octave errors, see [Can video review catch a wrong note?](whole-song-note-review.md)

For a head-to-head comparison of four video reviewers on identical clips, see [Which video model can locate the guitarist’s hand?](video-decision-models.md)

## Letting one reviewer change the tab

We replayed three completed transcriptions without additional inference. First we reconstructed the audio mapper's choices and replayed the released two-reviewer rule. This reproduced every shipped string and fret. We then allowed each available, usable GLM 5.3 Flash opinion to change the fingering without Gemini Decisions 1 approving it. Both runs used the same notes, offered shapes, GLM receipts, chronological processing, pitch validation and ringing-string check. Attacks with no GLM opinion kept the audio mapping. The release had already selected which attacks GLM reviewed, so this replay tests removing the approval step on those attacks. GLM coverage across an entire performance would require a separate trial.

| Performance | Notes aligned with the published arrangement | Same fingering, released rule | Same fingering, GLM alone | Gained | Lost |
| --- | ---: | ---: | ---: | ---: | ---: |
| I’ll Be Home for Christmas | 266 | 170 | 167 | 6 | 9 |
| Have Yourself a Merry Little Christmas | 553 | 382 | 381 | 18 | 19 |
| Nocturne, Op. 9 No. 2 | 968 | 796 | 769 | 34 | 61 |
| **Total** | **1,787** | **1,348** | **1,317** | **58** | **89** |

For the 222 notes played on open strings in the reference arrangement, the released rule agreed on 207 and the replay on 192. Notes were matched one-to-one by MIDI pitch and onset within 60 ms. These comparisons measure agreement with a previously published tab. Independent verification of the performed strings would be needed to measure accuracy.

## What happens when the second review is removed?

We compared three exports of the same detected notes against the app’s previously published tabs. The Gemini-only replay let Gemini Decisions 1 change a fingering with at least 50% of the vote, a lead of at least 10 percentage points, and the same pitch and ringing-string checks used by the two-reviewer rule. The current suggestion-only flow exports the audio mapper’s fingerings.

| Matching string and fret | Audio mapper | Gemini + GLM agreement | Gemini can apply a change |
| --- | ---: | ---: | ---: |
| I’ll Be Home for Christmas (266 aligned notes) | 167 | 170 | 181 |
| Have Yourself a Merry Little Christmas (553) | 383 | 382 | 388 |
| Nocturne (968) | 792 | 796 | 785 |
| **Total (1,787)** | **1,342** | **1,348** | **1,354** |

Requiring both reviewers added six matches over the audio mapper across the three songs. Letting Gemini apply changes added twelve over the mapper, but lost seven matches on Nocturne relative to the mapper. These counts measure agreement with the existing tab. All three exports used the same detected pitches and therefore shared any missing notes or octave errors.


## Cropping around the hand

An independent observer inspected two previously unused performances. We froze 13 attack times from audio, kept the released candidate options, and sent GLM the same three source frames per attack in two forms. One showed the whole camera view. The other showed a native-resolution crop centered on automatically detected fingertips. The observer recorded the visible fret range before seeing the predictions.

| Input | Answers naming a fingering | Within the observed fret range | Outside | Abstained | Invalid |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full frame | 6 | 4 | 2 | 7 | 0 |
| Hand crop | 5 | 0 | 5 | 7 | 1 |

The crop found a hand in every sampled frame. It could still leave out the nut, fret landmarks or picking hand. The observer could locate the hand region on all 13 attacks and verify the exact sounding string on none. One recording used a seven-string instrument, and the tuning of the oblique six-string recording was uncertain. Three attacks offered an open-string option. Neither arm chose one. Four black-image controls produced three abstentions and one invalid answer.

Applying every specific crop answer would have produced two ringing-string conflicts. Replaying the production primary-review and playability rules yielded zero changes in either arm. All 43 research receipts reconciled, totaling **$0.08693245**. The full frame remains part of the production review. [Six-string oblique view](https://youtu.be/umtYi-RtWZ8?t=12) · [Seven-string view with a camera cut](https://youtu.be/7a7-uTxzY6A?t=12)

## A hosted preview on a fresh recording

A 15-second preview of Bradford Werner’s Lágrima went through the ordinary public form. The hosted runner generated 53 notes, archived the score and all three exports, and reviewed all 35 attacks. The provider declined the initial video request, so Gemini Decisions 1 used three still frames per attack. GLM reviewed 15 groups and the final tab kept the audio mapping. The active runner stages took 11 minutes 56 seconds. The 50 priced responses totaled **$0.069388935**. The declined request had no receipt, so the all-in amount is unknown. This preview used a separate authorization from the comparative experiments. [Source performance](https://youtu.be/z_dbUL9T4Yg?t=15)

## Camera cuts and fret guides

Run `python3 scripts/detect-camera-cuts.py performance.mp4` with FFmpeg on the path. This checks the first video stream at its original frame rate and at most 320 pixels wide. The JSON lists the start of each shot in seconds. The first shot starts at zero. The default FFmpeg scene-change threshold of 10 found all three independently identified cuts in the first minute of the Nocturne, at 23.88, 32.40 and 45.52 seconds, with no additional detections. One local run took 0.64 seconds and made zero model calls. Gradual camera motion, dissolves and changes in lighting require separate checks. Use the cuts to reset a fretboard track, and establish fresh landmarks before numbering the frets in the new shot.

For a small test with known positions, we used the first nine consecutive attacks in an electric alternate-picking exercise. We fixed the sample before reading the positions. The exercise score specifies strings and frets, and its pitches and finger movements were checked against the same recorded take. All nine reference placements appeared among the three candidates. The two reviewers received identical images, pitches and choices. The audio mapper matched 3/9. Applying GLM alone with the usual pitch and ringing checks matched 2/9. The two-reviewer rule kept the original 3/9. Gemini Decisions 1’s top choice by itself matched 8/9. These nine attacks repeat three frets on two strings. The 18 research calls reported $0.02682. [Exercise release and license](https://zenodo.org/records/10075352)

We then added thin, unnumbered fret-wire lines to the same input images and kept the Decisions prompt fixed. A fret wrap hid the nut, so the detector withheld absolute fret numbers. Decisions matched 5/9 with the lines and 8/9 on the original frames. The additional nine responses cost $0.004113. All 27 research receipt IDs from this exercise matched independent provider generation records, totaling $0.030932726. On another recording the prototype mistook a clothing pattern for fret wires. We kept this overlay experimental.

## Numbered rulers and string motion

We sampled 34 frames at fixed intervals across three recordings. The automatic detector issued absolute fret numbers in one of 12 Nocturne frames, two of 11 Lágrima frames and zero of 11 Sor frames. At 0:09 in Lágrima, a wire count from the nut puts fret 12 at the neck-body joint. The detector labeled that wire 13 despite locating the nut. This is the coverage of the frame-by-frame detector. Tracking a verified ruler across a shot would be a separate test.

On the nine known Carvin attacks, we isolated the effect of a correctly initialized ruler. We counted 15 visible wires by hand, checked the count against inlays, and tracked them across the review images. Both arms received identical prompts, candidates and source pixels, with a 42-pixel margin above each view. We left it blank in the control and drew only numbered ticks there in the treatment.

| Exact string and fret across nine attacks | Blank margin | Numbered margin |
| --- | ---: | ---: |
| Gemini Decisions 1 first choice | 5 | 7 |
| GLM 5.3 Flash visually supported choice | 2 | 5 |
| Final tab after the released agreement and ringing rules | 3 | 3 |

At 1.15 seconds both marked reviewers picked the played position (second string, fret 7). Decisions assigned it about 41%, below the release’s 50% minimum, so the tab retained its original placement. In a separate earlier run on the original unpadded images Decisions scored 8/9. This matched experiment used one response per condition on one repeated exercise. The 36 calls reported $0.11370 in model charges.

We also tried detecting which electric-guitar string moved at each of nine attacks in the Carvin exercise. Two manually registered strips of the neck provided separate measurements. We measured changes in each string’s apparent width and sideways position around onset, subtracted shared movement, and allowed an answer only when the two regions agreed and exceeded their quiet-frame noise thresholds. It abstained on all nine at the original 1080p resolution. After downsampling to 720 pixels wide, it gave one answer, which was wrong. This sample has one performer, a fixed angle and a repeated phrase.

![One of the actual electric-guitar review inputs, with fret-wire numbers confined to the added top margin](electric-margin-ruler.png)

Image adapted from the Carvin alternate-picking take in the MagCIL guitar style dataset. Antonia Petrogianni, Theodoros Giannakopoulos, Christos Nikou and ellievak. Cropped views and a numbered margin were added. [Source release](https://zenodo.org/records/10075352) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Can the sound distinguish the string?

A local model learned string timbre from GuitarSet microphone recordings. A fixed split kept the test guitarists and progression families out of each fold’s training set. On 120 held-out recordings from six players, the audio mapper matched 9,014 of 15,147 onset-and-pitch matches on the correct string and fret. A pitch-only prior with the same ringing check matched 10,061. Adding timbre matched 11,140. Compared with the mapper, it gained 2,385 reference matches and lost 259. Correct open-string identifications fell from 1,015 to 976 of 1,048, while false open-string assignments fell from 994 to 453.

The improvement transferred unevenly. Applying the frozen ensemble to the three showcase recordings increased agreement with two published arrangements and decreased it on the Nocturne. In aggregate it matched 15 fewer positions than the released tab. The electric exercise also favored its pitch-only prior (9/9) over the timbre model (6/9). The release continues to use the existing mapper while this cue is evaluated across recording setups.

## Reproduce the six-recording audio benchmark

With the [runner’s Python dependencies](../runner/requirements.txt) and FFmpeg installed, run `python3 scripts/benchmark-guitarset.py DATASET results.json` on locally extracted GuitarSet microphone recordings and JAMS annotations. Add `--track RECORDING_STEM` for each recording in a fixed test set. The report counts reference notes, generated notes, one-to-one pitch and onset matches within 60 ms, and matches with the correct string and fret. It also checks whether the video model was offered the annotated fingering among its three options. The benchmark runs offline. [GuitarSet recordings, annotations and license](https://zenodo.org/records/3371780).

A six-player microphone sample had 959 annotated notes and 901 generated notes. Of the 781 pitch/onset matches, 508 landed on the annotated string and fret. At least one offered shape included that position for 769 notes. These counts cover the audio and candidate stages only. Reproduce the sample with these recording IDs.

```text
00_BN2-131-B_solo
01_Funk1-114-Ab_comp
02_Jazz2-110-Bb_solo
03_Rock3-117-Bb_comp
04_SS2-88-F_solo
05_Jazz2-110-Bb_comp
```

# Can Gemini see which guitar string was plucked?

**The picking-hand check fixed zero fingerings and introduced zero mistakes across seven guitarists.** We tested 169 single-note attacks in ten-second passages. Gemini saw the motion around 164 of them. It never identified a string confidently enough to change the tab. Five attacks at the edges of clips lacked the required frames.

The low-confidence answers also performed poorly. Of 148 tentative guesses, 81 could be paired with a reference note. Gemini named the reference string **8 times**. The existing tab already had the reference string **63 times** on those same 81 notes. We kept this picking-hand check out of the generator.

## What happened for each guitarist?

“Notes we could check” counts detections that matched a reference note in both pitch and timing. “Correct” means the exported tab named the same string and fret as that reference. The first tab already used sound and a fretting-hand estimate and protected open strings. Fixes and new mistakes below count only the effect of adding the picking-hand check.

| Guitarist | Notes we could check | Correct in first tab | Fixed by picking check | New mistakes | Correct in second tab |
|---|---:|---:|---:|---:|---:|
| Da Vynci | 10 | 0 | 0 | 0 | 0 |
| Isabel Gil Vera | 52 | 37 | 0 | 0 | 37 |
| Edson Lopes | 64 | 43 | 0 | 0 | 43 |
| Jim Falbo | 37 | 27 | 0 | 0 | 27 |
| Yuta Ueno | 15 | 15 | 0 | 0 | 15 |
| Kenneth Acoustic | 15 | 15 | 0 | 0 | 15 |
| VVXO Fingerstyle Tab | 3 | 2 | 0 | 0 | 2 |
| **Total** | **196** | **139** | **0** | **0** | **139** |

The four GAPS performances accounted for 163 checked notes. Both tabs matched the published arrangement on 107 notes. The three GuiFiR performances accounted for 33 checked notes. Both tabs matched the human annotations on 32 notes. Only three VVXO notes could be checked. Across all recordings, 330 notes were detected and 134 could not be paired with a reference. No unscored fingering changed either.

Sound alone matched 136 of the 196 checked positions. The fretting-hand check in the first tab fixed three positions on Isabel Gil Vera’s excerpt and introduced zero mistakes. Across the other six guitarists it added zero exact matches. Of 50 checked notes written on open strings, both tabs placed 45 correctly.

## How often could Gemini tell which string was picked?

“Uncertain guess” means a particular string ranked first but did not reach the confidence requirement. “Unclear” means Gemini explicitly chose that answer. The clip-edge column counts single notes for which two frames before and after the attack were unavailable. We kept the original tab in all three cases. Chords are listed separately because one string choice could not describe a whole chord.

| Guitarist | Single notes to check | Confident answers | Uncertain guesses | Answered “unclear” | Too close to clip edge | Chords skipped |
|---|---:|---:|---:|---:|---:|---:|
| Da Vynci | 7 | 0 | 6 | 1 | 0 | 2 |
| Isabel Gil Vera | 25 | 0 | 17 | 8 | 0 | 14 |
| Edson Lopes | 35 | 0 | 32 | 3 | 0 | 20 |
| Jim Falbo | 21 | 0 | 18 | 3 | 0 | 17 |
| Yuta Ueno | 22 | 0 | 19 | 1 | 2 | 4 |
| Kenneth Acoustic | 33 | 0 | 31 | 0 | 2 | 6 |
| VVXO Fingerstyle Tab | 26 | 0 | 25 | 0 | 1 | 4 |
| **Total** | **169** | **0** | **148** | **16** | **5** | **67** |

The strongest string guess had 32.82 percent probability. The rule required at least 50 percent. Of the 148 guesses, 135 named one of the two middle strings. On all five blank-image controls, Gemini answered “unclear.” The 164 real sequences reached the model successfully. No candidate was rejected for an impossible fret or a conflict with a ringing note because no string vote reached that stage.

## Actual costs and time

| Guitarist | First tab’s hand check | Additional picking check | Time for both checks, seconds |
|---|---:|---:|---:|
| Da Vynci | $0.0012726 | $0.0039326 | 7.17 |
| Isabel Gil Vera | $0.005655 | $0.0144950 | 17.43 |
| Edson Lopes | $0.007975 | $0.0202930 | 26.37 |
| Jim Falbo | $0.0053732 | $0.0117978 | 14.67 |
| Yuta Ueno | $0.0037388 | $0.0114260 | 30.43 |
| Kenneth Acoustic | $0.0056745 | $0.0179738 | 21.77 |
| VVXO Fingerstyle Tab | $0.0043140 | $0.0142825 | 16.58 |
| **Total on performances** | **$0.0340031** | **$0.0942007** | **134.40** |

The five blank controls added $0.0028725. Actual inference spend was **$0.1310763**, verified against all 405 itemized provider receipts. The 236 fretting-hand requests supplied 172 usable fret ranges. The 164 picking-hand requests took 57.69 seconds, the fretting-hand requests took 73.65 seconds and shared image preparation took 2.96 seconds. The combined wall time includes orchestration overhead and excludes control requests, download, note detection, exports and receipt lookup. The model was Gemini Decisions 1 through OpenRouter.

## How we checked the result

The seven people in this test are different guitarists. None appeared in our earlier five-excerpt comparison. Each passage lasts ten seconds. We used the same audio detections, tuning, note lengths and score-free video in both versions of the tab. We selected the passages and published the editing rule before collecting the new model answers. [Frozen protocol](protocol.md)

**First tab.** Basic Pitch identified the pitches and start times. The usual mapper proposed strings and frets. Gemini estimated the fretting hand’s location on the neck using one silent frame. The mapper could favor a nearby fretted position, while protecting open strings. Hand location alone could not move a note off an open string.

**Second tab.** At each single-note attack, Gemini Decisions 1 saw five consecutive silent frames in display order, with the attack in the middle. It saw the performance view and was asked to follow the picking hand. It received no pitch, candidate strings, previous tab or reference. A clear top answer needed at least 50 percent of the probability and a lead of at least 10 percentage points. If accepted, the detected pitch and open-string tuning determine the fret. A fret outside the instrument’s range or a conflict with a ringing note preserves the first tab’s position. We also kept the first tab on chords, missing frames and unclear answers. An answer can be confident and still pick the wrong string. [Exact prompt and implementation](pick.py)

**Four classical guitarists.** GAPS provides the source performance and a published arrangement aligned to it. We selected distinct guitarists in dataset order with good published timing alignment, standard tuning, exact matching data filenames and available performance footage. We took ten seconds starting at the whole second containing the first score synchronization point. The windows started at second 0 of Da Vynci’s *La Catedral (Andante Religioso)*, second 4 of Isabel Gil Vera’s *Adios Muchachos*, second 10 of Edson Lopes’s *La Vida Breve* and second 1 of Jim Falbo’s *Reboliço*. Da Vynci’s stage camera is distant and some frames show film titles without musical notation. Jim Falbo’s view shows the picking hand more closely. We estimated note times from the published bar sync points, then matched the MusicXML tab to the fine-aligned MIDI in time order at equal pitch. We withheld ambiguous positions when a different written fingering for the same pitch fell within 250 milliseconds of the MIDI attack. We used the MIDI time for the final comparison. We could attach an unambiguous written position to 221 of 225 reference notes. A performer can choose a different string from the published arrangement. [GAPS release, Xavier Riley et al.](https://zenodo.org/records/17152440)

**Three fingerstyle guitarists.** We used the complete ten-second held-out clips for Yuta Ueno’s *Cinnamon Girl*, Kenneth Acoustic’s *Death Bed* and VVXO’s *Too Good at Goodbyes*. The release identifies these excerpts as CinnamonGirl_2, DeathBed_2 and TooGoodAtGoodbyes_3, respectively. Fixed crops removed the instructional notation. Yuta’s view is dim and VVXO’s view is oblique with an early subscribe graphic. The GuiFiR authors manually transcribed string and fret at selected frames. The three clips provide 86 string positions, including 15 opens. These frame labels are approximate onset references. Yuta’s frame numbers exceed the delivered clip’s frame count; we reconstructed a 30-frame-per-second label clock and checked it against the audio. Kenneth’s bass string is tuned to F before capo 1. For VVXO, the on-screen graphic says capo 2, while the released annotations and recorded pitches support an effective three-semitone transposition. We used the sounding pitches and the annotated relative frets. The reason for the discrepancy is unknown. [GuiFiR release](https://github.com/kmu-ee-ailab/guifir_dataset) · [Subin An, Seungeun Chung, Minyoung Park and Soochahn Lee, IEEE Access](https://doi.org/10.1109/ACCESS.2026.3713562)

For scoring, each reference note could pair with one detection of the same pitch starting within 60 milliseconds. A fingering counted as correct when both the string and fret agreed. The references were kept separate until both tabs had been exported. We checked the ASCII tab positions against the scoring inputs, read the MIDI back to verify pitch and timing, and parsed the Guitar Pro file to verify the written strings and frets. Neither dataset in this test provided pickups measuring the six strings separately.

## Reproducing the workflow

Use the runner’s Python dependencies, FFmpeg and ffprobe. Provide performance-only audiovisual excerpts on a shared clock. The source JSON holds one object per excerpt in a top-level `songs` array. Give each object an `id`, `player`, `title`, absolute `video` path, `start` of zero, `end` equal to the clip length, effective open MIDI pitches in `tuning` from thinnest to thickest, `capo` and maximum relative fret in `frets`. Keep the reference file separate. It contains `songs` keyed by excerpt ID, each with a list of notes specifying `start`, `pitch`, `string` and `fret`.

```sh
python prepare.py sources.json frozen
python pick.py frozen/manifest.json --output decisions
python pick.py frozen/manifest.json --output decisions --mode controls
python pick.py frozen/manifest.json --output decisions --mode verify
python pick.py frozen/manifest.json --output decisions --mode audit
python compare.py frozen/manifest.json decisions/predictions.json results
python score.py frozen/manifest.json references.json results/outputs.json results
```

New visual decisions use the OpenRouter API and incur provider charges. Replay and scoring use local saved responses. The public report includes aggregate measurements and the research code. The source projects distribute the recordings and annotations under their respective terms.

# Does the fretting hand improve the exported tab?

Gemini Decisions 1 added **four exact string/fret matches** across five excerpts from three player setups. The audio mapper matched 54 of 101 aligned notes and the Gemini-assisted mapper matched 58. All six gains came from one high-register electric exercise. Both losses came from open strings in a classical lesson. The automatic MediaPipe and fretboard tracker also matched 54/101. It gave a range on just seven attacks.

On the **same two Palm Bay excerpts** where hand-marking the fretboard once per take had helped, both automatic versions finished at **9/20**, the audio-only score. The earlier calibrated selector scored 12/20. Its selection rule also differed, so the gap cannot be attributed entirely to calibration. These results do not support enabling automatic hand-position edits across players and camera angles. [Earlier experiment](../selective-review.md#can-the-footage-place-the-hand)

## Results by recording

An exact match requires the reference string **and** fret at an aligned pitch and onset. Each visual cell gives the exact-match count followed by fingerings fixed and spoiled relative to audio. Coverage counts usable ranges over all attack groups, including those with unaligned detections. A chord can contribute several scored notes and one range.

| Recording and window | Detected / aligned notes | Audio exact | Geometry exact (+fixed/−spoiled) | Geometry coverage | Gemini exact (+fixed/−spoiled) | Gemini coverage |
|---|---:|---:|---:|---:|---:|---:|
| RWG alternate picking, 0–3.466 s | 25 / 21 | 3 | 3 (+0/−0) | 0/25 | 9 (+6/−0) | 21/25 |
| Palm Bay sweep, 0–4 s | 23 / 17 | 8 | 8 (+0/−0) | 0/20 | 8 (+0/−0) | 8/20 |
| Palm Bay vibrato, 0–7.907 s | 34 / 3 | 1 | 1 (+0/−0) | 0/34 | 1 (+0/−0) | 0/34 |
| Sky Guitar, Romance de Amor, 15 s | 54 / 36 | 34 | 34 (+0/−0) | 0/37 | 32 (+0/−2) | 28/37 |
| Ilona Guitar, Nocturne, 20–28 s | 25 / 24 | 8 | 8 (+0/−0) | 7/21 | 8 (+0/−0) | 0/21 |
| **Total** | **161 / 101** | **54** | **54 (+0/−0)** | **7/137** | **58 (+6/−2)** | **57/137** |

Geometry abstained on 130 groups and Gemini on 80. Eight aligned reference positions were missing from every frozen candidate for that note. Sixty detected notes had no alignment. Across those sixty, Gemini changed one and geometry changed none.

### Where a visual method gave a range

Each cell shows the audio-only exact count → assisted exact count, over aligned notes with a usable range. A dash means zero such notes.

| Recording | Geometry on answered notes | Gemini on answered notes | Reference missing from candidates | Correct reference opens, audio → geometry → Gemini |
|---|---:|---:|---:|---:|
| RWG alternate picking | — | 1 → 7 of 17 | 5 | — |
| Palm Bay sweep | — | 3 → 3 of 6 | 0 | — |
| Palm Bay vibrato | — | — | 0 | 1 → 1 → 1 of 1 |
| Romance de Amor | — | 28 → 26 of 30 | 1 | 26 → 26 → 24 of 27 |
| Nocturne | 0 → 0 of 8 | — | 2 | — |
| **Total** | **0 → 0 of 8** | **32 → 36 of 53** | **8** | **27 → 27 → 25 of 28** |

- **High position.** Every usable RWG estimate put the hand at frets 9–12. All six fixes landed on fret 12. At 1.219 s the mapper moved B4 from first-string fret 7 to second-string fret 12, as written. The same estimate also moved three aligned notes between two incorrect positions. Only 7 of 17 answered stopped notes had their written fret inside the band.
- **Open strings.** On Romance, the hand could be located while a different string rang open. At clip time 2.405 s an authored open G became D-string fret 5. At 14.777 s an authored open B became G-string fret 4. Each open candidate remained available and had zero visual cost. The small reward for a nearby stopped candidate was enough to beat it. On all eight answered stopped notes in the lesson, the written fret lay inside the model's range.
- **Camera cut.** Geometry placed all seven usable Nocturne ranges before the 23.88 s cut. The eight covered reference frets all lay inside their estimated bands. The mapper changed three notes, each to a different position that still disagreed with the arrangement. For example, at 20.888 s the band was 8–12 and fret 11 was offered, but the sequence mapper selected fret 6. After the cut the close view cut off the nut and part of the fretting hand. Both methods abstained throughout that view.

## What was measured

We froze existing Basic Pitch detections, reproduced the released audio-only `map_guitar` output, and generated up to three released candidate grips per group. All baseline positions matched their archived runs. One previously cached Nocturne alternative had changed in the current release. All three arms used the current candidates. The mapper saw the full recording's fixed surrounding positions when selecting excerpt fingerings.

The local arm acquired absolute fret rulers from the performance images and required agreement across frames in the same shot, then placed MediaPipe fingertips on a supported ruler. It found no absolute anchor on the three electric excerpts. Romance supplied one anchor, below the same-shot consensus requirement. Gemini saw one performance-only JPEG at the group's onset, with four-fret regions and an unclear option. It received no pitches, candidate grips, tab or song identity. We accepted a range at a probability of at least 0.50 and a lead of at least 0.10. Fourteen notes began later than the first note in their group, by at most 35 ms, and shared that group's frame. The hand region was the only additional input to fingering selection. [Geometry implementation](geometry/) · [Gemini prompt and decision rule](gemini/PROTOCOL.md)

Both visual arms used the released sequence mapper with the same frozen preference for nearby stopped frets. An abstention locked the group to audio. Every output preserved the detected pitches and exported times, belonged to the frozen candidate set and passed same-string overlap checks. We wrote all 15 excerpt/arm combinations as ASCII tab, GP5 and MIDI and checked them against the chosen positions. The reference join used one-to-one alignment by equal pitch within 60 ms. The five windows contained 126 reference notes, of which 101 aligned. The weights and the windows were published before scoring. [Frozen protocol](protocol.md)

The electric references are the exercises' companion MuseScore TAB with archived, same-take timing. Sky Guitar's reference is the performer's synchronized instructional TAB. For inference we reused the performance-only crop of source time 1:53.180–2:08.180, with the notation and animated diagram removed. The Nocturne reference is the app's **previously published arrangement**. None of the five excerpts has direct per-string sensor measurements. These previously studied excerpts provide a retrospective transfer check. [MagCIL dataset, Antonia Petrogianni et al., CC BY 4.0](https://zenodo.org/records/10075352) · [Sky Guitar performance](https://www.youtube.com/watch?v=GA4mMvBHTAc&t=113s) · [Nocturne performance](https://www.youtube.com/watch?v=gIrNZxDOYUY&t=20s)

## Actual cost and runtime

These measured times start from cached detections and media. The audio baseline includes mapping and sustain limiting over the full source recording. Geometry and Gemini times below cover image processing and range estimation per excerpt. The additional visual mapper replay over all five sources took 0.019 s for geometry and 0.017 s for Gemini. Media download, original note detection, export, coding and receipt audits are outside those stage times. Local hardware and electricity were unmetered.

| Recording | Audio map, s | Geometry, s | Gemini scored pass, s | Gemini charges for scored frames | Gemini actual charges including repeats |
|---|---:|---:|---:|---:|---:|
| RWG alternate picking | 0.0011 | 1.25 | 7.60 | $0.0036250 | $0.0071050 |
| Palm Bay sweep | 0.0021 | 1.64 | 9.81 | $0.0029000 | $0.0029000 |
| Palm Bay vibrato | 0.0003 | 2.49 | 12.32 | $0.0049300 | $0.0049300 |
| Romance de Amor | 0.0043 | 0.65 | 8.52 | $0.0053206 | $0.0104974 |
| Nocturne | 0.0572 | 8.06 | 56.12 | $0.0029988 | $0.0029988 |
| **Sum** | **0.0650** | **14.09** | **94.37** | **$0.0197744** | **$0.0284312** |

Audio and geometry made zero provider calls. The first geometry run took **126.86 s** end to end, including 112.76 s in shared cold initialization. A separately built warm run reproduced every range and abstention in 20.41 s including startup.

The two delayed video streams on RWG and Romance started 33 ms after audio. Correcting frame selection required 60 discarded paid images in addition to the 137 retained. RWG took 16.57 s and Romance 17.65 s of song-stage time including their first passes. The five songs used 112.47 summed stage-seconds including repeats, about **96.4 s elapsed** with correction work overlapping the Nocturne run. The Nocturne pass spent 50.46 s on preprocessing including a full-file timestamp probe. All retained images were checked against source presentation timestamps and JPEG hashes. Itemized generation records matched the response costs for **197/197 requests**. The model resolved to `google/gemini-decision-1-20261111`.

## Replay the comparison

From this directory, the following commands reproduce the three sets of note-level outcomes using Python 3.11+ and the checked-in ranges. The fixture contains every in-window group and five seconds of neighboring fixed context on either side where available. Replaying this compact context exactly reproduced the selections, overlap fallbacks and scores from the full-context run. Visual inference and video download are unnecessary for this replay.

```sh
for arm in audio geometry gemini
do
  python3 replay.py fixture/manifest.json fixture/context.json "fixture/$arm.json" "/tmp/$arm-output.json"
  python3 score.py fixture/manifest.json fixture/references.json "fixture/$arm.json" "/tmp/$arm-output.json" "/tmp/$arm-metrics.csv" "/tmp/$arm-changes.json"
done
```

To write the tabs as well, install the runner's export dependencies and pass `--export-dir DIRECTORY` to the replay. To collect new estimates, supply the indicated performance-only media on the same clock with the hashes in the manifest. Regenerating Gemini responses incurs new provider charges.

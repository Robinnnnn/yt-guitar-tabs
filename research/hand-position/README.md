# Does the fretting hand improve the exported tab?

**Looking at the guitarist’s hand helped on one electric exercise. Across all five excerpts, Gemini fixed six fingerings and introduced two mistakes.** Both mistakes were in a classical piece where an open string rang while the hand was farther up the neck.

A guitar can play the same note in several places. In the electric exercise, for example, the audio identified a B. The first tab told the player to use the thinnest string at fret 7. After Gemini looked at the hand, the tab said to use the second string at fret 12. Both positions sound the same B. The exercise’s own tab calls for the second string at fret 12, so we counted that change as one fix.

We could check **101 notes** where the software heard the same pitch at about the same time as a note in the reference tab. Using sound alone, the software chose the string and fret shown in the reference for **54 notes**. With Gemini’s help, it did so for **58 notes**. All three methods started with the same detected notes. The separate tool that tracked fingertips and counted frets also finished at 54.

On the two Palm Bay excerpts, sound alone and both automatic video methods each got **9 of the 20 fingerings** to agree with the reference. An earlier test got 12 when a person marked the fretboard once per take. That test also used a different rule for choosing between fingerings. The automatic results so far do not justify turning on video-based edits for every performance. [Earlier experiment](../selective-review.md#can-the-footage-place-the-hand)

A follow-up watched the picking hand on seven different guitarists. The additional check fixed zero fingerings and introduced zero mistakes. [Picking-hand results](../picking-hand/README.md)

## Which fingerings changed?

“Correct” here means the exported tab gives the same string and fret as the reference tab. A fix changes a wrong fingering to the reference position. A new mistake changes a previously correct fingering to a different position.

| Recording and window | Notes detected | Notes we could check | Correct using sound alone | Fixed by Gemini | New mistakes from Gemini | Correct with Gemini |
|---|---:|---:|---:|---:|---:|---:|
| RWG alternate picking, first 3.466 seconds | 25 | 21 | 3 | 6 | 0 | 9 |
| Palm Bay sweep, first 4 seconds | 23 | 17 | 8 | 0 | 0 | 8 |
| Palm Bay vibrato, first 7.907 seconds | 34 | 3 | 1 | 0 | 0 | 1 |
| Sky Guitar, Romance de Amor, 15 seconds | 54 | 36 | 34 | 0 | 2 | 32 |
| Ilona Guitar, Nocturne, seconds 20–28 | 25 | 24 | 8 | 0 | 0 | 8 |
| **Total** | **161** | **101** | **54** | **6** | **2** | **58** |

The fingertip tracker fixed zero fingerings and introduced zero new mistakes on every recording. It changed three Nocturne fingerings that already disagreed with the reference. All three still disagreed afterward.

Of the 60 detected notes we could not pair with the reference tab, Gemini changed one fingering and the tracker changed none. Even among the 101 notes we could check, eight had no proposed fingering that matched the reference. Five were in RWG, one was in Romance and two were in Nocturne.

## How often could the video locate the hand?

We checked the video when notes began. Notes that started together shared one check, so the number of video checks differs from the number of notes. When a method could not place the hand confidently, the tab kept the audio choice.

| Recording | Video checks | Tracker gave a fret range | Tracker could not tell | Gemini gave a fret range | Gemini could not tell |
|---|---:|---:|---:|---:|---:|
| RWG alternate picking | 25 | 0 | 25 | 21 | 4 |
| Palm Bay sweep | 20 | 0 | 20 | 8 | 12 |
| Palm Bay vibrato | 34 | 0 | 34 | 0 | 34 |
| Romance de Amor | 37 | 0 | 37 | 28 | 9 |
| Nocturne | 21 | 7 | 14 | 0 | 21 |
| **Total** | **137** | **7** | **130** | **57** | **80** |

Gemini gave a range for 53 notes we could check. On those notes, sound alone got 32 fingerings correct and Gemini got 36. In RWG the count rose from 1 to 7 across 17 notes. In the Palm Bay sweep it stayed at 3 across 6 notes. In Romance it fell from 28 to 26 across 30 notes. The tracker gave a range for eight notes we could check, all in Nocturne. Neither the audio tab nor the tracker-assisted tab matched the written fingering on any of those eight.

The references called for 28 open-string notes. Sound alone got 27 correct, the tracker kept all 27, and Gemini kept 25. All three methods got the single open-string note in the vibrato excerpt correct. The remaining 27 open-string notes were in Romance.

- **High position.** Every usable RWG estimate put the hand at frets 9–12. All six fixes landed on fret 12. At 1.219 s the mapper moved B4 from first-string fret 7 to second-string fret 12, as written. The same estimate also moved three aligned notes between two incorrect positions. Only 7 of 17 answered stopped notes had their written fret inside the band.
- **Open strings.** On Romance, the hand could be located while a different string rang open. At clip time 2.405 s an authored open G became D-string fret 5. At 14.777 s an authored open B became G-string fret 4. Each open candidate remained available and had zero visual cost. The small reward for a nearby stopped candidate was enough to beat it. On all eight answered stopped notes in the lesson, the written fret lay inside the model's range.
- **Camera cut.** Geometry placed all seven usable Nocturne ranges before the 23.88 s cut. The eight covered reference frets all lay inside their estimated bands. The mapper changed three notes, each to a different position that still disagreed with the arrangement. For example, at 20.888 s the band was 8–12 and fret 11 was offered, but the sequence mapper selected fret 6. After the cut the close view cut off the nut and part of the fretting hand. Both methods abstained throughout that view.

## What was measured

We froze existing Basic Pitch detections, reproduced the released audio-only `map_guitar` output, and generated up to three released candidate grips per group. All baseline positions matched their archived runs. One previously cached Nocturne alternative had changed in the current release. All three arms used the current candidates. The mapper saw the full recording's fixed surrounding positions when selecting excerpt fingerings.

The local arm acquired absolute fret rulers from the performance images and required agreement across frames in the same shot, then placed MediaPipe fingertips on a supported ruler. It found no absolute anchor on the three electric excerpts. Romance supplied one anchor, below the same-shot consensus requirement. Gemini saw one performance-only JPEG at the group's onset, with four-fret regions and an unclear option. It received no pitches, candidate grips, tab or song identity. We accepted a range at a probability of at least 0.50 and a lead of at least 0.10. Fourteen notes began later than the first note in their group, by at most 35 ms, and shared that group's frame. The hand region was the only additional input to fingering selection. [Geometry implementation](geometry/) · [Gemini prompt and decision rule](gemini/PROTOCOL.md)

Both visual arms used the released sequence mapper with the same frozen preference for nearby stopped frets. An abstention locked the group to audio. Every output preserved the detected pitches and exported times, belonged to the frozen candidate set and passed same-string overlap checks. We wrote all 15 combinations of excerpt and method as ASCII tab, GP5 and MIDI and checked them against the chosen positions. The reference join used one-to-one alignment by equal pitch within 60 ms. The five windows contained 126 reference notes, of which 101 aligned. The weights and the windows were published before scoring. [Frozen protocol](protocol.md)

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

The two delayed video streams on RWG and Romance started 33 ms after audio. Correcting frame selection required 60 discarded paid images in addition to the 137 retained. RWG took 16.57 s and Romance 17.65 s of song-stage time including their first passes. The five songs used 112.47 summed stage-seconds including repeats, about **96.4 s elapsed** with correction work overlapping the Nocturne run. The Nocturne pass spent 50.46 s on preprocessing including a full-file timestamp probe. All retained images were checked against source presentation timestamps and JPEG hashes. Itemized generation records matched the response costs for **all 197 requests**. The model resolved to `google/gemini-decision-1-20261111`.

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

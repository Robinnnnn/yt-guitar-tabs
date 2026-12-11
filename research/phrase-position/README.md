# Does video improve the exported guitar tab?

**The phrase-aware method matched 1,205 of 1,444 checkable notes on the final six previously untested players. GAPS alone matched 1,195.** The video-assisted export fixed 20 string-and-fret choices and spoiled 10. Four players gained matches, one tied, and one lost three. Eight of the ten net gains came from Ingrid Riollot. The improvement was 0.69 percentage points against published arrangements.

1. GAPS detects pitches and times. The existing audio mapper assigns each note a string and fret.
2. Gemini Decisions 1 sees a silent, unmarked clip of about 6.5 seconds and the time of the attack. It estimates where the fretting hand is, with an explicit “unclear” option. The prompt gives it no pitch, tab, proposed fingering or human-marked fret ruler.
3. The phrase-aware mapper weighs the hand estimate, nearby visual estimates, the pitches before and after the note, and the cost of moving off the audio fingering. It chooses playable chord shapes while preserving the original pitches, start times, end times and ringing strings. An unclear answer preserves that attack’s original position.

## Final independent test

| Player | Checkable notes | Matches from GAPS | Matches with phrase-aware video | Fixed | Spoiled | Matches with the video shifted in time |
|---|---:|---:|---:|---:|---:|---:|
| Samantha Muir | 265 | 222 | 219 | 0 | 3 | 213 |
| Svetlana Alshanskaya | 364 | 352 | 352 | 0 | 0 | 352 |
| Seth Chiow | 407 | 321 | 322 | 1 | 0 | 321 |
| David Russell | 59 | 43 | 44 | 1 | 0 | 43 |
| Ingrid Riollot | 184 | 133 | 141 | 11 | 3 | 123 |
| Bob Hooper | 165 | 124 | 127 | 7 | 4 | 124 |

Both methods saw the same 1,746 detected notes. Timed references could be paired to 1,444. Gemini supplied a fret range at 1,145 of 1,237 attacks, with chords sharing an attack. The phrase-aware mapper changed 32 fingerings. Thirty could be checked. It kept all 363 previously matching open strings. Shifting the same video estimates half a performance away gave 1,176 matches. Withholding video reproduced GAPS exactly. At a tighter timing tolerance of 40 ms the gain was 11 matches. At 80 ms the gain was 10.

## Rules tested

The conservative method compares fret distances at the current attack and protects open-string proposals. The phrase-aware method also checks the surrounding passage. The agreement method allows a change only when both rules recommend the same entire chord and it can coexist with ringing notes. All three use the same paid video answers. The first two rules were frozen on familiar material. Agreeing on a chord was introduced after the earlier cohorts and frozen before the last six recordings. Its earlier rows are retrospective. [Locked protocol](protocol.md)

| Group | Checkable notes | GAPS | Conservative | Phrase-aware | Agreement | Phrase-aware fixes | Phrase-aware spoils | Wrong-time phrase-aware |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Electric exercises, one player | 124 | 87 | 98 | 90 | 91 | 4 | 1 | 85 |
| First classical excerpts | 238 | 168 | 164 | 166 | 166 | 0 | 2 | 163 |
| Six other classical players, short excerpts | 268 | 178 | 185 | 189 | 183 | 16 | 5 | 183 |
| Same six players, new one-minute excerpts | 1052 | 821 | 827 | 830 | 830 | 24 | 15 | 814 |
| GuiFiR, human annotations of the performance | 91 | 85 | 87 | 88 | 86 | 3 | 0 | 87 |
| Final six new players, one minute each | 1444 | 1195 | 1183 | 1205 | 1196 | 20 | 10 | 1176 |
| All 36 excerpts | 3217 | 2534 | 2544 | 2568 | 2552 | 67 | 33 | 2508 |

The final six-player result is the independent test of the agreement rule. The full table mixes development stages for that rule and includes repeat performers. On the longer passages in the preceding cohort, the phrase-aware rule gained nine matches overall. Removing Yoo Sik Ro makes that gain disappear.

For the eight GuiFiR lessons we manually selected the performance panel to remove printed answers. The final six classical performances used the source footage directly. The GuiFiR clips are a separate check against the dataset authors’ same-video manual string-and-fret annotations. The phrase-aware method went from 85 to 88 matches across 91 checkable notes. All three additional matches were in *Mephisto*. The other seven clips tied. These are sparse frame labels with approximate note times. The no-capo clips were scored using standard tuning. On *Study in A Minor*, label frame numbers exceed the delivered 25 fps video and use an inferred 30 fps label clock. [GuiFiR dataset](https://github.com/kmu-ee-ailab/guifir_dataset)

## Full Nocturne used for tuning

Across 876 checkable notes, GAPS matched 626 and the new phrase-aware export matched 667. It fixed 58 notes and spoiled 17. It still assigned the first B to the open B string. The published arrangement uses the D string at fret 9. The Nocturne helped select the rule, so it supplies a development result. The earlier manually calibrated video version matched 609 notes.

## References and controls

For every method, pair notes of equal pitch one to one with starts within 60 milliseconds. Count a match when the exported string and fret both agree. We read back the exported MIDI and Guitar Pro and checked the text-tab columns against the scored positions. The release’s declared tuning and capo determine pitch, including drop D where specified. No performance was relabeled by hand. The electric exercises have companion written tabs and one performer across the collection. The GAPS scores are aligned published arrangements. Their authors did not establish that each written string was used in the filmed take. [MagCIL study](https://pubmed.ncbi.nlm.nih.gov/38076476/) · [GAPS paper](https://webspace.eecs.qmul.ac.uk/s.e.dixon/pub/2024/RileyEtAl-ISMIR-2024.pdf)

The first classical scoring pass incorrectly assumed linear written bars. The corrected evaluation expands repeats, checks bar order and corresponding pitch content independently against the released MIDI, and excludes ambiguous passages identically across methods. The short replication changed from 233 paired notes to 268. The phrase-aware comparison changed from 157 to 170 before correction, to 178 to 189 after correction. Two Maria Linnemann excerpts yielded no trusted labels. All six final players had gradable material. The source video IDs for the classical tests are in the official test split. Other recordings by some performers were in the audio detector’s training data. The final six players were new to the visual rule’s development.

In a separate control on the final six recordings, we tried all 720 assignments of the six videos to the six soundtracks at the same source-relative times. The phrase method averaged 1,172.3 matches across assignments. The correct pairing scored 1,205, and 45 assignments scored at least that well. This checks whether the actual video carries information beyond a typical hand position. Six players leave substantial uncertainty about transfer.

## Measured cost and runtime

The final six minutes used 1,237 Decisions 1 calls, costing $0.1041880. Their video stages took 124.91 seconds summed across the six recordings. Across 36 scored excerpts, 3,296 calls cost $0.2713514 and the summed video stages took 371.74 seconds. The development and discarded crop passes bring the experiment to 4,466 requests, $0.3651120 and 459.84 summed stage-seconds. Source preparation, GAPS detection and local scoring are outside those video timings. Parallel recording jobs overlap in real time. No additional model calls were needed for the three mapping rules or controls.

## All recordings

“Answered” counts attack groups where Gemini chose a fret range. One group can contain several notes. Costs and seconds are for the retained video pass. All alternative-method fixes, spoils, open-string results, unaligned changes and export hashes are in the machine-readable table. [Per-song results](per-song-results.json)

| Recording | Checkable | GAPS matches | Phrase matches | Fixed | Spoiled | Answered | Attacks | USD | Seconds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Electric exercises, one player** | | | | | | | | | |
| Alternate picking | 16 | 4 | 4 | 0 | 0 | 30 | 30 | 0.0021630 | 5.44 |
| Legato | 70 | 53 | 52 | 0 | 1 | 84 | 84 | 0.0066696 | 11.03 |
| Sweep picking | 27 | 27 | 27 | 0 | 0 | 32 | 32 | 0.0020736 | 4.59 |
| Tapping | 11 | 3 | 7 | 4 | 0 | 30 | 30 | 0.0017250 | 3.61 |
| **First classical excerpts** | | | | | | | | | |
| Stephanie Jones — Come, Heavy Sleep | 42 | 35 | 35 | 0 | 0 | 21 | 28 | 0.0022816 | 3.70 |
| Edson Lopes — Burgalesa | 18 | 12 | 12 | 0 | 0 | 34 | 34 | 0.0028383 | 6.49 |
| Han Eun — Manha de Carneval | 42 | 41 | 41 | 0 | 0 | 39 | 39 | 0.0030966 | 7.01 |
| Sanja Plohl — Paquito | 58 | 20 | 20 | 0 | 0 | 33 | 33 | 0.0026786 | 5.12 |
| Edwin Jean-Baptiste-Erpenbach — Bachianas Brasileras No.5 | 40 | 22 | 22 | 0 | 0 | 40 | 40 | 0.0033220 | 5.05 |
| Petra Poláčková — Unruhe | 38 | 38 | 36 | 0 | 2 | 63 | 63 | 0.0053891 | 8.70 |
| **Six other classical players, short excerpts** | | | | | | | | | |
| Maria Linnemann — J'aime | 0 | 0 | 0 | 0 | 0 | 47 | 47 | 0.0036962 | 4.79 |
| Mateusz Kowalski — Invierno Porteño | 64 | 40 | 48 | 11 | 3 | 58 | 58 | 0.0046782 | 7.51 |
| Massimo Agostinelli — Gebeth | 34 | 22 | 22 | 0 | 0 | 7 | 12 | 0.0008579 | 3.47 |
| Andrew Flory — Gondoliera | 58 | 58 | 58 | 0 | 0 | 25 | 25 | 0.0019193 | 8.80 |
| Rachel Ginebra — Waltz in D Major | 60 | 37 | 35 | 0 | 2 | 54 | 57 | 0.0045404 | 10.52 |
| Yoo Sik Ro — Velha Seresta | 52 | 21 | 26 | 5 | 0 | 52 | 52 | 0.0040777 | 5.97 |
| **Same six players, new one-minute excerpts** | | | | | | | | | |
| Maria Linnemann — J'aime | 0 | 0 | 0 | 0 | 0 | 89 | 167 | 0.0137782 | 15.16 |
| Mateusz Kowalski — Invierno Porteño | 161 | 127 | 127 | 0 | 0 | 241 | 243 | 0.0204111 | 25.48 |
| Massimo Agostinelli — Gebeth | 312 | 300 | 295 | 7 | 12 | 206 | 206 | 0.0176339 | 20.11 |
| Andrew Flory — Gondoliera | 102 | 99 | 100 | 1 | 0 | 100 | 100 | 0.0084145 | 11.26 |
| Rachel Ginebra — Waltz in D Major | 277 | 180 | 179 | 2 | 3 | 237 | 237 | 0.0200442 | 33.37 |
| Yoo Sik Ro — Velha Seresta | 200 | 115 | 129 | 14 | 0 | 206 | 206 | 0.0172543 | 21.57 |
| **GuiFiR, human annotations of the performance** | | | | | | | | | |
| Study in A Minor | 9 | 8 | 8 | 0 | 0 | 43 | 43 | 0.0033058 | 3.36 |
| Mephisto | 3 | 0 | 3 | 3 | 0 | 20 | 20 | 0.0014239 | 1.50 |
| Bohemian Rhapsody | 16 | 14 | 14 | 0 | 0 | 31 | 31 | 0.0022761 | 2.08 |
| Chopin | 7 | 7 | 7 | 0 | 0 | 30 | 30 | 0.0021453 | 2.17 |
| Fly Me to the Moon | 12 | 12 | 12 | 0 | 0 | 39 | 39 | 0.0029160 | 2.58 |
| Future Boy | 35 | 35 | 35 | 0 | 0 | 34 | 34 | 0.0025437 | 2.16 |
| She’s Gone | 7 | 7 | 7 | 0 | 0 | 19 | 19 | 0.0015476 | 2.07 |
| Star Wars | 2 | 2 | 2 | 0 | 0 | 20 | 20 | 0.0014617 | 2.17 |
| **Final six new players, one minute each** | | | | | | | | | |
| Samantha Muir — Gavota Choro | 265 | 222 | 219 | 0 | 3 | 190 | 190 | 0.0159255 | 25.93 |
| Svetlana Alshanskaya — Zambra | 364 | 352 | 352 | 0 | 0 | 230 | 230 | 0.0197804 | 22.69 |
| Seth Chiow — Tico Tico no Fubá | 407 | 321 | 322 | 1 | 0 | 378 | 378 | 0.0316557 | 35.69 |
| David Russell — Sonatina II | 59 | 43 | 44 | 1 | 0 | 61 | 129 | 0.0108154 | 10.25 |
| Ingrid Riollot — Villancico de Navidad | 184 | 133 | 141 | 11 | 3 | 118 | 142 | 0.0119172 | 15.99 |
| Bob Hooper — Moonlight Sonata | 165 | 124 | 127 | 7 | 4 | 168 | 168 | 0.0140938 | 14.35 |

## Replay

Run the scripts with the project’s Python dependencies and SciPy. The input score supplies events, note times, baseline fingerings, effective open pitches from highest to lowest, relative fret count and capo. Video inference uses FFmpeg and an OpenRouter key. The local mapping stage only needs the saved score and hand-position answers. Set GUITAR_ENGINE to the folder containing the runner’s fingerings.py when using the frozen phrase script outside its original checkout.

```sh
python research/phrase-position/blind.py performance.mp4 score.json "$PWD/run"
GUITAR_ENGINE="$PWD/runner/engine" python research/phrase-position/phrase_rule.py score.json run/positions.json updated.json
```

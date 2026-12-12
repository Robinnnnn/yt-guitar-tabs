# Can an audio and video editing pass reproduce the published passages?

We gave two editors a GAPS draft and the performance recording. Either could move a note, remove one, add a missing pitch, or mark a harmonic and its touched fret. Each proposed edit had to survive the same string, pitch and sustain checks. We exported the result as text tab, Guitar Pro 5 and MIDI, read the files back, and verified the pitches and positions they represented. The experiment ran outside the hosted custom generator. The comparison page serves precomputed results and makes no model requests.

**Astra + Decisions 1.** GPT-6.2 Astra through chat reviewed full-frame timed images of both hands, the nearby draft notes, uncertain hand-position estimates from Gemini Decisions 1, and spectral and onset measurements. Astra also measured the decoded soundtrack. Direct audio playback was unavailable to this model. The fretboard had no manual calibration. The original arrangements used song-specific corrections, so this is a test of whether a fresh editor can infer them.

**Neon.** Gemini 4 Neon received the original picture and sound together, a separate WAV, timestamped frames, and the same type of local acoustic measurements. It received no position estimates from Decisions 1. Each phrase was one independent request. Both editors worked without reference tabs, expected outputs or song titles in their instructions. They had different input modalities. This tests two workflows and cannot isolate a model-only or Decisions-only effect.

## Result and release decision

GAPS reproduced three of nine documented showcase details. Astra with Decisions 1 reproduced seven and Neon reproduced eight. On the four opening B notes in Nocturne, Neon got the first two on the D string at fret 9, missed the shift to the G string on the third, and kept the open string on the fourth. Astra kept the first two open and correctly placed the last two. Both workflows restored the two ending harmonics in *I’ll Be Home for Christmas*, including one previously missing note. MIDI retained its sounding pitch and GP5 retained its stopped fret and touch instruction.

Across every scorable placement in the five showcase windows, GAPS matched 79 of 147. Astra matched 102, fixing 23 and spoiling none. Neon matched 103, fixing 25 and spoiling one. In the earlier *Have Yourself* window, Neon also removed three pitches present in the published tab. That loss matters even though the individual whole-chord regression check still passed.

On the three additional performances, GAPS matched 87 of 93 checkable positions. Astra fixed four and spoiled one, for 90 matches. Neon fixed four and spoiled none, for 91. Neon also removed two output pitches unmatched to the timed arrangement. All of those changes in score came from Thu Le’s recording. On Sanel Redzic and Damien Kelly, the primary exports tied the starting tab. The sample supports further testing or a user-selected review of a short disputed passage. It is insufficient evidence to charge every custom upload for a full-song review.

[Nocturne comparison](https://youtubetoguitartabs.com/gaps/?song=gIrNZxDOYUY&tab=neonEdit) · [I’ll Be Home ending](https://youtubetoguitartabs.com/gaps/?song=4fuF9uU26X8&tab=astraEdit&t=87) · [Have Yourself chord](https://youtubetoguitartabs.com/gaps/?song=janKkHWiP38&tab=neonEdit&t=81)

## Documented passages on the original recordings

The five windows span 43.5 seconds across three performances. The nine checks were chosen earlier because the archived published runs recorded why a fingering, chord or harmonic was selected. These are regression checks against that arrangement, with one check per B note, whole chord, ringing E-flat, or harmonic.

| Passage | Checks | GAPS matched | Astra + Decisions 1 | Neon |
|---|---:|---:|---:|---:|
| Nocturne, opening | 4 | 1 | 2 | 3 |
| Have Yourself, 30–38 s | 1 | 1 | 1 | 1 |
| Have Yourself, 77–86 s | 1 | 0 | 1 | 1 |
| I’ll Be Home, 37–45 s | 1 | 1 | 1 | 1 |
| I’ll Be Home, 84–93 s | 2 | 0 | 2 | 2 |

The five inspected segments also contain many notes outside those nine checks. The table below scores all eligible notes in each window. On the three additional players, the timed reference comes from GAPS test-split MIDI and string assignments from the accompanying published MusicXML tab. The initial nine-second phrase and the player identities were selected before scoring. Timed references cover 95 notes, with unambiguous string positions for 93. The independent references contain no harmonic-touch annotations. A disagreement with an arrangement is not conclusive evidence of a performance error.

## All checkable notes

“Fixed” means the edited export gained an exact string and stopped-fret match to the same reference pitch within 60 ms. “Spoiled” means the draft had that match and the edit lost it. Pitch counts test the note and onset independently of its string. Unmatched output notes may reflect a real performance difference or a timing difference.

| Reviewer | Recording or passage | Positions we could check | Starting matches | Edited matches | Fixed | Spoiled | Missing pitches recovered | Previously matched pitches lost | Unmatched output notes before | Unmatched output notes after |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Neon | Nocturne, opening | 20 | 6 | 18 | 12 | 0 | 0 | 0 | 0 | 0 |
| Neon | Have Yourself, 30–38 s | 45 | 23 | 23 | 1 | 1 | 0 | 3 | 2 | 2 |
| Neon | Have Yourself, 77–86 s | 45 | 30 | 38 | 8 | 0 | 0 | 0 | 2 | 2 |
| Neon | I’ll Be Home, 37–45 s | 29 | 16 | 16 | 0 | 0 | 0 | 0 | 2 | 1 |
| Neon | I’ll Be Home, 84–93 s | 8 | 4 | 8 | 4 | 0 | 1 | 0 | 0 | 0 |
| Neon | Sanel Redzic | 22 | 21 | 21 | 0 | 0 | 0 | 0 | 0 | 0 |
| Neon | Thu Le | 37 | 32 | 36 | 4 | 0 | 0 | 0 | 2 | 0 |
| Neon | Damien Kelly | 34 | 34 | 34 | 0 | 0 | 0 | 0 | 0 | 0 |
| Neon | Sanel Redzic, standard-tuning control | 22 | 20 | 21 | 1 | 0 | 0 | 0 | 0 | 0 |
| Astra | Nocturne, opening | 20 | 6 | 16 | 10 | 0 | 0 | 0 | 0 | 0 |
| Astra | Have Yourself, 30–38 s | 45 | 23 | 24 | 1 | 0 | 0 | 0 | 2 | 2 |
| Astra | Have Yourself, 77–86 s | 45 | 30 | 38 | 8 | 0 | 0 | 0 | 2 | 2 |
| Astra | I’ll Be Home, 37–45 s | 29 | 16 | 16 | 0 | 0 | 0 | 0 | 2 | 2 |
| Astra | I’ll Be Home, 84–93 s | 8 | 4 | 8 | 4 | 0 | 1 | 0 | 0 | 0 |
| Astra | Sanel Redzic | 22 | 21 | 21 | 0 | 0 | 0 | 0 | 0 | 0 |
| Astra | Thu Le | 37 | 32 | 35 | 4 | 1 | 0 | 0 | 2 | 2 |
| Astra | Damien Kelly | 34 | 34 | 34 | 0 | 0 | 0 | 0 | 0 | 0 |
| Astra | Sanel Redzic, standard-tuning control | 22 | 20 | 21 | 1 | 0 | 0 | 0 | 0 | 0 |

Sanel Redzic played in drop D. The primary test supplied its known tuning equally to the mapper and both reviewers. A separate run used the hosted generator’s standard-tuning default on the same performance. It has its own independent reviewer and is excluded from all pooled counts.

## Time and cost

| Clip | Decisions calls | Decisions cost | Neon request cost | Completed Neon pass, seconds |
|---|---:|---:|---:|---:|
| Nocturne, opening | 16 | $0.00132 | $0.64770 | 361.6 |
| Have Yourself, 30–38 s | 20 | $0.00173 | $0.58028 | 334.3 |
| Have Yourself, 77–86 s | 24 | $0.00194 | $0.47083 | 244.4 |
| I’ll Be Home, 37–45 s | 28 | $0.00231 | $0.41519 | 258.8 |
| I’ll Be Home, 84–93 s | 7 | $0.00058 | $0.32470 | 147.8 |
| Sanel Redzic | 14 | $0.00102 | $0.37145 | 187.8 |
| Thu Le | 33 | $0.00257 | $0.44129 | 226.6 |
| Damien Kelly | 18 | $0.00141 | $0.22829 | 116.4 |
| Sanel Redzic, standard-tuning control | 14 | $0.00102 | $0.38538 | 212.3 |

The eight primary clips contain 70.5 seconds of recording. The completed Neon passes cost $3.47974 combined. Decisions 1 cost $0.01289 for the primary Astra packets. Astra ran through chat with no itemized API fee. Six minutes 17 seconds elapsed between its first timed artifact and final edits across those eight clips. Clip preparation and GAPS detection are separate from that Astra interval. Neon wall times include local media preparation and one successful request per clip. Requests ran concurrently. These measurements do not predict the cost or latency of a full song.

OpenRouter generation metadata independently confirmed the costs for all nine completed Neon requests and all 174 Decisions 1 requests, including the standard-tuning control. Five earlier Neon requests on the showcase clips lost their connections before producing saved receipts. The figures above cover successful passes. Billing for those interrupted attempts is unknown. No edits from those attempts entered the scoring.

## Reproduce the trial

The [source manifest](sources.json) identifies the additional performances, verified clocks and reference coverage. The [scored results](results.json) include pitch and string metrics, individual diagnostic cases and numbers of accepted and rejected edits. The [editor proposals and export audit](edits.json) show what each workflow changed and what the exporter rejected.

Supply a JSON array with one entry per phrase. Each entry needs an opaque id, video and GAPS-score paths, start and end seconds on their shared local clock, and effective tuning as high-to-low MIDI pitches. Score files contain events, duration and optional measures. The examples below use the Python environment for the tab engine with FFmpeg on the path. Paid commands read OPENROUTER_API_KEY.

```sh
python review.py manifest.json --output trial/runs
python apply_edits.py --manifest manifest.json --runs trial/runs --output trial/exports
python score_pass.py manifest.json reference-dir trial/exports trial/results.json
```

For the through-chat workflow, run `python packet.py manifest.json trial/packets`. This prepares timed frames, acoustic measurements and Decisions 1 readings. Only Decisions 1 requires paid requests in this step. Supply the packet to Astra with the [blind reviewer instructions](astra-instructions.txt). Supply the resulting edits to the same exporter. The exporter preserves separate struck notes in the text tab and MIDI. The GP5 uses a quantized notation grid.

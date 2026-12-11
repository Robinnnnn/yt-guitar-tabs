# Fewer video questions for full-song guitar fingering

One raw-video Decisions 1 question per six-second window cut the held-out question count from **1,237 to 61**. The exported sparse tablature matched **1,197 of 1,444** published positions, compared with **1,205** for per-attack video and **1,195** for GAPS alone. On three complete showcase recordings, fresh sparse queries lost **54** matches against per-attack video. Sparse review delivered a cheaper export, with a substantial accuracy loss on two complete songs.

## Development and frozen rule

We used 30 earlier excerpts for development (h01–04, g01–06, q01–08, r01–06 and s01–06). We tried nearest sampled readings at 1, 2, 3, 4 and 6 seconds, plus linear interpolation at 2, 3, 4 and 6 seconds. Selection required at least 80% fewer questions and at most 0.5 percentage points of pooled loss against per-attack video on development. Among qualifying rules we selected the fewest questions, then the most exact matches. The six-second nearest rule scored 1,360/1,773, versus 1,363 for per-attack video and 1,339 for GAPS. It used 121/2,059 readings and corrected 50 GAPS assignments while spoiling 29.

The question schedule uses only video shot boundaries and GAPS attack times. FFmpeg decodes six frames per second at 128 pixels wide and marks transitions above a scene score of 0.30. Start a new group at a detected cut or when consecutive attacks are more than two seconds apart. Starting at the group's first attack, split the time axis into six-second windows. Ask about the attack nearest the midpoint of the first and last attacks in each occupied window, breaking ties toward the earlier attack. Use the unmodified silent raw-video prompt and clip encoder.

Each attack uses the closest sampled posterior in its group, with a six-second distance limit. If that reading abstains, the attack keeps its baseline placement. The phrase rule scores stopped and open alternatives, smooths within each group and solves all events jointly. This permits an open string alongside a high fretted note and protects ringing notes across cuts. A scene detector can miss a camera change. A hand can also shift within a continuous shot.

## Six held-out players

We froze the rule on development, generated and hashed all six sparse exports, then opened the six repeat-aware references together. Each comparison reads the actual ASCII export at identical detected pitches. Same-pitch events are paired one-to-one within 60 ms. Published positions measure agreement with the score, which can differ from the player's physical contacts. Recorded per-attack model replies supplied the scheduled readings in this evaluation.

| Recording | Eligible pairs | GAPS | Per attack | Sparse | Sparse fixes / spoils vs GAPS | Questions, sparse / per attack |
|---|---:|---:|---:|---:|---:|---:|
| Gavota Choro | 265 | 222 | 219 | 218 | 0 / 4 | 10 / 190 |
| Zambra | 364 | 352 | 352 | 352 | 0 / 0 | 10 / 230 |
| Tico Tico no Fubá | 407 | 321 | 322 | 323 | 2 / 0 | 10 / 378 |
| Sonatina II | 59 | 43 | 44 | 43 | 1 / 1 | 10 / 129 |
| Villancico de Navidad | 184 | 133 | 141 | 136 | 7 / 4 | 11 / 142 |
| Moonlight Sonata | 165 | 124 | 127 | 125 | 7 / 6 | 10 / 168 |
| **Total** | **1,444** | **1,195** | **1,205** | **1,197** | **17 / 15** | **61 / 1,237** |

Sparse fixed six per-attack errors and spoiled 14 per-attack matches. All three exports matched 363/393 open-string references. Sparse and per-attack output agreed on 1,723/1,746 detected notes, including unmatched attacks. Seven of the 61 sampled replies abstained. Four players lost matches against per-attack video, one tied and one gained a match.

The held-out replay incurred **$0** in new API charges. Provider-indexed historical receipts total **$0.0051232** for the 61 selected questions versus **$0.1041880** for every attack. Historical per-attack video review took **124.9 s**, summed across six runs. A simulation using measured clip-encoding time, original request latencies and eight workers projects **23.5 s** for sparse review, or **46.3 s** including shot detection and export. The same simulator estimated 124.2 s for historical per-attack review. These estimates exclude GAPS audio inference, shared by both arms.

## Actual full-song showcase runs

Every sparse question below used a new provider generation. The first three references are the existing published showcase tabs. Boyer has no independent reference. All full-song exports kept the GAPS pitches and note intervals. ASCII, MIDI and GP5 were read back. The machine-readable results also give the 10-second and 60-second comparisons. [Per-song results and hashes](results.json)

| Recording | Aligned | GAPS | Per attack | Sparse | Sparse fixes / spoils vs GAPS | Notes changed vs GAPS |
|---|---:|---:|---:|---:|---:|---:|
| I'll Be Home for Christmas | 254 | 185 | 204 | 201 | 25 / 9 | 34 |
| Have Yourself a Merry Little Christmas | 494 | 370 | 372 | 351 | 27 / 46 | 82 |
| Nocturne, Op. 9 No. 2 | 876 | 626 | 667 | 637 | 46 / 35 | 95 |
| **Scored total** | **1,624** | **1,181** | **1,243** | **1,189** | **98 / 90** | **211** |
| My Foolish Heart | — | — | — | — | — | 36 |

| Recording | Questions, sparse / per attack | USD, sparse / per attack | Video review seconds, sparse / per attack | Sparse seconds including planning and export |
|---|---:|---:|---:|---:|
| I'll Be Home for Christmas | 15 / 243 | 0.0012375 / 0.0200475 | 12.6 / 16.0 | 14.7 |
| Have Yourself a Merry Little Christmas | 22 / 303 | 0.0018709 / 0.0257591 | 13.7 / 16.9 | 15.4 |
| Nocturne, Op. 9 No. 2 | 53 / 699 | 0.0043725 / 0.0576675 | 20.4 / 40.7 | 23.1 |
| My Foolish Heart | 45 / 994 | 0.0038070 / 0.0840924 | 21.3 / 58.5 | 24.8 |
| **Sum** | **135 / 2,239** | **0.0112879 / 0.1875665** | **67.9 / 132.1** | **78.0** |

The 135 fresh inline charges matched the provider's indexed totals. Timings are per-recording wall times. The four fresh recordings ran concurrently. Sparse review used eight workers per recording. Source encoding and provider conditions also affect the historical comparison. Boyer used seven strings, from high E4 to low B1. Sparse placed 28 notes on string seven, compared with 25 for GAPS. Its 36 changes span 1,570 detected notes.

The two Christmas recordings and Boyer used byte-identical video clips at the sampled questions in both arms. On Merry Little Christmas, one posterior differed among 22 fresh queries with the same source and top bins. Replaying archived posteriors gave 353 matches versus 351 with fresh replies. The fresh Nocturne used the showcase site's video encode. The previous dense run used the original recording. None of its 53 sampled uploads matched byte-for-byte. Replaying the archived Nocturne readings at the same chosen attacks gave 655/876, compared with 637 for the fresh sparse run and 667 for the archived dense run. The 30-match fresh gap includes the changed video encoding and fresh inference.

## Reproduce

Use FFmpeg and the repository runner's Python dependencies. Start with the original GAPS score object and its matching performance video. Use the source's tuning, capo and maximum fret in the score. The runner uses standard six-string tuning if tuning is omitted.

```sh
python research/phrase-position/sparse/run.py score.json performance.mp4 out --plan-only
python research/phrase-position/sparse/run.py score.json performance.mp4 out --positions positions.json
python research/phrase-position/sparse/verify_edges.py
```

For a fresh metered run, set OPENROUTER_API_KEY and use `--query` with a new output directory. Using an existing identical plan resumes its successful calls. The saved showcase observations reproduce each fresh score and all three notation files byte-for-byte on the original inputs. The output and reference hashes, development grid, per-excerpt changes and timing estimates are recorded with the results. [Showcase observations](observations/) · [Results and hashes](results.json) · [Reference protocol](../protocol.md)

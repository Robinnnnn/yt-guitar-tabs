# Batched video review on six players

Gemini Quick asks Gemini Decisions 1 where the fretting hand is at each attack. It sends several timestamped questions about the same short video clip in a single request. A phrase mapper uses those estimates to choose playable fingerings. The six one-minute excerpts below came from different players in the GAPS test split. These clips were reserved in the earlier mapping study and had already been scored for other methods. Quick used the same settings deployed on the four showcase performances. All six new exports were generated and locked before they were scored.

Each match requires the same pitch, onset within 60 milliseconds, and the exact string and fret in the published arrangement. All three versions start with the same detected pitches, onsets and durations. We scored their exported text tabs. Open strings were eligible. The published arrangement provides an independent comparison. Camera footage does not establish the true string for every note.

| Player | Notes we could check | GAPS matches | Per-attack Gemini matches | Gemini Quick matches | Quick fixed | Quick spoiled | Hand region reported, of attacks | Quick cost, cents | Quick time, seconds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Samantha Muir | 265 | 222 | 219 | 221 | 0 | 1 | 190 of 190 | 0.333 | 10.5 |
| Svetlana Alshanskaya | 364 | 352 | 352 | 352 | 0 | 0 | 230 of 230 | 0.383 | 6.7 |
| Seth Chiow | 407 | 321 | 322 | 328 | 7 | 0 | 378 of 378 | 0.624 | 7.2 |
| David Russell | 59 | 43 | 44 | 44 | 1 | 0 | 81 of 129 | 0.244 | 4.3 |
| Ingrid Riollot | 184 | 133 | 141 | 137 | 7 | 3 | 116 of 142 | 0.259 | 8.0 |
| Bob Hooper | 165 | 124 | 127 | 126 | 6 | 4 | 168 of 168 | 0.301 | 5.9 |
| **Total** | **1,444** | **1,195** | **1,205** | **1,208** | **21** | **8** | **1,163 of 1,237** | **2.144** | **42.6** |

Quick made 135 requests. The per-attack run made 1,237 requests and cost 10.419 cents. Quick improved on GAPS on four recordings, tied on one, and lost one match on one. The three extra matches over per-attack review on this cohort are too few to establish a dependable advantage. On the three scored full-length showcase performances, Quick matched 1,232 fingerings and per-attack review matched 1,243 of the same 1,624 checkable notes. The approach stays optional on the comparison route.

Quick runtimes measure fresh clip preparation, API calls, mapping and file exports on a local machine. They exclude note detection and downloading the recording. Two excerpts ran concurrently. The total is the sum of the six individual durations. Model abstentions are excluded from the count of reported hand regions. A reported region can still be wrong.

[Comparison route](https://youtubetoguitartabs.com/gaps/?song=qyOFmR5Om-4&tab=quick) · [Sampling comparison](../sparse/README.md) · [Frozen mapping study](../README.md) · [Per-recording results](results.json)

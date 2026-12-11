# Batch hand-position questions by guitar clip

Gemini Decisions 1 can return a separate fret-region distribution for every attack after one video upload. On three full showcase performances, this route used 146 successful requests and cost 2.20¢ for 1,245 attacks. It matched 1,232 of 1,624 checkable published string/fret placements, compared with 1,181 for GAPS alone and 1,243 for individual per-attack requests costing 10.35¢.

## Run on a local performance

Start with the video and the GAPS score.json containing its attack IDs, MIDI pitches, times, and playable starting string/fret choices. Use Python 3.11 with the repository runner requirements, FFmpeg and OPENROUTER_API_KEY.

```sh
python research/phrase-position/batched/review.py performance.mp4 gaps/score.json quick \
  --cache ./decision-cache --mode dense
```

The output contains a text tab, MIDI, Guitar Pro 5, score.json, hand-position distributions, a receipt index, export hashes and timing. Original API replies are in the cache. Repeating the command reuses matching receipts. Output timing distinguishes clip preparation, API wall time and mapping/export. The recorded stand-alone cost includes the original receipt for every reused result. The default tuning is standard six-string. For other instruments, set the score's tuning field to effective open MIDI pitches from highest to lowest string, and provide capo and frets as needed. The seven-string recording below uses 64, 59, 55, 50, 45, 40, 35. Use --score-only if only the machine-readable artifacts are needed.

## Frozen comparison protocol

Start every method from the same full GAPS score. Preserve its pitches, starts and ends. Build one silent, full-frame clip per occupied six-second source interval with a half-second lead and tail clipped at the source start. Sample at 20 fps with a maximum width of 1,120 pixels. Send the source video, timestamp questions and the same eight physical three-fret regions plus an unclear option. The prompt directs the model to track the fretting hand without using diagrams or text. No marked fret ruler, candidate tab, published comparison or human review enters inference.

- **Dense** asks about every attack separately within a request. It splits each six-second group at twelve attacks. The request state supplies the common question and label descriptions once. Each native choice question supplies its own clip-relative attack time.
- **Three** selects the attack closest to the midpoint of each occupied two-second subinterval. One request contains up to three full hand-position questions. Broadcast an answer to all attacks in its subinterval.
- **One** selects the attack closest to the midpoint of the occupied six-second interval, and uses its answer throughout. Earlier attacks break ties in both sparse policies.

Pass the position distributions into the existing phrase_rule.py with its original thresholds and physical constraints. Export and verify the predicted timing and placements before comparing published notes. Pair equal pitches within 60 ms, one to one, then count equal string/fret pairs. Audio detection and source acquisition are excluded from video review timing.

## Full-song results

| Performer | Checkable | GAPS | One | Three | Dense | Individual requests | Dense requests | Dense cost | Dense review time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Davide L’Abbate | 254 | 185 | 206 | 206 | 204 | 204 | 28 | 0.423¢ | 8.7 seconds |
| Chris Whiteman | 494 | 370 | 350 | 363 | 370 | 372 | 38 | 0.566¢ | 9.1 seconds |
| Ilona Skowrońska | 876 | 626 | 654 | 656 | 658 | 667 | 80 | 1.212¢ | 15.2 seconds |
| Antoine Boyer | Unscored | — | — | — | — | — | 100 | 1.641¢ | 17.9 seconds |

Dense fixed 151 previously differing placements and spoiled 100 previously matching ones. Comparing only the first minute of each recording gives 395/550 for dense and 317/550 for GAPS. After 60 seconds the corresponding result is 836/1,073 and 864/1,073. One alignment crosses the 60-second boundary. These familiar recordings and published arrangements give a development comparison. Agreement does not establish which string the performer used.

On the three scored songs, the one- and three-snapshot routes each needed 83 requests. They cost 0.694¢ and 1.049¢ respectively. Three identical receipts were shared across those two routes. Dense had five transient request errors which succeeded on retry; all final questions received distributions. Nocturne's original timed dense pass reused two distinct sparse-prompt receipts by mistake. Replacing them with two fresh dense-prompt answers and mapping again took an additional 1.43 seconds, included in its time above. The final driver hashes prompt text, choice labels, media bytes and model for cache reuse. Provider costs and latency reflect this specific run.

Antoine's output preserves all 1,570 detected notes across 994 attacks and changes 131 placements. A wide camera shot and later close-ups give different views of the neck. The model's top fret-region probability was below 0.50 at 856 attacks. No independent published tab was loaded to score his fingerings. Ilona's video frequently cuts between camera angles. Davide's stable close-up and large fret markers give clearer landmarks than the smaller monochrome instrument in Chris's recording.

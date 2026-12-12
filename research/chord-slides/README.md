# Finding chord slides

Use this offline check to decide which chord changes to watch in slow motion. It reads the existing note events, ignores slide labels and prints candidates as JSON. It leaves the score and exports untouched.

```sh
python3 research/chord-slides/candidates.py path/to/score.json path/to/performance.mp4
python3 -m unittest discover -s research/chord-slides
```

The recording is optional. Audio analysis needs FFmpeg on the path and a recording that starts on the same clock as the score. The script uses Python's standard library and makes no model requests.

## Reading the results

- Two or more fretted strings must change by the same interval across consecutive attacks at most 250 ms apart. Each original note must last until within 45 ms of its next onset. Open strings and inconsistent pitch changes are excluded.
- `fretsByString` gives the start and end fret for each string. String 1 is the highest string. A negative `step` means a descending movement.
- `largest15msRiseDb` is the largest rise over 15 ms in the mixed recording near the landing. The measurement uses 20 ms windows from 60 ms before to 80 ms after the landing, starting no earlier than 30 ms after the original attack. A large increase can indicate a fresh pluck. A missing value means there was too little usable signal.
- Check whether the fretting hand moves with the shape and the picking hand stays still. Other strings and compression can mask the attack. The player draws a slash only when a note's explicit `slide_to_fret` matches the next fret on that string.

## Pilot observations

A scan of six arrangements found four parallel four-note shifts in [Chris Whiteman’s performance](https://youtubetoguitartabs.com/nocturne/?song=janKkHWiP38&t=36.7). Each rose one fret. The largest short increases near their landings were 0.5–1.4 dB. Three two-note changes in [Autumn Leaves](https://youtubetoguitartabs.com/nocturne/?song=ej95s3triFs-full&t=203.8) rose 11.2–12.9 dB near the landing and warrant a check for separate plucks.

These examples informed the search windows. They do not give an independent accuracy estimate. The method misses single-note slides, slow shifts, changes split across intervening notes and any slide for which the transcription missed an endpoint. A model or human reviewer still needs to distinguish a slide from a bend, a reattack or a new grip.

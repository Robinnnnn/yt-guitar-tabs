# Can video review catch a wrong note?

A cheap whole-song scan can reach errors that two audio detectors agree on, including a pluck they both miss. To test whether it can recognize those errors, we used two complete recordings and deliberately altered a copy of each draft. This was a note-detection experiment. A separate question is which string a guitarist used to play a correctly detected pitch.

## What Gemini saw and heard

We divided each performance into six-second segments with up to 0.75 seconds of additional context on either side. Gemini Decision 1 received the synchronized soundtrack, 10 fps video and the timed Basic Pitch draft. It gave one verdict per second, including silence and gaps between draft notes. The available choices were clean, unclear, missing or extra bass or upper note, and octave too high or low. The second detector, GAPS, provided independent comparison data and helped select controls. Its output was hidden from Gemini during the full-song scan.

| Recording | Basic Pitch notes | GAPS notes | Same pitch within 60 ms | Seconds Gemini flagged |
| --- | ---: | ---: | ---: | --- |
| [I’ll Be Home for Christmas](https://youtu.be/4fuF9uU26X8), 1:36 | 288 | 262 | 255 | 0:47 |
| [Chopin Nocturne](https://youtu.be/gIrNZxDOYUY), 4:35 | 1,005 | 923 | 871 | 0:21 and 3:59 |

Gemini called all three flags extra upper notes. It called the other 368 intervals clean, including three independently identified seconds of silence. We have no complete reference for the notes or strings in these performances. Agreement counts and clean votes therefore cannot establish accuracy.

We checked the three flags against the source audio. The Christmas flag covers two upper notes with distinct fundamentals. The Nocturne flag at 3:59 covers a C5 with a strong onset after a rest. Both flags contradict the recording. At 0:21 in the Nocturne, Basic Pitch lists a repeated G♯3 that GAPS leaves ringing. The evidence for a fresh pluck there is inconclusive. Gemini identified a second and register in each case, without identifying the individual pitch.

## Known edits on the same recordings

We kept the media identical, then removed eight well-supported attacks and inserted eight unsupported ones in a copy of the draft. The review received the same question, with the control key withheld. We compared each answer with its answer on the original recording and draft.

| Change | Correct direction and bass/upper register | Any discrepancy flagged |
| --- | ---: | ---: |
| Removed a sounding note | 0/8 | 0/8 |
| Inserted an unsupported note | 1/8 | 2/8 |

For example, removing a bass note at 0:16.33 in the Christmas performance still produced a clean verdict. Inserting an upper note at 0:33.84 produced the correct warning. The model gave identical answers in all 74 unchanged neighboring seconds. Consistency alone would have been a misleading quality metric here.

The 62 full-song requests cost **$0.0155158** and spanned 35.4 seconds with parallel requests. The 15 matched requests for inserted and removed notes cost another **$0.0037830**. These are reconciled inference charges. They exclude download, audio detection, clip preparation and compute.

In a separate control, we shifted real notes up or down one octave in the draft. Seven of the eight attacks could be changed without colliding with another pitch or exceeding the tested range. All seven edited seconds received a clean verdict. This arm cost $0.0017495.

## Asking about one pitch at a time

We then asked a narrower question on the same 16 inserted/removed pitches. Given the original audio, synchronized video and the marked time, did that particular pitch start there? The options were present, absent and unclear. Gemini accepted one of eight real attacks and rejected all eight invented ones. It never chose unclear. In a separate sample of 16 natural disagreements, chosen at regular intervals through each detector’s list on each song, it rejected all 16. Six matched the published arrangement within 60 ms. An arrangement match is supporting evidence and cannot certify the performed attack.

One example is audible at [1:02 in the Nocturne](https://youtu.be/gIrNZxDOYUY?t=62). GAPS detected an F♯3 attack at 1:02.47 that Basic Pitch missed. The recording has a sustained peak near 185 Hz, the frequency of F♯3, rising about 38 dB. The broad scan called this second clean, and the targeted check rejected F♯3. This supports the pitch independently of the arrangement. It does not identify the string.

These 32 requests cost $0.0011659. Across the whole-song scan, edited drafts, octave shifts and targeted checks, 116 unique receipts totaled **$0.0222142**.

## What this means for the app

Keep Gemini’s per-attack fingering suggestions in Analysis. These experiments tested its ability to judge *pitch and onset*, a different job. The error rate on known edits makes either new check unsuitable for automatic edits. In particular, rejecting every disputed attack would delete real notes. Improving detection and choosing a playable string remain separate problems.

Before training a new detector, compare the existing ones on the same annotated performances recorded directly and through a phone. Include a ringing bass under an arpeggio, genuine octave chords, and an open string followed by the same pitch played at a fret. Score missed and extra attacks, duration, and exact string separately. This would distinguish errors caused by the recording from a decoder discarding a usable signal. [Audio detector benchmarks](note-detector-comparison.md) · [Fretboard and fingering experiments](fingering-review.md)

[Per-event control and disagreement results](whole-song-note-cases.csv)

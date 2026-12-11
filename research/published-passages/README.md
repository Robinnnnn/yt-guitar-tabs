# Reproducing the published guitar passages

The three published tabs were prepared as individual transcriptions. The Tab Session catalog credits GPT-6.2 Astra for transcription. The archived runs contain Decisions 1 votes alongside recording-specific audio edits, fretboard measurements and explicit fingering choices. The saved Guitar Pro and MIDI files for all three recordings match the published downloads byte for byte. Their text tabs differ only by a trailing blank line. This verifies which artifacts shipped. Running a custom job on a new video requires deriving its evidence from scratch. [Published catalog](https://github.com/Robinnnnn/tab-session/blob/24f243a/public/data/songs.json)

- **Nocturne.** The opening revision checked 157 groups of notes in the first minute and changed 89 groups. At 1.50 seconds the pitch is B, the fretting hand spans frets 7–10 and the thumb releases a wound string. The editor assigned the D string at fret 9. Decisions 1’s highest individual vote was open B. The review also distinguished ringing harmonics from fresh plucks and recovered a missing bass note. The revision stores explicit string assignments and pitch corrections. Replaying those edits reproduces the passage using information specific to this recording. [Published opening revision](https://github.com/Robinnnnn/tab-session/commit/6a76654)
- **Have Yourself a Merry Little Christmas.** A fretboard map calibrated for this camera angle helped rank chord shapes. The audio pass checked whether a pitch had a fresh attack and removed octave overtones inconsistent with the visible grip. At 33.93 seconds the hand stays near the nut. At 81.36 seconds the four-note chord is played between frets 5 and 7. [Published tab](https://tabs.salmas.kim/gaps/?song=janKkHWiP38&tab=published)
- **I’ll Be Home for Christmas.** Basic Pitch supplied the initial notes. The transcription used 534 saved video observations, calibrated fret wires, edits to individual attacks, and explicit fingering and harmonic information for the ending. The final two high notes include both the stopped fret and where the harmonic is touched. [Published tab](https://tabs.salmas.kim/gaps/?song=4fuF9uU26X8&tab=published)

## Nine documented checks

These are diagnostic cases chosen because the original run recorded a reason for the assignment. They test whether a new export preserves those details. They do not estimate whole-song accuracy. Checks use source time within 60 milliseconds. The two Whiteman chords require every note on its published string, with no additional pitches at the attack. The harmonic checks require the touched fret as well as the string and stopped fret.

| Published passage | Checks | GAPS alone | Gemini Quick | Gemini + phrase | Gemini + phrase and first-minute Codex review |
|---|---:|---:|---:|---:|---:|
| Nocturne, four opening B notes | 4 | 1 | 1 | 1 | 4 |
| Have Yourself, two full chords | 2 | 1 | 1 | 1 | 1 |
| I’ll Be Home, ringing E-flat and final two harmonics | 3 | 1 | 1 | 1 | 1 |

The reviewed variant uses calibrated imagery on Nocturne. Its first-minute boundary also excludes the second Whiteman chord and both final Davide harmonics. The published versions pass all nine by construction. The observations make the failed cases actionable, but matching them cannot establish better transcription of an unfamiliar song.

Run the checker on a full-length score from a custom job or comparison export:

```sh
python3 research/published-passages/check.py gIrNZxDOYUY /path/to/score.json
```

## Custom generation target

Start from the deployed note detector. Test whether audio evidence can distinguish an extra overtone, a missing pluck or a ringing string. Use the original video around the attack to locate the fretting hand relative to the fret wires and to see which string the picking hand released. Evaluate competing fingerings over the phrase, preserving open strings and sustained notes. An uncertain decision keeps the draft. A harmonic correction needs an export that carries the touch instruction.

Run the current custom generator and the proposed revision on identical recordings. Keep these nine passages as regression checks and reserve other players with independent annotations for the improvement claim. Score missed and extra notes separately from string and fret choices. Record fixes, newly introduced errors, runtime and cost before making a default change. [Independent detector benchmark](../note-detector-comparison.md) · [Six-player fingering experiment](../phrase-position/quick-confirm/README.md)

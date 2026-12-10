# Can we remove overtones without deleting played notes?

A plucked bass string produces overtones at higher pitches. A detector sometimes puts an extra note in the tab at one of those pitches. The difficulty is that a guitarist can also play the bass and its octave on two strings at once.

We tested three ways to remove likely extra notes from the released Spotify Basic Pitch pipeline. On 160 fresh GuitarSet recordings, the most selective filter removed **38 extra notes and one real note**. That fixed **1.1% of 3,533 extra detections**. It left all 18 extras in the classical guitar clip that prompted the study. The production detector retains its existing settings.

| Method, on the same 160 recordings | Extra notes removed | Real notes lost | Of those, upper notes of real octaves lost |
| --- | ---: | ---: | ---: |
| Drop weak, short upper notes near a stronger lower note | 151 | 105 | 83 |
| Use a learned score from the microphone audio | 290 | 144 | 101 |
| Use the same score only among single-note neighbors | 38 | 1 | 1 |

The released detector found 18,545 of 25,454 annotated attacks, added 3,533 extras and missed 6,909. All three experimental methods only delete detections, so they cannot recover missed attacks. All inference ran locally, with **$0 in external model charges**. [Per-recording results](note-detection-recordings.csv)

## How we checked

The detector used only the microphone mix. The reference came from GuitarSet’s string-by-string pickup annotations. We paired each annotated attack with at most one detected attack of the same MIDI pitch within 60 ms, maximizing the number of matches before minimizing timing error. We repeated alignment after each filter. An “extra” here is a detection without a reference match. The dataset’s annotations do have documented errors. [GuitarSet dataset and attribution](https://zenodo.org/records/3371780)

- We froze 20 recordings per guitarist across five accompaniment-pattern families (BN1, Funk2, Jazz3, Rock1 and SS3). We trained on two guitarists, selected a threshold on two others and evaluated on the final two. In this initial 40-recording evaluation, the simple rule removed 59 extras and 28 real notes. The learned score removed 86 extras and 38 real notes. No threshold on the validation set met the predeclared requirement of at least ten extras removed with at least 95% correct deletions.
- The initial results suggested single-note passages might be easier. We specified a new rule and tested it on **80 additional excerpts** from the evaluation guitarists, using different accompaniment-pattern families. It removed 26 extras and zero real notes. Applying that frozen rule to **80 fresh recordings** from the validation guitarists removed 12 extras and one real note. The rule had required zero genuine octave losses to move forward. The same loss appeared at every matching tolerance we checked, from 40 to 180 ms. None of the other 38 removals had a reference of the same pitch within 180 ms.
- The one lost note occurred in a passage labeled *solo*. At 25.17 s in GuitarSet recording 02_Funk3-112-C#_solo, the reference shows G♯2, C3 and G♯3 sounding together. Although its neighbors were single notes, the filter discarded G♯3. Its onset was just 6 ms from the reference. On all 160 recordings the restricted filter kept every matched open string and 841 of 842 matched upper notes of octave pairs.

## What the filters used

Eligible upper pitches lay 12, 19, 24, 28 or 31 semitones above another detected pitch starting within 60 ms. The simple rule removed an upper note when its strength was at most 0.50, the lower note was at least 0.10 stronger, their starts were within 35 ms and the upper duration was no longer than the lower duration. The released detector already screens some weak harmonics; these are additional checks on notes that survived.

The learned filter used detector strengths, durations, onset differences, local note counts and the first five spectral partials around the attack. It used histogram gradient boosting with 60 iterations, up to nine leaves per tree and a minimum leaf size of 20. The exploratory cutoff was 0.50. The final experiment required single-note context. Within 0.75 s on either side, excluding the central 75 ms either way, there had to be at least four neighboring attacks, all containing exactly one detected pitch. Notes starting within 40 ms of a group’s first note counted as a single attack. Arrangement labels were used only to analyze the outcome.

## Two guitar videos

On 15 seconds of *Romance de Amor*, all 36 notes in the player’s own tab matched the baseline detector, which also returned 18 extras. The simple rule removed three octave E notes and one B above the low E, leaving 14 extras and all 36 authored notes. The learned and context-restricted filters removed nothing. On the fast electric sweep, every method preserved all 57 baseline matches. That clip has only a partially aligned reference, so its other detections cannot all be classified as erroneous. [Classical performance and authored tab](https://www.youtube.com/watch?v=GA4mMvBHTAc&t=113s) · [Electric exercise and score](https://zenodo.org/records/10075352)

## Bass durations

On the original 40 evaluation recordings, 906 of 1,212 low-register reference attacks matched within 50 ms. Among the 66 matched bass notes whose reference lasted at least one second, 51 ended more than 50 ms early, with a median shortfall of 327 ms. Extending a note by up to 250 ms while the microphone still showed energy at its pitch reduced average absolute duration error for long notes from 487 to 453 ms. It slightly worsened shorter notes, and the overall improvement was under 1 ms. Neither filter nor duration extension was deployed.

On the classical clip, the first low E was written to ring for a bar (4.23 s). Its detector duration was 2.69 s. An extra G2 was assigned to the same string, shortening the exported E to 1.35 s. The duration experiment respected string occupancy and left it there. Written sustain describes musical intent; GuitarSet offset times are estimated from recorded string signals.

The next audio comparison should include a detector that can **recover missed attacks** as well as suppress extras. Evaluate it against the same note lists and keep genuine octave chords and sustained bass as separate checks.

# Does choosing neighboring fingerings together help?

The conservative joint rule tied the audio mapper on two previously studied excerpts. A more permissive rule fixed the electric example that motivated the experiment, but sacrificed another correct fingering to do so. It also produced new stretches elsewhere and performed worse on three full-song replays. We kept this out of production.

## The two-excerpt comparison

We reused all 95 Gemini Decision 1 hand-location responses from the [four-model comparison](../video-decision-models.md). An independent audit reproduced the exported positions, compared every overlapping note pair and checked the optimal solutions. Additional inference charges were **$0**.

All 126 detected notes participated, including notes outside the scored set. We scored exact string and fret on 93 equal-pitch onsets previously aligned within 60 ms to the performers’ authored tabs. Candidate fingerings, pitches, onset and end times, chords and open-string assignments were frozen. Images and published labels were unavailable to the selection code. Each change conserves the detected pitch; all results keep ringing notes on distinct strings.

| Selection rule | Electric sweep / 57 | Romance de Amor / 36 | Matches gained / lost vs audio |
| --- | ---: | ---: | ---: |
| Audio-only draft | 28 | 34 | 0 / 0 |
| Accept strong Gemini winners one at a time | 28 | 34 | 0 / 0 |
| Accept strong winners together | 28 | 34 | 0 / 0 |
| Allow a weaker winner to free a string for a strong neighbor | 28 | 34 | 0 / 0 |
| Explore all fretted choices, one note at a time | 28 | 34 | 2 / 2 |
| Explore all fretted choices across a phrase | 31 | 34 | 10 / 7 |

**Planned test.** A strong alternative had to win at least 50% of the choice probability with a 10-point lead. We tested considering all such moves together, then allowing a lower-confidence first choice to vacate a string required by a stronger move. Both joint versions produced exactly the same positions as the one-at-a-time rule. The four electric changes relative to audio included three unaligned notes and one move between two positions that both differed from the reference.

**Exploratory follow-up.** After seeing a third note block the motivating pair, we allowed lower-ranked fretted alternatives. We maximized the sum of the log probabilities of the chosen positions across the whole excerpt. Each note with a fretted baseline and a concrete fretted winner could use any fretted option it had been offered. Open or unclear winners kept the baseline. With the same options and scores, whole-phrase selection gained eight reference matches and lost five directly against chronological selection. All net improvement came from the electric sweep. This was a retrospective experiment on familiar footage.

### The three notes around 2.10 seconds

| Time | Note | Audio-only tab | Exploratory phrase result | Authored tab |
| --- | --- | --- | --- | --- |
| 1.834 s | E3 | A string, fret 7 | Low E string, fret 12 | A string, fret 7 |
| 1.987 s | F♯3 | D string, fret 4 | A string, fret 9 | A string, fret 9 |
| 2.103 s | A3 | G string, fret 2 | D string, fret 7 | D string, fret 7 |

The F♯3 still occupied the D string for 58 ms when the A3 started. Moving the F♯3 required the A string, which the preceding E3 still occupied for 11.61 ms. There was no legal two-note fix with those durations. The exploratory solver moved the E3 to a position with only 5.7% of the vote. That freed both later notes, for two gains and one loss against the score.

Avoiding string collisions still permits awkward reaches. At 4.51 seconds in the sweep, the phrase rule left fret 19 on the B string ringing against fret 10 on the high E string for 58 ms. The audio-only tab spanned one fret there. We did not constrain hand stretch in the phrase optimization; this is a limitation even where its scores improved.

## Three full songs with a different video question

As a separate transfer check, we reused earlier Gemini votes on proposed fingerings rather than the two-excerpt hand-location prompt. We restored each audio-only baseline and verified that the archived runner versions preserved its note ends through review and export. All alignments and published reference tabs are the same across conditions. A reference match here does not establish the performed string.

| Published arrangement | Aligned | Audio | Strong one at a time | Strong together | Strong + weaker neighbor | All choices one at a time | All choices together |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| I’ll Be Home for Christmas | 266 | 167 | 173 | 174 | 178 | 183 | 174 |
| Have Yourself a Merry Little Christmas | 553 | 383 | 387 | 387 | 383 | 381 | 379 |
| Nocturne | 968 | 792 | 799 | 799 | 802 | 764 | 742 |
| **Total** | **1,787** | **1,342** | **1,359** | **1,360** | **1,363** | **1,328** | **1,295** |

The conservative supporting-neighbor rule added four matches over strong chronological selection in aggregate, with a four-match regression on Have Yourself a Merry Little Christmas. The permissive all-choice phrase rule lost 33 matches against its chronological counterpart (21 gained, 54 lost). It lost 47 against the audio mapper (96 gained, 143 lost). These totals use a different prompt and type of reference and should not be pooled with the 93-note experiment.

## Reproduce the two-excerpt result

Run `python3 research/joint-fingerings/replay.py` from the repository root. The replay needs the Python standard library and the [frozen note and vote table](attacks.csv). The file includes references for scoring. The solvers receive only the input notes and available choices. [Electric recording and authored exercise](https://zenodo.org/records/10075352) · [Classical performance with synchronized tab](https://www.youtube.com/watch?v=GA4mMvBHTAc&t=113s)

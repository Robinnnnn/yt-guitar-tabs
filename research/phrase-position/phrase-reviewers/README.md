# Reviewers on the same guitar frames

Each reviewer saw the same three ten-second openings. Each received a list of fixed pitches and attack times, the guitar tuning, and timestamped images of both hands. The stills included the closest source frame to each attack and surrounding frames sampled at four per second. The images were cropped to the instrument by a researcher. The experiment tests the reviewer once this evidence is supplied. Full automation of the crop was outside this trial.

The reviewer chose the string. We inferred each fret from the fixed pitch and applied the same playability rules to every reviewer. Missing answers and abstentions kept their GAPS fingering. The mapper reconciled simultaneous and sustained notes so a string could not play two notes at once. Of 74 proposed notes, 69 could be matched by pitch and time to the published arrangement. All scores below use those same 69.

| Reviewer | Merry Little Christmas, 17 checked | I’ll Be Home, 32 checked | Nocturne, 20 checked | Total matches | Fixed | Spoiled | Cost for three clips | Wall time for three clips |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| GAPS before review | 12 | 25 | 6 | 43 | — | — | — | — |
| Codex GPT-6.2 Sol, xhigh | 15 | 30 | 19 | 64 | 22 | 1 | Through chat, no itemized API charge | 277 seconds |
| Gemini 4 Neon | 15 | 30 | 19 | 64 | 22 | 1 | $1.217 | 380 seconds |
| Claude Opus 5.5 | 15 | 22 | 6 | 43 | 11 | 11 | $0.390 | 77 seconds |
| GLM 5.3 Flash | 14 | 25 | 6 | 45 | 2 | 0 | $0.093 | 477 seconds |

The OpenRouter calls ran concurrently. Codex reviewed the same packets in one fresh through-chat session. Cost includes two Opus retries for missing rows. GLM returned no final answer for 34 targets on one clip after reaching its provider’s output limit. Those targets kept their GAPS assignments. Generation receipts confirmed $1.70018621 for the 11 paid calls. Preparing the packets took another 24 seconds, shared by every reviewer. These wall times and prices apply to the tested clips. Website playback reads precomputed exports.

## What the dedicated route measures

On the first minute of each of the three showcase recordings, GAPS alone matched 317 of 550 checkable fingerings. Using Gemini Decisions 1 to estimate hand position and the phrase mapper to choose the strings raised that to 383. A second Decisions pass reached 403. A separate through-chat review on GAPS reached 462, and applying the same review to the Gemini phrase tab reached 470. The earlier Codex review used different frame packets, including calibrated frames on Nocturne. Compare the four reviewer rows above for a matched-input test. The original published arrangement is the default view on Nocturne.

These scores measure agreement with an arrangement. They cannot establish exact finger contacts on every frame. Three short openings are too small a sample to rank models across guitar performances. For the lower-cost Decisions pipeline, the [six-player test](../quick-confirm/README.md) and [full songs](../batched/README.md) cover longer and more varied material.

[Model output counts](metrics.json) · [Packet and source hashes](inputs.json) · [Live comparisons](https://youtubetoguitartabs.com/gaps/?song=gIrNZxDOYUY)

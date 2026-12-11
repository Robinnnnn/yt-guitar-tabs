# Can a second model settle a disagreement about a guitar note?

**Keep the GAPS decision when the detectors disagree.** We put four Decisions models and six general-purpose audio models through the same listening test. Gemini 4 Carbon was the only one that improved the first set. It fixed three mistakes and introduced one. On 42 reserved disagreements, it fixed one mistake and introduced eight.

The question was whether a guitarist plucked a particular note at a particular instant. Basic Pitch and GAPS had already analyzed the recording and disagreed about that note. We let each model hear the original followed by two versions of the same phrase. One included the disputed note and the other left it out. The models knew which version contained the note. We used independent string-pickup annotations to check their answers.

## First test on 22 disputed notes

GAPS already had **16 correct**. “Fixed” counts a wrong draft decision the model corrected. “New mistakes” counts a right draft decision it overturned. If the model gave an unclear or unusable reply, the draft kept its original choice. Cost covers one comparison on each of these 22 notes. Typical time is the median time for one comparison.

| Model | Clear answers | Fixed | New mistakes | Correct out of 22 | Cost for 22 | Typical time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gemini 4 Carbon | 22 | 3 | 1 | 18 | $0.2413 | 9.9 s |
| OpenAI GPT Audio | 20 | 3 | 5 | 14 | $0.0811 | 0.9 s |
| Gemini 3.8 Flash | 22 | 3 | 7 | 12 | $0.0670 | 7.7 s |
| Gemini Decisions 1 | 22 | 5 | 9 | 12 | $0.0030 | 0.7 s |
| HeyGen Decision 1 Turbo | 22 | 4 | 8 | 12 | $0.0035 | 1.8 s |
| Mistral Voxtral Small | 22 | 5 | 9 | 12 | $0.0203 | 0.9 s |
| Clef Omni | 22 | 3 | 8 | 11 | $0.0065 | 0.8 s |
| HeyGen Decision 1 | 22 | 4 | 9 | 11 | $0.0054 | 1.8 s |
| Qwen 3.8 Omni Flash | 19 | 2 | 8 | 10 | $0.0975 | 161.7 s |
| OpenAI GPT Audio Mini | 21 | 2 | 10 | 8 | $0.0041 | 0.9 s |

GAPS was right on all ten acoustic disputes in this first test. It was right on six of the twelve electric disputes. We selected by recording, time and which detector proposed the note. The proportion of difficult cases in a whole song can differ.

## Checking the winner on 42 more disputes

We selected the general model with the largest improvement under a rule written before scoring. The second set came from the same recordings and players, with 20 additional acoustic disputes and 22 electric ones.

| Method on the reserved disputes | Fixed | New mistakes | Correct out of 42 |
| --- | ---: | ---: | ---: |
| Keep GAPS | 0 | 0 | 36 |
| Follow Gemini 4 Carbon | 1 | 8 | 29 |
| Follow Carbon only when it agrees with itself after swapping the previews | 1 | 4 | 33 |

The extra context helped Carbon compared with asking it about the original by itself. The original-only question left 16 of the 42 correct. Playing both previews raised that to 29. Keeping GAPS still did better at 36.

On the reserved acoustic disputes Carbon fixed one error and introduced five. On the reserved electric disputes it introduced three errors and fixed none.

Carbon passed both synthetic checks in both preview orders and kept the same musical answer on all 22 initial disputes. That consistency and its two-note gain made it worth testing on the reserved cases. Across all 64 pickup disputes, following Carbon left 47 correct. Keeping GAPS left 52 correct. The shared set selected the winner, so the reserved result is the better guide for deciding whether to use it.

## What the extra context bought

On the full 64-dispute test, **Gemini Decisions 1** got 33 right when asked directly about the original and 38 right after hearing the previews. With the previews it repaired 10 of the 12 mistakes in the draft, then overturned 24 decisions the draft already had right. In a fresh request with the preview order reversed, it changed its musical answer on 39 of the 64. It picked the first preview 52 times in the original order and 49 times in the reversed order.

The artificial controls help distinguish two failure modes. Gemini Decisions picked the preview with the target note even when we removed that note from the original. Both Gemini 3.8 Flash and Gemini 4 Carbon correctly distinguished the two originals in both preview orders. The real recordings still required matching a particular attack to other notes the guitarist played. On 25 of the 67 scored disputes, the detector that omitted the attack already had the same pitch ringing at that moment.

## Cost, recordings and score files

All ten models together returned **1,038 responses**. OpenRouter reported a total charge of **$5.043566**. The first request started **14 minutes 35 seconds** before the last response arrived, with requests running in parallel. This includes the easy controls, both preview orders, source-only questions and the extra tests on Gemini Decisions and Carbon. Rendering took another 14.65 seconds locally.

The main scores cover five acoustic guitarists and one electric guitarist. The separate Sky Guitar lesson cases use the performer's published arrangement with timing checked against the recording. The Nocturne example has no independent answer. Neither contributes to the pickup totals. [Recordings, inputs and playable controls](methods.md) · [Counts for every recording and method](tables.md) · [Costs and runtime](billing.md) · [Frozen protocol](protocol.md)

To reproduce the scores without API calls, download [the case labels and model choices](evidence.json) and [the scorer](score.py), then run `python3 score.py --evidence evidence.json --output scores`.

A follow-up used a Codex subagent and Claude Opus 5.5 to judge pictures of the same guitar sounds. On the 42 reserved disputes, Sol got 31 right, Opus got 21, and GAPS alone got 36. [Sol and Opus follow-up](visual-followup/README.md)

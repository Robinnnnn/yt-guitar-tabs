# API cost and runtime

## Shared sample

The common test scheduled 24 disputes for each model, including the unscored Nocturne illustration. Each dispute had three questions, one about the original recording and one for each order of the two previews.

| Model or run | Planned | Returned | Valid answers | Receipts | Cost | Wall span (s) | Median request (s) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Gemini Decision 1 | 72 | 72 | 72 | 72 | $0.007908 | 21.96 | 0.68 |
| Clef Omni | 72 | 72 | 72 | 72 | $0.016715 | 14.47 | 0.71 |
| HeyGen Decision 1 | 72 | 72 | 72 | 72 | $0.014075 | 30.19 | 1.73 |
| HeyGen Decision 1 Turbo | 72 | 72 | 72 | 72 | $0.009048 | 30.98 | 1.72 |
| Gemini 3.8 Flash | 72 | 72 | 72 | 72 | $0.245549 | 324.97 | 7.84 |
| Gemini 4 Carbon | 72 | 72 | 72 | 72 | $1.138860 | 573.99 | 9.97 |
| Voxtral Small 24B | 72 | 72 | 72 | 72 | $0.051729 | 317.55 | 0.91 |
| GPT Audio | 72 | 72 | 64 | 72 | $0.207398 | 319.58 | 0.89 |
| GPT Audio Mini | 72 | 72 | 70 | 72 | $0.011052 | 318.56 | 0.84 |
| Qwen 3.8 Omni Flash | 72 | 72 | 72 | 72 | $0.221993 | 552.56 | 108.51 |
| All models | 720 | 720 | 710 | 720 | $1.924328 | 574.01 | 1.43 |

## All runs

| Model or run | Planned | Returned | Valid answers | Receipts | Cost | Wall span (s) | Median request (s) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Shared sample | 720 | 720 | 710 | 720 | $1.924328 | 574.01 | 1.43 |
| Synthetic controls | 60 | 60 | 60 | 60 | $0.109315 | 285.97 | 1.59 |
| Additional Gemini Decisions cases | 132 | 132 | 132 | 132 | $0.014495 | 21.80 | 0.68 |
| Gemini 4 Carbon pickup-annotated holdout | 126 | 126 | 126 | 125 | $2.995428 | 451.73 | 10.24 |
| Everything | 1038 | 1038 | 1028 | 1037 | $5.043566 | 875.25 | 1.49 |

OpenRouter returned generation IDs for 1038 responses. 1038 had reported charges. The generation lookup independently confirmed 1037 charges. The balance uses the charges originally reported by the API. Totals use each generation ID once. An answer counted as valid if it matched an allowed option, including “unclear.”

Wall span runs from the first observed request start to the final response in the group, including queueing, retries recorded within a request, and gaps between runs. Requests from different models ran concurrently. The total uses timestamps across all runs. The CSV also gives the union of intervals when at least one recorded request was active. Durations measure client-observed inference calls. Local preparation and separate receipt lookups are excluded.

The CSV splits additional calls by model and gives their counts and exact charges in US dollars.

# Listening-test counts

Each scored case asks whether a specific guitar pitch had a new attack. A fix changes a wrong GAPS decision to a correct one. A new mistake changes a correct GAPS decision to a wrong one. An unclear or unavailable answer keeps the GAPS decision. “Usable” counts cases in which the rule gives a clear answer, including cases where it agrees with GAPS. The final correct count equals the GAPS correct count plus fixes minus new mistakes.

The pickup benchmarks use five acoustic GuitarSet performers and six electric Guitar-TECHS excerpts from one performer. The shared sample contains one case per available detector direction per recording. The complete Gemini Decisions sample contains up to three. Sky Guitar uses a performed instructional arrangement with timing checked against the audio. Its three sampled disputes come from a repeated E3 pattern.

## Full pickup sample

| Model | Rule | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct |
|---|---|---|---|---|---|---|---|---|
| gemini-decision-1 | Original only | 64 | 52 | 64 | 0 | 7 | 26 | 33 |
| gemini-decision-1 | First preview order | 64 | 52 | 64 | 0 | 10 | 24 | 38 |
| gemini-decision-1 | Reversed preview order | 64 | 52 | 64 | 0 | 3 | 26 | 29 |
| gemini-decision-1 | Both orders agree | 64 | 52 | 25 | 39 | 3 | 9 | 46 |
| gemini-decision-1 | Both orders agree with probability rule | 64 | 52 | 5 | 59 | 1 | 1 | 52 |

## Full pickup sample with previews reversed

| Model | Checked | Both orders clear | Reversed musical answer | Changed between clear and unclear | Chose A in first order | Chose A in reversed order | First order fixed vs original-only | First order spoiled vs original-only |
|---|---|---|---|---|---|---|---|---|
| gemini-decision-1 | 64 | 64 | 39 | 0 | 52 | 49 | 23 | 18 |

## Shared pickup sample

| Model | Rule | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct |
|---|---|---|---|---|---|---|---|---|
| clef-omni | Original only | 22 | 16 | 22 | 0 | 3 | 8 | 11 |
| clef-omni | First preview order | 22 | 16 | 22 | 0 | 3 | 8 | 11 |
| clef-omni | Reversed preview order | 22 | 16 | 22 | 0 | 3 | 8 | 11 |
| clef-omni | Both orders agree | 22 | 16 | 22 | 0 | 3 | 8 | 11 |
| clef-omni | Both orders agree with probability rule | 22 | 16 | 21 | 1 | 3 | 7 | 12 |
| gemini-3.8-flash | Original only | 22 | 16 | 22 | 0 | 4 | 8 | 12 |
| gemini-3.8-flash | First preview order | 22 | 16 | 22 | 0 | 3 | 7 | 12 |
| gemini-3.8-flash | Reversed preview order | 22 | 16 | 22 | 0 | 3 | 7 | 12 |
| gemini-3.8-flash | Both orders agree | 22 | 16 | 20 | 2 | 2 | 7 | 11 |
| gemini-4-carbon | Original only | 22 | 16 | 22 | 0 | 3 | 4 | 15 |
| gemini-4-carbon | First preview order | 22 | 16 | 22 | 0 | 3 | 1 | 18 |
| gemini-4-carbon | Reversed preview order | 22 | 16 | 22 | 0 | 3 | 1 | 18 |
| gemini-4-carbon | Both orders agree | 22 | 16 | 22 | 0 | 3 | 1 | 18 |
| gemini-decision-1 | Original only | 22 | 16 | 22 | 0 | 3 | 9 | 10 |
| gemini-decision-1 | First preview order | 22 | 16 | 22 | 0 | 5 | 9 | 12 |
| gemini-decision-1 | Reversed preview order | 22 | 16 | 22 | 0 | 1 | 8 | 9 |
| gemini-decision-1 | Both orders agree | 22 | 16 | 11 | 11 | 1 | 5 | 12 |
| gemini-decision-1 | Both orders agree with probability rule | 22 | 16 | 1 | 21 | 0 | 0 | 16 |
| heygen-decision-1 | Original only | 22 | 16 | 22 | 0 | 3 | 8 | 11 |
| heygen-decision-1 | First preview order | 22 | 16 | 22 | 0 | 4 | 9 | 11 |
| heygen-decision-1 | Reversed preview order | 22 | 16 | 22 | 0 | 2 | 6 | 12 |
| heygen-decision-1 | Both orders agree | 22 | 16 | 9 | 13 | 2 | 2 | 16 |
| heygen-decision-1 | Both orders agree with probability rule | 22 | 16 | 3 | 19 | 1 | 1 | 16 |
| heygen-decision-1-turbo | Original only | 22 | 16 | 22 | 0 | 3 | 8 | 11 |
| heygen-decision-1-turbo | First preview order | 22 | 16 | 22 | 0 | 4 | 8 | 12 |
| heygen-decision-1-turbo | Reversed preview order | 22 | 16 | 22 | 0 | 2 | 6 | 12 |
| heygen-decision-1-turbo | Both orders agree | 22 | 16 | 10 | 12 | 2 | 2 | 16 |
| heygen-decision-1-turbo | Both orders agree with probability rule | 22 | 16 | 3 | 19 | 1 | 1 | 16 |
| voxtral-small-24b-2507 | Original only | 22 | 16 | 15 | 7 | 2 | 6 | 12 |
| voxtral-small-24b-2507 | First preview order | 22 | 16 | 22 | 0 | 5 | 9 | 12 |
| voxtral-small-24b-2507 | Reversed preview order | 22 | 16 | 22 | 0 | 1 | 7 | 10 |
| voxtral-small-24b-2507 | Both orders agree | 22 | 16 | 0 | 22 | 0 | 0 | 16 |
| gpt-audio | Original only | 22 | 16 | 9 | 13 | 0 | 4 | 12 |
| gpt-audio | First preview order | 22 | 16 | 20 | 2 | 3 | 5 | 14 |
| gpt-audio | Reversed preview order | 22 | 16 | 20 | 2 | 4 | 10 | 10 |
| gpt-audio | Both orders agree | 22 | 16 | 13 | 9 | 3 | 5 | 14 |
| gpt-audio-mini | Original only | 22 | 16 | 10 | 12 | 1 | 4 | 13 |
| gpt-audio-mini | First preview order | 22 | 16 | 21 | 1 | 2 | 10 | 8 |
| gpt-audio-mini | Reversed preview order | 22 | 16 | 20 | 2 | 3 | 5 | 14 |
| gpt-audio-mini | Both orders agree | 22 | 16 | 15 | 7 | 2 | 5 | 13 |
| qwen3.8-omni-flash | Original only | 22 | 16 | 22 | 0 | 3 | 7 | 12 |
| qwen3.8-omni-flash | First preview order | 22 | 16 | 19 | 3 | 2 | 8 | 10 |
| qwen3.8-omni-flash | Reversed preview order | 22 | 16 | 20 | 2 | 4 | 10 | 10 |
| qwen3.8-omni-flash | Both orders agree | 22 | 16 | 11 | 11 | 1 | 6 | 11 |

## Shared pickup sample with previews reversed

| Model | Checked | Both orders clear | Reversed musical answer | Changed between clear and unclear | Chose A in first order | Chose A in reversed order | First order fixed vs original-only | First order spoiled vs original-only |
|---|---|---|---|---|---|---|---|---|
| clef-omni | 22 | 22 | 0 | 0 | 9 | 13 | 0 | 0 |
| gemini-3.8-flash | 22 | 22 | 2 | 0 | 12 | 8 | 4 | 4 |
| gemini-4-carbon | 22 | 22 | 0 | 0 | 8 | 14 | 5 | 2 |
| gemini-decision-1 | 22 | 22 | 11 | 0 | 18 | 15 | 8 | 6 |
| heygen-decision-1 | 22 | 22 | 13 | 0 | 15 | 20 | 6 | 6 |
| heygen-decision-1-turbo | 22 | 22 | 12 | 0 | 14 | 20 | 6 | 5 |
| voxtral-small-24b-2507 | 22 | 22 | 22 | 0 | 22 | 22 | 5 | 5 |
| gpt-audio | 22 | 18 | 5 | 2 | 10 | 5 | 5 | 3 |
| gpt-audio-mini | 22 | 19 | 4 | 2 | 12 | 10 | 2 | 7 |
| qwen3.8-omni-flash | 22 | 17 | 6 | 5 | 6 | 9 | 6 | 8 |

## Reserved pickup cases

| Model | Rule | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct |
|---|---|---|---|---|---|---|---|---|
| gemini-4-carbon | Original only | 42 | 36 | 42 | 0 | 1 | 21 | 16 |
| gemini-4-carbon | First preview order | 42 | 36 | 42 | 0 | 1 | 8 | 29 |
| gemini-4-carbon | Reversed preview order | 42 | 36 | 42 | 0 | 1 | 7 | 30 |
| gemini-4-carbon | Both orders agree | 42 | 36 | 35 | 7 | 1 | 4 | 33 |

## Reserved pickup cases with previews reversed

| Model | Checked | Both orders clear | Reversed musical answer | Changed between clear and unclear | Chose A in first order | Chose A in reversed order | First order fixed vs original-only | First order spoiled vs original-only |
|---|---|---|---|---|---|---|---|---|
| gemini-4-carbon | 42 | 42 | 7 | 0 | 29 | 16 | 15 | 2 |

## Full results for each source collection

| Collection | Model | Rule | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct |
|---|---|---|---|---|---|---|---|---|---|
| GuitarSet | gemini-decision-1 | Original only | 30 | 26 | 30 | 0 | 3 | 13 | 16 |
| GuitarSet | gemini-decision-1 | First preview order | 30 | 26 | 30 | 0 | 3 | 15 | 14 |
| GuitarSet | gemini-decision-1 | Reversed preview order | 30 | 26 | 30 | 0 | 1 | 12 | 15 |
| GuitarSet | gemini-decision-1 | Both orders agree | 30 | 26 | 15 | 15 | 1 | 7 | 20 |
| GuitarSet | gemini-decision-1 | Both orders agree with probability rule | 30 | 26 | 5 | 25 | 1 | 1 | 26 |
| GuitarTECHS | gemini-decision-1 | Original only | 34 | 26 | 34 | 0 | 4 | 13 | 17 |
| GuitarTECHS | gemini-decision-1 | First preview order | 34 | 26 | 34 | 0 | 7 | 9 | 24 |
| GuitarTECHS | gemini-decision-1 | Reversed preview order | 34 | 26 | 34 | 0 | 2 | 14 | 14 |
| GuitarTECHS | gemini-decision-1 | Both orders agree | 34 | 26 | 10 | 24 | 2 | 2 | 26 |
| GuitarTECHS | gemini-decision-1 | Both orders agree with probability rule | 34 | 26 | 0 | 34 | 0 | 0 | 26 |
| Sky Guitar | gemini-decision-1 | Original only | 3 | 3 | 3 | 0 | 0 | 0 | 3 |
| Sky Guitar | gemini-decision-1 | First preview order | 3 | 3 | 3 | 0 | 0 | 0 | 3 |
| Sky Guitar | gemini-decision-1 | Reversed preview order | 3 | 3 | 3 | 0 | 0 | 3 | 0 |
| Sky Guitar | gemini-decision-1 | Both orders agree | 3 | 3 | 0 | 3 | 0 | 0 | 3 |
| Sky Guitar | gemini-decision-1 | Both orders agree with probability rule | 3 | 3 | 0 | 3 | 0 | 0 | 3 |

## Shared results for each source collection

| Collection | Model | Rule | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct |
|---|---|---|---|---|---|---|---|---|---|
| GuitarSet | clef-omni | Original only | 10 | 10 | 10 | 0 | 0 | 5 | 5 |
| GuitarSet | clef-omni | First preview order | 10 | 10 | 10 | 0 | 0 | 5 | 5 |
| GuitarSet | clef-omni | Reversed preview order | 10 | 10 | 10 | 0 | 0 | 5 | 5 |
| GuitarSet | clef-omni | Both orders agree | 10 | 10 | 10 | 0 | 0 | 5 | 5 |
| GuitarSet | clef-omni | Both orders agree with probability rule | 10 | 10 | 10 | 0 | 0 | 5 | 5 |
| GuitarTECHS | clef-omni | Original only | 12 | 6 | 12 | 0 | 3 | 3 | 6 |
| GuitarTECHS | clef-omni | First preview order | 12 | 6 | 12 | 0 | 3 | 3 | 6 |
| GuitarTECHS | clef-omni | Reversed preview order | 12 | 6 | 12 | 0 | 3 | 3 | 6 |
| GuitarTECHS | clef-omni | Both orders agree | 12 | 6 | 12 | 0 | 3 | 3 | 6 |
| GuitarTECHS | clef-omni | Both orders agree with probability rule | 12 | 6 | 11 | 1 | 3 | 2 | 7 |
| Sky Guitar | clef-omni | Original only | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | clef-omni | First preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | clef-omni | Reversed preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | clef-omni | Both orders agree | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | clef-omni | Both orders agree with probability rule | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| GuitarSet | gemini-3.8-flash | Original only | 10 | 10 | 10 | 0 | 0 | 4 | 6 |
| GuitarSet | gemini-3.8-flash | First preview order | 10 | 10 | 10 | 0 | 0 | 3 | 7 |
| GuitarSet | gemini-3.8-flash | Reversed preview order | 10 | 10 | 10 | 0 | 0 | 3 | 7 |
| GuitarSet | gemini-3.8-flash | Both orders agree | 10 | 10 | 10 | 0 | 0 | 3 | 7 |
| GuitarTECHS | gemini-3.8-flash | Original only | 12 | 6 | 12 | 0 | 4 | 4 | 6 |
| GuitarTECHS | gemini-3.8-flash | First preview order | 12 | 6 | 12 | 0 | 3 | 4 | 5 |
| GuitarTECHS | gemini-3.8-flash | Reversed preview order | 12 | 6 | 12 | 0 | 3 | 4 | 5 |
| GuitarTECHS | gemini-3.8-flash | Both orders agree | 12 | 6 | 10 | 2 | 2 | 4 | 4 |
| Sky Guitar | gemini-3.8-flash | Original only | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| Sky Guitar | gemini-3.8-flash | First preview order | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| Sky Guitar | gemini-3.8-flash | Reversed preview order | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| Sky Guitar | gemini-3.8-flash | Both orders agree | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| GuitarSet | gemini-4-carbon | Original only | 10 | 10 | 10 | 0 | 0 | 2 | 8 |
| GuitarSet | gemini-4-carbon | First preview order | 10 | 10 | 10 | 0 | 0 | 1 | 9 |
| GuitarSet | gemini-4-carbon | Reversed preview order | 10 | 10 | 10 | 0 | 0 | 1 | 9 |
| GuitarSet | gemini-4-carbon | Both orders agree | 10 | 10 | 10 | 0 | 0 | 1 | 9 |
| GuitarTECHS | gemini-4-carbon | Original only | 12 | 6 | 12 | 0 | 3 | 2 | 7 |
| GuitarTECHS | gemini-4-carbon | First preview order | 12 | 6 | 12 | 0 | 3 | 0 | 9 |
| GuitarTECHS | gemini-4-carbon | Reversed preview order | 12 | 6 | 12 | 0 | 3 | 0 | 9 |
| GuitarTECHS | gemini-4-carbon | Both orders agree | 12 | 6 | 12 | 0 | 3 | 0 | 9 |
| Sky Guitar | gemini-4-carbon | Original only | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | gemini-4-carbon | First preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | gemini-4-carbon | Reversed preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | gemini-4-carbon | Both orders agree | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| GuitarSet | gemini-decision-1 | Original only | 10 | 10 | 10 | 0 | 0 | 6 | 4 |
| GuitarSet | gemini-decision-1 | First preview order | 10 | 10 | 10 | 0 | 0 | 7 | 3 |
| GuitarSet | gemini-decision-1 | Reversed preview order | 10 | 10 | 10 | 0 | 0 | 6 | 4 |
| GuitarSet | gemini-decision-1 | Both orders agree | 10 | 10 | 7 | 3 | 0 | 5 | 5 |
| GuitarSet | gemini-decision-1 | Both orders agree with probability rule | 10 | 10 | 1 | 9 | 0 | 0 | 10 |
| GuitarTECHS | gemini-decision-1 | Original only | 12 | 6 | 12 | 0 | 3 | 3 | 6 |
| GuitarTECHS | gemini-decision-1 | First preview order | 12 | 6 | 12 | 0 | 5 | 2 | 9 |
| GuitarTECHS | gemini-decision-1 | Reversed preview order | 12 | 6 | 12 | 0 | 1 | 2 | 5 |
| GuitarTECHS | gemini-decision-1 | Both orders agree | 12 | 6 | 4 | 8 | 1 | 0 | 7 |
| GuitarTECHS | gemini-decision-1 | Both orders agree with probability rule | 12 | 6 | 0 | 12 | 0 | 0 | 6 |
| Sky Guitar | gemini-decision-1 | Original only | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | gemini-decision-1 | First preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | gemini-decision-1 | Reversed preview order | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| Sky Guitar | gemini-decision-1 | Both orders agree | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| Sky Guitar | gemini-decision-1 | Both orders agree with probability rule | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| GuitarSet | heygen-decision-1 | Original only | 10 | 10 | 10 | 0 | 0 | 5 | 5 |
| GuitarSet | heygen-decision-1 | First preview order | 10 | 10 | 10 | 0 | 0 | 6 | 4 |
| GuitarSet | heygen-decision-1 | Reversed preview order | 10 | 10 | 10 | 0 | 0 | 4 | 6 |
| GuitarSet | heygen-decision-1 | Both orders agree | 10 | 10 | 2 | 8 | 0 | 1 | 9 |
| GuitarSet | heygen-decision-1 | Both orders agree with probability rule | 10 | 10 | 1 | 9 | 0 | 1 | 9 |
| GuitarTECHS | heygen-decision-1 | Original only | 12 | 6 | 12 | 0 | 3 | 3 | 6 |
| GuitarTECHS | heygen-decision-1 | First preview order | 12 | 6 | 12 | 0 | 4 | 3 | 7 |
| GuitarTECHS | heygen-decision-1 | Reversed preview order | 12 | 6 | 12 | 0 | 2 | 2 | 6 |
| GuitarTECHS | heygen-decision-1 | Both orders agree | 12 | 6 | 7 | 5 | 2 | 1 | 7 |
| GuitarTECHS | heygen-decision-1 | Both orders agree with probability rule | 12 | 6 | 2 | 10 | 1 | 0 | 7 |
| Sky Guitar | heygen-decision-1 | Original only | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | heygen-decision-1 | First preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | heygen-decision-1 | Reversed preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | heygen-decision-1 | Both orders agree | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | heygen-decision-1 | Both orders agree with probability rule | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| GuitarSet | heygen-decision-1-turbo | Original only | 10 | 10 | 10 | 0 | 0 | 5 | 5 |
| GuitarSet | heygen-decision-1-turbo | First preview order | 10 | 10 | 10 | 0 | 0 | 6 | 4 |
| GuitarSet | heygen-decision-1-turbo | Reversed preview order | 10 | 10 | 10 | 0 | 0 | 4 | 6 |
| GuitarSet | heygen-decision-1-turbo | Both orders agree | 10 | 10 | 2 | 8 | 0 | 1 | 9 |
| GuitarSet | heygen-decision-1-turbo | Both orders agree with probability rule | 10 | 10 | 1 | 9 | 0 | 1 | 9 |
| GuitarTECHS | heygen-decision-1-turbo | Original only | 12 | 6 | 12 | 0 | 3 | 3 | 6 |
| GuitarTECHS | heygen-decision-1-turbo | First preview order | 12 | 6 | 12 | 0 | 4 | 2 | 8 |
| GuitarTECHS | heygen-decision-1-turbo | Reversed preview order | 12 | 6 | 12 | 0 | 2 | 2 | 6 |
| GuitarTECHS | heygen-decision-1-turbo | Both orders agree | 12 | 6 | 8 | 4 | 2 | 1 | 7 |
| GuitarTECHS | heygen-decision-1-turbo | Both orders agree with probability rule | 12 | 6 | 2 | 10 | 1 | 0 | 7 |
| Sky Guitar | heygen-decision-1-turbo | Original only | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | heygen-decision-1-turbo | First preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | heygen-decision-1-turbo | Reversed preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | heygen-decision-1-turbo | Both orders agree | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | heygen-decision-1-turbo | Both orders agree with probability rule | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| GuitarSet | voxtral-small-24b-2507 | Original only | 10 | 10 | 9 | 1 | 0 | 4 | 6 |
| GuitarSet | voxtral-small-24b-2507 | First preview order | 10 | 10 | 10 | 0 | 0 | 6 | 4 |
| GuitarSet | voxtral-small-24b-2507 | Reversed preview order | 10 | 10 | 10 | 0 | 0 | 4 | 6 |
| GuitarSet | voxtral-small-24b-2507 | Both orders agree | 10 | 10 | 0 | 10 | 0 | 0 | 10 |
| GuitarTECHS | voxtral-small-24b-2507 | Original only | 12 | 6 | 6 | 6 | 2 | 2 | 6 |
| GuitarTECHS | voxtral-small-24b-2507 | First preview order | 12 | 6 | 12 | 0 | 5 | 3 | 8 |
| GuitarTECHS | voxtral-small-24b-2507 | Reversed preview order | 12 | 6 | 12 | 0 | 1 | 3 | 4 |
| GuitarTECHS | voxtral-small-24b-2507 | Both orders agree | 12 | 6 | 0 | 12 | 0 | 0 | 6 |
| Sky Guitar | voxtral-small-24b-2507 | Original only | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| Sky Guitar | voxtral-small-24b-2507 | First preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | voxtral-small-24b-2507 | Reversed preview order | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| Sky Guitar | voxtral-small-24b-2507 | Both orders agree | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| GuitarSet | gpt-audio | Original only | 10 | 10 | 4 | 6 | 0 | 3 | 7 |
| GuitarSet | gpt-audio | First preview order | 10 | 10 | 8 | 2 | 0 | 3 | 7 |
| GuitarSet | gpt-audio | Reversed preview order | 10 | 10 | 10 | 0 | 0 | 6 | 4 |
| GuitarSet | gpt-audio | Both orders agree | 10 | 10 | 6 | 4 | 0 | 3 | 7 |
| GuitarTECHS | gpt-audio | Original only | 12 | 6 | 5 | 7 | 0 | 1 | 5 |
| GuitarTECHS | gpt-audio | First preview order | 12 | 6 | 12 | 0 | 3 | 2 | 7 |
| GuitarTECHS | gpt-audio | Reversed preview order | 12 | 6 | 10 | 2 | 4 | 4 | 6 |
| GuitarTECHS | gpt-audio | Both orders agree | 12 | 6 | 7 | 5 | 3 | 2 | 7 |
| Sky Guitar | gpt-audio | Original only | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | gpt-audio | First preview order | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| Sky Guitar | gpt-audio | Reversed preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | gpt-audio | Both orders agree | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| GuitarSet | gpt-audio-mini | Original only | 10 | 10 | 4 | 6 | 0 | 2 | 8 |
| GuitarSet | gpt-audio-mini | First preview order | 10 | 10 | 10 | 0 | 0 | 7 | 3 |
| GuitarSet | gpt-audio-mini | Reversed preview order | 10 | 10 | 10 | 0 | 0 | 4 | 6 |
| GuitarSet | gpt-audio-mini | Both orders agree | 10 | 10 | 7 | 3 | 0 | 4 | 6 |
| GuitarTECHS | gpt-audio-mini | Original only | 12 | 6 | 6 | 6 | 1 | 2 | 5 |
| GuitarTECHS | gpt-audio-mini | First preview order | 12 | 6 | 11 | 1 | 2 | 3 | 5 |
| GuitarTECHS | gpt-audio-mini | Reversed preview order | 12 | 6 | 10 | 2 | 3 | 1 | 8 |
| GuitarTECHS | gpt-audio-mini | Both orders agree | 12 | 6 | 8 | 4 | 2 | 1 | 7 |
| Sky Guitar | gpt-audio-mini | Original only | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| Sky Guitar | gpt-audio-mini | First preview order | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| Sky Guitar | gpt-audio-mini | Reversed preview order | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| Sky Guitar | gpt-audio-mini | Both orders agree | 1 | 1 | 0 | 1 | 0 | 0 | 1 |
| GuitarSet | qwen3.8-omni-flash | Original only | 10 | 10 | 10 | 0 | 0 | 5 | 5 |
| GuitarSet | qwen3.8-omni-flash | First preview order | 10 | 10 | 8 | 2 | 0 | 4 | 6 |
| GuitarSet | qwen3.8-omni-flash | Reversed preview order | 10 | 10 | 9 | 1 | 0 | 5 | 5 |
| GuitarSet | qwen3.8-omni-flash | Both orders agree | 10 | 10 | 6 | 4 | 0 | 3 | 7 |
| GuitarTECHS | qwen3.8-omni-flash | Original only | 12 | 6 | 12 | 0 | 3 | 2 | 7 |
| GuitarTECHS | qwen3.8-omni-flash | First preview order | 12 | 6 | 11 | 1 | 2 | 4 | 4 |
| GuitarTECHS | qwen3.8-omni-flash | Reversed preview order | 12 | 6 | 11 | 1 | 4 | 5 | 5 |
| GuitarTECHS | qwen3.8-omni-flash | Both orders agree | 12 | 6 | 5 | 7 | 1 | 3 | 4 |
| Sky Guitar | qwen3.8-omni-flash | Original only | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | qwen3.8-omni-flash | First preview order | 1 | 1 | 1 | 0 | 0 | 1 | 0 |
| Sky Guitar | qwen3.8-omni-flash | Reversed preview order | 1 | 1 | 1 | 0 | 0 | 0 | 1 |
| Sky Guitar | qwen3.8-omni-flash | Both orders agree | 1 | 1 | 0 | 1 | 0 | 0 | 1 |

## Confirmation results for each source collection

| Collection | Model | Rule | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct |
|---|---|---|---|---|---|---|---|---|---|
| GuitarSet | gemini-4-carbon | Original only | 20 | 16 | 20 | 0 | 0 | 8 | 8 |
| GuitarSet | gemini-4-carbon | First preview order | 20 | 16 | 20 | 0 | 1 | 5 | 12 |
| GuitarSet | gemini-4-carbon | Reversed preview order | 20 | 16 | 20 | 0 | 1 | 4 | 13 |
| GuitarSet | gemini-4-carbon | Both orders agree | 20 | 16 | 17 | 3 | 1 | 3 | 14 |
| GuitarTECHS | gemini-4-carbon | Original only | 22 | 20 | 22 | 0 | 1 | 13 | 8 |
| GuitarTECHS | gemini-4-carbon | First preview order | 22 | 20 | 22 | 0 | 0 | 3 | 17 |
| GuitarTECHS | gemini-4-carbon | Reversed preview order | 22 | 20 | 22 | 0 | 0 | 3 | 17 |
| GuitarTECHS | gemini-4-carbon | Both orders agree | 22 | 20 | 18 | 4 | 0 | 1 | 19 |

## Full electric results on the original MIDI clock

| Model | Rule | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct |
|---|---|---|---|---|---|---|---|---|
| gemini-decision-1 | Original only | 34 | 25 | 34 | 0 | 6 | 11 | 20 |
| gemini-decision-1 | First preview order | 34 | 25 | 34 | 0 | 6 | 10 | 21 |
| gemini-decision-1 | Both orders agree | 34 | 25 | 10 | 24 | 2 | 2 | 25 |
| gemini-decision-1 | Both orders agree with probability rule | 34 | 25 | 0 | 34 | 0 | 0 | 25 |

## Shared electric results on the original MIDI clock

| Model | Rule | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct |
|---|---|---|---|---|---|---|---|---|
| clef-omni | Original only | 12 | 7 | 12 | 0 | 3 | 3 | 7 |
| clef-omni | First preview order | 12 | 7 | 12 | 0 | 3 | 3 | 7 |
| clef-omni | Both orders agree | 12 | 7 | 12 | 0 | 3 | 3 | 7 |
| clef-omni | Both orders agree with probability rule | 12 | 7 | 11 | 1 | 3 | 2 | 8 |
| gemini-3.8-flash | Original only | 12 | 7 | 12 | 0 | 3 | 5 | 5 |
| gemini-3.8-flash | First preview order | 12 | 7 | 12 | 0 | 3 | 4 | 6 |
| gemini-3.8-flash | Both orders agree | 12 | 7 | 10 | 2 | 2 | 4 | 5 |
| gemini-4-carbon | Original only | 12 | 7 | 12 | 0 | 2 | 3 | 6 |
| gemini-4-carbon | First preview order | 12 | 7 | 12 | 0 | 3 | 0 | 10 |
| gemini-4-carbon | Both orders agree | 12 | 7 | 12 | 0 | 3 | 0 | 10 |
| gemini-decision-1 | Original only | 12 | 7 | 12 | 0 | 3 | 3 | 7 |
| gemini-decision-1 | First preview order | 12 | 7 | 12 | 0 | 4 | 3 | 8 |
| gemini-decision-1 | Both orders agree | 12 | 7 | 4 | 8 | 1 | 0 | 8 |
| gemini-decision-1 | Both orders agree with probability rule | 12 | 7 | 0 | 12 | 0 | 0 | 7 |
| heygen-decision-1 | Original only | 12 | 7 | 12 | 0 | 3 | 3 | 7 |
| heygen-decision-1 | First preview order | 12 | 7 | 12 | 0 | 3 | 4 | 6 |
| heygen-decision-1 | Both orders agree | 12 | 7 | 7 | 5 | 2 | 1 | 8 |
| heygen-decision-1 | Both orders agree with probability rule | 12 | 7 | 2 | 10 | 1 | 0 | 8 |
| heygen-decision-1-turbo | Original only | 12 | 7 | 12 | 0 | 3 | 3 | 7 |
| heygen-decision-1-turbo | First preview order | 12 | 7 | 12 | 0 | 3 | 3 | 7 |
| heygen-decision-1-turbo | Both orders agree | 12 | 7 | 8 | 4 | 2 | 1 | 8 |
| heygen-decision-1-turbo | Both orders agree with probability rule | 12 | 7 | 2 | 10 | 1 | 0 | 8 |
| voxtral-small-24b-2507 | Original only | 12 | 7 | 6 | 6 | 2 | 2 | 7 |
| voxtral-small-24b-2507 | First preview order | 12 | 7 | 12 | 0 | 4 | 4 | 7 |
| voxtral-small-24b-2507 | Both orders agree | 12 | 7 | 0 | 12 | 0 | 0 | 7 |
| gpt-audio | Original only | 12 | 7 | 5 | 7 | 0 | 1 | 6 |
| gpt-audio | First preview order | 12 | 7 | 12 | 0 | 2 | 3 | 6 |
| gpt-audio | Both orders agree | 12 | 7 | 7 | 5 | 2 | 3 | 6 |
| gpt-audio-mini | Original only | 12 | 7 | 6 | 6 | 1 | 2 | 6 |
| gpt-audio-mini | First preview order | 12 | 7 | 11 | 1 | 1 | 4 | 4 |
| gpt-audio-mini | Both orders agree | 12 | 7 | 8 | 4 | 1 | 2 | 6 |
| qwen3.8-omni-flash | Original only | 12 | 7 | 12 | 0 | 2 | 3 | 6 |
| qwen3.8-omni-flash | First preview order | 12 | 7 | 11 | 1 | 1 | 5 | 3 |
| qwen3.8-omni-flash | Both orders agree | 12 | 7 | 5 | 7 | 1 | 3 | 5 |

## Confirmation electric results on the original MIDI clock

| Model | Rule | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct |
|---|---|---|---|---|---|---|---|---|
| gemini-4-carbon | Original only | 22 | 18 | 22 | 0 | 3 | 11 | 10 |
| gemini-4-carbon | First preview order | 22 | 18 | 22 | 0 | 1 | 2 | 17 |
| gemini-4-carbon | Both orders agree | 22 | 18 | 18 | 4 | 0 | 1 | 17 |

The primary electric scores move reference MIDI onsets earlier using the independent waveform estimates for each recording. The table above preserves the original MIDI timestamps. All scores use exact pitch and one-to-one onset matching within 60 milliseconds. The model prompts ask about events within 100 milliseconds.

## Synthetic checks and Nocturne example

| Model | Case | Known answer | Original only | First order | Reversed order | Both agree | Probability rule |
|---|---|---|---|---|---|---|---|
| clef-omni | Nocturne | No independent label | Absent | Absent | Absent | Absent | Absent |
| clef-omni | catch-01 | Present | Absent | Absent | Absent | Absent | Absent |
| clef-omni | catch-02 | Absent | Absent | Absent | Absent | Absent | Absent |
| gemini-3.8-flash | Nocturne | No independent label | Present | Present | Present | Present | — |
| gemini-3.8-flash | catch-01 | Present | Absent | Present | Present | Present | — |
| gemini-3.8-flash | catch-02 | Absent | Absent | Absent | Absent | Absent | — |
| gemini-4-carbon | Nocturne | No independent label | Absent | Absent | Absent | Absent | — |
| gemini-4-carbon | catch-01 | Present | Present | Present | Present | Present | — |
| gemini-4-carbon | catch-02 | Absent | Absent | Absent | Absent | Absent | — |
| gemini-decision-1 | Nocturne | No independent label | Absent | Present | Present | Present | Below probability threshold |
| gemini-decision-1 | catch-01 | Present | Absent | Present | Present | Present | Present |
| gemini-decision-1 | catch-02 | Absent | Absent | Present | Present | Present | Below probability threshold |
| heygen-decision-1 | Nocturne | No independent label | Absent | Absent | Present | Orders differed | Orders differed |
| heygen-decision-1 | catch-01 | Present | Absent | Present | Absent | Orders differed | Orders differed |
| heygen-decision-1 | catch-02 | Absent | Absent | Absent | Absent | Absent | Absent |
| heygen-decision-1-turbo | Nocturne | No independent label | Absent | Absent | Absent | Absent | Below probability threshold |
| heygen-decision-1-turbo | catch-01 | Present | Absent | Present | Absent | Orders differed | Orders differed |
| heygen-decision-1-turbo | catch-02 | Absent | Absent | Absent | Absent | Absent | Absent |
| voxtral-small-24b-2507 | Nocturne | No independent label | Present | Present | Absent | Orders differed | — |
| voxtral-small-24b-2507 | catch-01 | Present | Present | Present | Absent | Orders differed | — |
| voxtral-small-24b-2507 | catch-02 | Absent | Unclear | Present | Absent | Orders differed | — |
| gpt-audio | Nocturne | No independent label | Absent | Present | Present | Present | — |
| gpt-audio | catch-01 | Present | Present | Present | Present | Present | — |
| gpt-audio | catch-02 | Absent | Unclear | Absent | Present | Orders differed | — |
| gpt-audio-mini | Nocturne | No independent label | Present | Present | Present | Present | — |
| gpt-audio-mini | catch-01 | Present | Unclear | Present | Absent | Orders differed | — |
| gpt-audio-mini | catch-02 | Absent | Unclear | Present | Present | Present | — |
| qwen3.8-omni-flash | Nocturne | No independent label | Present | Present | Unclear | Unclear | — |
| qwen3.8-omni-flash | catch-01 | Present | Absent | Absent | Absent | Absent | — |
| qwen3.8-omni-flash | catch-02 | Absent | Absent | Absent | Absent | Absent | — |

## Response status across planned questions

| Model | Planned | Clear | Unclear | Invalid format | Provider errors | Missing |
|---|---|---|---|---|---|---|
| clef-omni | 78 | 78 | 0 | 0 | 0 | 0 |
| gemini-3.8-flash | 78 | 78 | 0 | 0 | 0 | 0 |
| gemini-4-carbon | 204 | 204 | 0 | 0 | 0 | 0 |
| gemini-decision-1 | 210 | 210 | 0 | 0 | 0 | 0 |
| heygen-decision-1 | 78 | 78 | 0 | 0 | 0 | 0 |
| heygen-decision-1-turbo | 78 | 78 | 0 | 0 | 0 | 0 |
| voxtral-small-24b-2507 | 78 | 70 | 8 | 0 | 0 | 0 |
| gpt-audio | 78 | 60 | 10 | 8 | 0 | 0 |
| gpt-audio-mini | 78 | 59 | 17 | 2 | 0 | 0 |
| qwen3.8-omni-flash | 78 | 72 | 6 | 0 | 0 | 0 |

## Counts for each recording

Each row reports one recording and model. The main decision rule uses the first preview order. USD and cumulative request seconds cover the first-order calls for that row. Concurrent request durations overlap. The machine-readable aggregates include every policy for each recording and separate totals by detector direction and by whether the backing already sustained the target pitch.

### Full sample

| Recording | Model | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct | USD | Request seconds |
|---|---|---|---|---|---|---|---|---|---|---|
| 00_BN1-129-Eb_comp | gemini-decision-1 | 6 | 5 | 6 | 0 | 1 | 4 | 2 | 0.0008301 | 6.625 |
| 02_BN3-154-E_solo | gemini-decision-1 | 6 | 4 | 6 | 0 | 2 | 2 | 4 | 0.0008295 | 4.631 |
| 03_BN2-131-B_comp | gemini-decision-1 | 6 | 6 | 6 | 0 | 0 | 4 | 2 | 0.0008289 | 5.236 |
| 04_BN3-119-G_solo | gemini-decision-1 | 6 | 5 | 6 | 0 | 0 | 3 | 2 | 0.0008286 | 5.643 |
| 05_BN2-131-B_comp | gemini-decision-1 | 6 | 6 | 6 | 0 | 0 | 2 | 4 | 0.0008286 | 5.17 |
| GuitarTECHS_P3_01 | gemini-decision-1 | 6 | 5 | 6 | 0 | 1 | 2 | 4 | 0.0008289 | 5.978 |
| GuitarTECHS_P3_02 | gemini-decision-1 | 6 | 6 | 6 | 0 | 0 | 1 | 5 | 0.0008286 | 4.414 |
| GuitarTECHS_P3_03 | gemini-decision-1 | 5 | 4 | 5 | 0 | 1 | 2 | 3 | 0.0006905 | 3.521 |
| GuitarTECHS_P3_04 | gemini-decision-1 | 6 | 5 | 6 | 0 | 1 | 1 | 5 | 0.0008286 | 4.908 |
| GuitarTECHS_P3_05 | gemini-decision-1 | 5 | 3 | 5 | 0 | 2 | 2 | 3 | 0.0006908 | 5.944 |
| GuitarTECHS_P3_06 | gemini-decision-1 | 6 | 3 | 6 | 0 | 2 | 1 | 4 | 0.0008295 | 4.673 |
| Romance | gemini-decision-1 | 3 | 3 | 3 | 0 | 0 | 0 | 3 | 0.0004143 | 2.108 |

### Shared sample

| Recording | Model | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct | USD | Request seconds |
|---|---|---|---|---|---|---|---|---|---|---|
| 00_BN1-129-Eb_comp | clef-omni | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00058695 | 1.457 |
| 02_BN3-154-E_solo | clef-omni | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00058695 | 1.667 |
| 03_BN2-131-B_comp | clef-omni | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00058695 | 1.615 |
| 04_BN3-119-G_solo | clef-omni | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00058650 | 1.63 |
| 05_BN2-131-B_comp | clef-omni | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00058605 | 1.661 |
| GuitarTECHS_P3_01 | clef-omni | 2 | 1 | 2 | 0 | 0 | 1 | 0 | 0.00058695 | 1.41 |
| GuitarTECHS_P3_02 | clef-omni | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00058650 | 1.387 |
| GuitarTECHS_P3_03 | clef-omni | 2 | 1 | 2 | 0 | 1 | 0 | 2 | 0.00058650 | 1.568 |
| GuitarTECHS_P3_04 | clef-omni | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00058650 | 1.591 |
| GuitarTECHS_P3_05 | clef-omni | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.00058695 | 1.293 |
| GuitarTECHS_P3_06 | clef-omni | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.0005874 | 2.121 |
| Romance | clef-omni | 1 | 1 | 1 | 0 | 0 | 0 | 1 | 0.00029325 | 0.816 |
| 00_BN1-129-Eb_comp | gemini-3.8-flash | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.00585450 | 15.781 |
| 02_BN3-154-E_solo | gemini-3.8-flash | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00453075 | 10.732 |
| 03_BN2-131-B_comp | gemini-3.8-flash | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00540075 | 13.032 |
| 04_BN3-119-G_solo | gemini-3.8-flash | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.00561375 | 13.72 |
| 05_BN2-131-B_comp | gemini-3.8-flash | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00559425 | 14.249 |
| GuitarTECHS_P3_01 | gemini-3.8-flash | 2 | 1 | 2 | 0 | 0 | 1 | 0 | 0.00691200 | 16.081 |
| GuitarTECHS_P3_02 | gemini-3.8-flash | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00737250 | 18.318 |
| GuitarTECHS_P3_03 | gemini-3.8-flash | 2 | 1 | 2 | 0 | 0 | 1 | 0 | 0.00661875 | 16.273 |
| GuitarTECHS_P3_04 | gemini-3.8-flash | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0043425 | 12.286 |
| GuitarTECHS_P3_05 | gemini-3.8-flash | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.00780825 | 23.096 |
| GuitarTECHS_P3_06 | gemini-3.8-flash | 2 | 0 | 2 | 0 | 2 | 0 | 2 | 0.0069390 | 16.015 |
| Romance | gemini-3.8-flash | 1 | 1 | 1 | 0 | 0 | 1 | 0 | 0.00307125 | 7.888 |
| 00_BN1-129-Eb_comp | gemini-4-carbon | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.017640 | 17.292 |
| 02_BN3-154-E_solo | gemini-4-carbon | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.037200 | 40.972 |
| 03_BN2-131-B_comp | gemini-4-carbon | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.032840 | 34.112 |
| 04_BN3-119-G_solo | gemini-4-carbon | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.010036 | 11.326 |
| 05_BN2-131-B_comp | gemini-4-carbon | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.025672 | 22.695 |
| GuitarTECHS_P3_01 | gemini-4-carbon | 2 | 1 | 2 | 0 | 0 | 0 | 1 | 0.029940 | 30.444 |
| GuitarTECHS_P3_02 | gemini-4-carbon | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.012856 | 14.73 |
| GuitarTECHS_P3_03 | gemini-4-carbon | 2 | 1 | 2 | 0 | 1 | 0 | 2 | 0.016736 | 21.455 |
| GuitarTECHS_P3_04 | gemini-4-carbon | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.018176 | 19.849 |
| GuitarTECHS_P3_05 | gemini-4-carbon | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.018900 | 19.235 |
| GuitarTECHS_P3_06 | gemini-4-carbon | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.021264 | 23.313 |
| Romance | gemini-4-carbon | 1 | 1 | 1 | 0 | 0 | 0 | 1 | 0.004928 | 6.756 |
| 00_BN1-129-Eb_comp | gemini-decision-1 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0002765 | 1.548 |
| 02_BN3-154-E_solo | gemini-decision-1 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0002765 | 1.69 |
| 03_BN2-131-B_comp | gemini-decision-1 | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.0002765 | 2.289 |
| 04_BN3-119-G_solo | gemini-decision-1 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0002762 | 1.438 |
| 05_BN2-131-B_comp | gemini-decision-1 | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.0002759 | 1.168 |
| GuitarTECHS_P3_01 | gemini-decision-1 | 2 | 1 | 2 | 0 | 1 | 0 | 2 | 0.0002765 | 1.413 |
| GuitarTECHS_P3_02 | gemini-decision-1 | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.0002762 | 1.428 |
| GuitarTECHS_P3_03 | gemini-decision-1 | 2 | 1 | 2 | 0 | 1 | 1 | 1 | 0.0002762 | 1.335 |
| GuitarTECHS_P3_04 | gemini-decision-1 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0002762 | 2.324 |
| GuitarTECHS_P3_05 | gemini-decision-1 | 2 | 0 | 2 | 0 | 2 | 0 | 2 | 0.0002765 | 2.388 |
| GuitarTECHS_P3_06 | gemini-decision-1 | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.0002768 | 1.434 |
| Romance | gemini-decision-1 | 1 | 1 | 1 | 0 | 0 | 0 | 1 | 0.0001381 | 0.792 |
| 00_BN1-129-Eb_comp | heygen-decision-1 | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.00049210 | 3.791 |
| 02_BN3-154-E_solo | heygen-decision-1 | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.00049210 | 4.893 |
| 03_BN2-131-B_comp | heygen-decision-1 | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.00049210 | 3.542 |
| 04_BN3-119-G_solo | heygen-decision-1 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00049168 | 3.797 |
| 05_BN2-131-B_comp | heygen-decision-1 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00049126 | 3.608 |
| GuitarTECHS_P3_01 | heygen-decision-1 | 2 | 1 | 2 | 0 | 1 | 0 | 2 | 0.00049210 | 4.002 |
| GuitarTECHS_P3_02 | heygen-decision-1 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00049168 | 2.67 |
| GuitarTECHS_P3_03 | heygen-decision-1 | 2 | 1 | 2 | 0 | 1 | 1 | 1 | 0.00049168 | 3.237 |
| GuitarTECHS_P3_04 | heygen-decision-1 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00049168 | 3.39 |
| GuitarTECHS_P3_05 | heygen-decision-1 | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.00049210 | 2.755 |
| GuitarTECHS_P3_06 | heygen-decision-1 | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.00049252 | 3.591 |
| Romance | heygen-decision-1 | 1 | 1 | 1 | 0 | 0 | 0 | 1 | 0.00024584 | 1.85 |
| 00_BN1-129-Eb_comp | heygen-decision-1-turbo | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.00031635 | 4.307 |
| 02_BN3-154-E_solo | heygen-decision-1-turbo | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.00031635 | 3.525 |
| 03_BN2-131-B_comp | heygen-decision-1-turbo | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.00031635 | 3.528 |
| 04_BN3-119-G_solo | heygen-decision-1-turbo | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00031608 | 5.698 |
| 05_BN2-131-B_comp | heygen-decision-1-turbo | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00031581 | 3.429 |
| GuitarTECHS_P3_01 | heygen-decision-1-turbo | 2 | 1 | 2 | 0 | 1 | 0 | 2 | 0.00031635 | 4.418 |
| GuitarTECHS_P3_02 | heygen-decision-1-turbo | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00031608 | 3.204 |
| GuitarTECHS_P3_03 | heygen-decision-1-turbo | 2 | 1 | 2 | 0 | 1 | 1 | 1 | 0.00031608 | 2.916 |
| GuitarTECHS_P3_04 | heygen-decision-1-turbo | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.00031608 | 3.49 |
| GuitarTECHS_P3_05 | heygen-decision-1-turbo | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.00031635 | 3.709 |
| GuitarTECHS_P3_06 | heygen-decision-1-turbo | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.00031662 | 4.127 |
| Romance | heygen-decision-1-turbo | 1 | 1 | 1 | 0 | 0 | 0 | 1 | 0.00015804 | 2.305 |
| 00_BN1-129-Eb_comp | voxtral-small-24b-2507 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0018441 | 1.885 |
| 02_BN3-154-E_solo | voxtral-small-24b-2507 | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.0018441 | 2.012 |
| 03_BN2-131-B_comp | voxtral-small-24b-2507 | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.0018441 | 1.748 |
| 04_BN3-119-G_solo | voxtral-small-24b-2507 | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.001844 | 2.147 |
| 05_BN2-131-B_comp | voxtral-small-24b-2507 | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0018439 | 1.984 |
| GuitarTECHS_P3_01 | voxtral-small-24b-2507 | 2 | 1 | 2 | 0 | 1 | 0 | 2 | 0.0018441 | 1.974 |
| GuitarTECHS_P3_02 | voxtral-small-24b-2507 | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.001844 | 2.629 |
| GuitarTECHS_P3_03 | voxtral-small-24b-2507 | 2 | 1 | 2 | 0 | 1 | 1 | 1 | 0.001844 | 1.614 |
| GuitarTECHS_P3_04 | voxtral-small-24b-2507 | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.001844 | 2.003 |
| GuitarTECHS_P3_05 | voxtral-small-24b-2507 | 2 | 0 | 2 | 0 | 2 | 0 | 2 | 0.0018441 | 2.449 |
| GuitarTECHS_P3_06 | voxtral-small-24b-2507 | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.0018442 | 2.447 |
| Romance | voxtral-small-24b-2507 | 1 | 1 | 1 | 0 | 0 | 0 | 1 | 0.000922 | 0.803 |
| 00_BN1-129-Eb_comp | gpt-audio | 2 | 2 | 1 | 1 | 0 | 0 | 2 | 0.0073495 | 1.654 |
| 02_BN3-154-E_solo | gpt-audio | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0073395 | 2.541 |
| 03_BN2-131-B_comp | gpt-audio | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.0073395 | 1.584 |
| 04_BN3-119-G_solo | gpt-audio | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0073370 | 1.734 |
| 05_BN2-131-B_comp | gpt-audio | 2 | 2 | 1 | 1 | 0 | 1 | 1 | 0.0076570 | 1.911 |
| GuitarTECHS_P3_01 | gpt-audio | 2 | 1 | 2 | 0 | 1 | 0 | 2 | 0.0073395 | 1.585 |
| GuitarTECHS_P3_02 | gpt-audio | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0073370 | 1.717 |
| GuitarTECHS_P3_03 | gpt-audio | 2 | 1 | 2 | 0 | 0 | 0 | 1 | 0.0073370 | 2.112 |
| GuitarTECHS_P3_04 | gpt-audio | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0073370 | 2.168 |
| GuitarTECHS_P3_05 | gpt-audio | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.0073395 | 2.452 |
| GuitarTECHS_P3_06 | gpt-audio | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.007342 | 2.079 |
| Romance | gpt-audio | 1 | 1 | 1 | 0 | 0 | 1 | 0 | 0.0036685 | 0.82 |
| 00_BN1-129-Eb_comp | gpt-audio-mini | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0003738 | 2.678 |
| 02_BN3-154-E_solo | gpt-audio-mini | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.0003738 | 1.689 |
| 03_BN2-131-B_comp | gpt-audio-mini | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0003738 | 1.685 |
| 04_BN3-119-G_solo | gpt-audio-mini | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.0003732 | 1.752 |
| 05_BN2-131-B_comp | gpt-audio-mini | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0003732 | 1.489 |
| GuitarTECHS_P3_01 | gpt-audio-mini | 2 | 1 | 2 | 0 | 1 | 0 | 2 | 0.0003738 | 2.16 |
| GuitarTECHS_P3_02 | gpt-audio-mini | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0003732 | 2.748 |
| GuitarTECHS_P3_03 | gpt-audio-mini | 2 | 1 | 2 | 0 | 0 | 1 | 0 | 0.0003732 | 2.319 |
| GuitarTECHS_P3_04 | gpt-audio-mini | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.0003732 | 1.605 |
| GuitarTECHS_P3_05 | gpt-audio-mini | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.0003738 | 1.98 |
| GuitarTECHS_P3_06 | gpt-audio-mini | 2 | 0 | 1 | 1 | 0 | 0 | 0 | 0.0003768 | 1.657 |
| Romance | gpt-audio-mini | 1 | 1 | 1 | 0 | 0 | 1 | 0 | 0.0001866 | 0.887 |
| 00_BN1-129-Eb_comp | qwen3.8-omni-flash | 2 | 2 | 2 | 0 | 0 | 0 | 2 | 0.00423916 | 146.433 |
| 02_BN3-154-E_solo | qwen3.8-omni-flash | 2 | 2 | 1 | 1 | 0 | 1 | 1 | 0.01580351 | 574.545 |
| 03_BN2-131-B_comp | qwen3.8-omni-flash | 2 | 2 | 1 | 1 | 0 | 1 | 1 | 0.00848514 | 310.197 |
| 04_BN3-119-G_solo | qwen3.8-omni-flash | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00789279 | 294.536 |
| 05_BN2-131-B_comp | qwen3.8-omni-flash | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00763649 | 279.608 |
| GuitarTECHS_P3_01 | qwen3.8-omni-flash | 2 | 1 | 2 | 0 | 1 | 1 | 1 | 0.00941292 | 330.673 |
| GuitarTECHS_P3_02 | qwen3.8-omni-flash | 2 | 2 | 2 | 0 | 0 | 2 | 0 | 0.00823824 | 288.285 |
| GuitarTECHS_P3_03 | qwen3.8-omni-flash | 2 | 1 | 2 | 0 | 0 | 0 | 1 | 0.00802815 | 287.267 |
| GuitarTECHS_P3_04 | qwen3.8-omni-flash | 2 | 2 | 2 | 0 | 0 | 1 | 1 | 0.00302124 | 95.344 |
| GuitarTECHS_P3_05 | qwen3.8-omni-flash | 2 | 0 | 1 | 1 | 0 | 0 | 0 | 0.01624108 | 608.3 |
| GuitarTECHS_P3_06 | qwen3.8-omni-flash | 2 | 0 | 2 | 0 | 1 | 0 | 1 | 0.00850456 | 277.792 |
| Romance | qwen3.8-omni-flash | 1 | 1 | 1 | 0 | 0 | 1 | 0 | 0.00405943 | 146.658 |

### Confirmation sample

| Recording | Model | Checked | GAPS correct | Usable | Fell back | Fixed | New mistakes | Final correct | USD | Request seconds |
|---|---|---|---|---|---|---|---|---|---|---|
| 00_BN1-129-Eb_comp | gemini-4-carbon | 4 | 3 | 4 | 0 | 1 | 1 | 3 | 0.034368 | 39.738 |
| 02_BN3-154-E_solo | gemini-4-carbon | 4 | 2 | 4 | 0 | 0 | 0 | 2 | 0.045260 | 44.838 |
| 03_BN2-131-B_comp | gemini-4-carbon | 4 | 4 | 4 | 0 | 0 | 2 | 2 | 0.056072 | 59.936 |
| 04_BN3-119-G_solo | gemini-4-carbon | 4 | 3 | 4 | 0 | 0 | 1 | 2 | 0.031812 | 36.227 |
| 05_BN2-131-B_comp | gemini-4-carbon | 4 | 4 | 4 | 0 | 0 | 1 | 3 | 0.104296 | 97.871 |
| GuitarTECHS_P3_01 | gemini-4-carbon | 4 | 4 | 4 | 0 | 0 | 0 | 4 | 0.050932 | 51.611 |
| GuitarTECHS_P3_02 | gemini-4-carbon | 4 | 4 | 4 | 0 | 0 | 1 | 3 | 0.030852 | 35.482 |
| GuitarTECHS_P3_03 | gemini-4-carbon | 3 | 3 | 3 | 0 | 0 | 0 | 3 | 0.049204 | 50.449 |
| GuitarTECHS_P3_04 | gemini-4-carbon | 4 | 3 | 4 | 0 | 0 | 0 | 3 | 0.034432 | 38.902 |
| GuitarTECHS_P3_05 | gemini-4-carbon | 3 | 3 | 3 | 0 | 0 | 1 | 2 | 0.034804 | 35.905 |
| GuitarTECHS_P3_06 | gemini-4-carbon | 4 | 3 | 4 | 0 | 0 | 1 | 2 | 0.033496 | 38.258 |


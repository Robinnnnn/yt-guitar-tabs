# Should Sol or Opus settle disputed guitar notes?

**Keep the GAPS choice when the note detectors disagree.** On 42 previously reserved notes, GAPS made six mistakes. GPT-6.2 Sol at xhigh corrected three of those mistakes and overturned eight choices GAPS already had right. Claude Opus 5.5 at xhigh also corrected three and overturned eighteen.

| Method on the same 42 disputed notes | Fixed | New mistakes | Correct out of 42 |
| --- | ---: | ---: | ---: |
| Keep GAPS | 0 | 0 | **36** |
| GPT-6.2 Sol, Codex subagent | 3 | 8 | **31** |
| Gemini 4 Carbon, earlier audio test | 1 | 8 | **29** |
| Claude Opus 5.5, OpenRouter | 3 | 18 | **21** |

Sol ran through Codex. Opus ran through OpenRouter. Both routes rejected a test with raw audio, so we gave both judges pictures of the sound. Each saw the original recording alongside two versions of the passage. One version added the disputed note and the other left it out. Neither judge saw the answer key. Carbon's earlier test sent the original and previews as audio. The table compares what each setup achieved on the same cases. [What the two judges saw](method.md)

Sol gave a clear answer on 38 of the 42 notes. When it said the evidence was unclear, we kept GAPS. Opus gave a clear answer on all 42. Requiring the judge to give the same clear musical answer after reversing the two previews left Sol at 31 correct and raised Opus to 23. Sol judged the sheets in a single session. Opus received a fresh request for each sheet.

Across all 64 pickup-annotated disputes from six guitarists, GAPS got 52 right, Carbon got 47, Sol got 43, and Opus got 32. Both new judges correctly identified the easy artificial examples with the target note present and absent. Both also chose “present” for the disputed F-sharp in *Nocturne* across all three presentations. That performance has no independent reference for the note. On the three separate cases scored against Sky Guitar’s published lesson arrangement, each new judge matched two, and GAPS matched all three. [Full comparisons and controls](tables.md) · [Counts for every recording](scores.csv)

## Runtime and cost

| Judge | Work completed | Elapsed time | Charge |
| --- | --- | ---: | --- |
| GPT-6.2 Sol at xhigh | One Codex subagent inspected 42 sheets and returned all 210 judgments | 3 min 32 sec | Codex did not expose a per-run price. No separate model API call was made. |
| Claude Opus 5.5 at xhigh | 42 parallelized requests returned all 210 judgments | 1 min 55 sec | OpenRouter reported $2.719948 for the 42 image requests. |

The elapsed times cover judging and exclude chart preparation. The separate rejected Opus audio probe returned no charge information. All chart requests returned valid answers on the first attempt.

To reproduce the scores locally, run `python3 evaluate.py` from this directory in the repository. It joins the blinded choices to the frozen references and reuses the original study’s scoring rules. [Model choices](answers.csv) · [Protocol written before scoring](protocol.md) · [Scoring code](evaluate.py)

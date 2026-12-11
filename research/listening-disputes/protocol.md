# Can a listening comparison resolve disagreements about a guitar note?

Use the same frozen note detections and genuine disagreements from the released Basic Pitch pipeline and the GAPS audio model. For each case, exactly one detector reported a new attack at the indicated time and pitch. The question is whether to include that attack in the GAPS draft. This experiment does not change string choice, note length, or production.

## Before collecting answers

Select disagreements from archived acoustic microphone and electric direct-input recordings with independent string-pickup references. Select by source, direction and time without reading whether the disputed note is correct. Exclude near misses in which the other detector reports the same pitch within 150 milliseconds. Spread up to three cases per direction through each selected recording. Document source coverage and candidate counts. Use a complete, aligned instructional tab with performance video as a separate scored case study if available. The Nocturne F-sharp example is illustrative and stays outside all benchmark totals.

Use each take's independent annotations for scoring after inference. One equal-pitch annotated onset within the benchmark's 60 ms window can match one detected onset. Flag cases whose interpretation could change near the timing boundary. Report pickup results separately from score agreement and synthetic controls. Sampling disputes from each direction tests the decision rule on disagreements. It does not estimate the change in whole-song accuracy.

## Three blinded questions on each dispute

1. Play the original excerpt, identify the pitch and mark the target time. Ask whether a new note of that pitch starts there, with choices present, absent, and unclear.
2. Play the same original followed by two rendered versions of the passage. Both renders have identical surrounding GAPS notes, timing, instrument and mix. One adds the disputed note at the detected pitch, onset and duration. The other omits it. Explain this difference and which option contains the note, without identifying either detector. Ask Gemini Decisions 1 which preview fits the original, or unclear. Randomize which preview comes first. Keep source video where it exists. For audio-only sources, display neutral timing and segment labels.
3. Ask again in a fresh request with the previews reversed and the descriptions relabeled. Decode answers to musical content before comparing them. Check easy known-present and known-absent synthetic examples separately.

## Decision and measurements

The primary policy follows the top choice on the first randomized listening comparison and keeps GAPS on unclear. Compare it against GAPS unchanged and the source-only question with the same fallback. As a prespecified conservative alternative, change GAPS only when both orders agree on the musical content and both give their winner at least 50 percent probability and a ten-point lead. Report fixes, new mistakes, abstentions, changes of mind after swapping, the reference type, and actual billed cost and elapsed time. Do not tune the rules after scoring.

## Expanded model comparison, frozen before scoring

The shared sample uses the earliest selected case per recording and detector direction, plus both artificial controls and the unscored Nocturne example. All compared models get the same underlying audio, question, first preview order and reversed order. The original Gemini Decisions run also covers the full case list. Send Decisions models a synchronized visual track when supported. General chat models get the mono waveform and explicit timestamps for the three segments. The general roster spans Mistral Voxtral Small, Qwen3.8 Omni Flash, OpenAI GPT Audio Mini, Google Gemini 3.8 Flash, OpenAI GPT Audio and Google Gemini 4 Carbon. Probe Gemini Decisions, Clef Omni and both HeyGen Decisions routes. Record unavailable routes separately. For every model also evaluate changing the draft only when both orders give the same clear musical answer. Only Decisions outputs have comparable API choice probabilities for the additional probability rule above. Keep all scored controls, errors and abstentions visible.

If a general model beats GAPS on the shared pickup cases using the first preview order, run the one with the largest net gain on the remaining pickup cases. Break ties by lower measured cost on the shared first-order pickup requests. Freeze this rule before inspecting real scores. Report the remaining cases separately as a check on model selection. They are new disputes from the same takes and players. If no model clears that bar, use GAPS as the outcome of the screen.

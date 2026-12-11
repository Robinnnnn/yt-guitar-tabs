# How the listening test worked

## What counted as correct

Two guitar transcription programs, Basic Pitch and GAPS, listened to the same recordings. We saved their note lists. An eligible disagreement occurred when exactly one program detected a new note of a given pitch and the other had no detection of that pitch within 150 milliseconds. Each test asks whether the GAPS draft should include the disputed note. A “yes” can mean adding a missing note or confirming an existing one. An “I can't tell” leaves the draft as it was.

We selected up to three disagreements from each detector per recording, spaced through the eligible list, before opening the reference labels. For the comparison across models, we used the earliest selected disagreement in each available direction. This gives every model the same cases. The score measures how often it resolves disagreements. Whole songs also contain many notes on which both detectors agree.

| Recordings | Full sample | Shared sample | What the reference establishes |
| --- | ---: | ---: | --- |
| Five acoustic recordings from five GuitarSet players | 30 | 10 | Each string has separate pickup annotations. The models heard the microphone recording. |
| Six electric excerpts from one Guitar-TECHS player | 34 | 12 | A per-string pickup recorded MIDI. The models heard the direct guitar signal. |
| Sky Guitar playing *Romance de Amor* | 3 | 1 | The performer published a lesson arrangement with the video. The reference uses its written notes and attack times located in the audio. All three disputes concern the same repeated E3 pattern. |
| Ilona Guitar playing *Nocturne* | 1 | 1 | The F-sharp at 1 minute 2.47 seconds has no independent label. It is a listening example. |

We matched each detector's complete note list to its reference before looking up the selected cases. A correct detection had the same pitch and matched one reference attack within 60 milliseconds. The questions specified a 100-millisecond window. On the electric recordings, independent timing estimates placed pickup MIDI 30 to 36 milliseconds behind the audio. Correcting for that delay changes three labels in the full sample. The detailed tables also show scores using the raw MIDI clock. [GuitarSet](https://zenodo.org/records/3371780) · [Guitar-TECHS](https://zenodo.org/records/14963133) · [Sky Guitar lesson](https://www.youtube.com/watch?v=GA4mMvBHTAc&t=113s) · [Nocturne performance](https://www.youtube.com/watch?v=gIrNZxDOYUY&t=61s)

## What each model received

Each test used three seconds of original sound with the disputed attack at 1.50 seconds. For the comparison, the original was followed by preview A and preview B. The model received the disputed pitch, the time, which preview included the note, and what the two detectors disagreed about. The detector names and reference answer stayed hidden. A separate request reversed the previews and their descriptions. The two synthesized previews shared all surrounding notes, instrument, pick strength and gain. The only change was the disputed attack. A following attack can be hard to hear when the same note is already ringing.

The four Decisions models received the waveform and a synchronized silent video. The pickup recordings used a neutral timing graphic. The two YouTube performances included the source footage, with the instructional notation cropped from the Romance clip. The six general models received the same sound and the segment timestamps as text. All ten also received the original by itself in a separate request. We verified the source segments against the recordings and checked that the two previews traded places on reversal. [Decisions prompts](decisions-prompts.json) · [General model prompts](general-prompts.json) · [OpenRouter audio input](https://openrouter.ai/docs/guides/overview/multimodal/audio)

Two synthetic checks used exactly the same prompts, visuals, accompaniment and previews. We changed just the original. In the first check it contained the target A, and in the second it omitted it. Before encoding, the originals matched their respective previews sample for sample. A model that consistently picks the first preview, or always accepts the disputed attack, will fail one of the pair. [Play the original with the note](controls/with-note.mp4) · [Play the original without it](controls/without-note.mp4)

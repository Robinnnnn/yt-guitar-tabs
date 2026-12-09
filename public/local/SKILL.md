---
name: yt-guitar-tabs
description: Transcribe a solo guitar video into playable tablature, MIDI and Guitar Pro on this computer.
---

# Video to tabs

Use the full performance at https://youtu.be/VIDEO_ID. Transcribe from the beginning, including when the original link contained a start timestamp. If this is a placeholder, ask for a YouTube video URL. For a nonstandard setup, ask for tuning (low to high), capo and physical fret count. Defaults are E2,A2,D3,G3,B3,E4, no capo, 22 frets.

## Install and verify

Use macOS, Linux or WSL with Git, uv, FFmpeg (including ffprobe), and Deno on PATH. Inspect the readable launcher and scripts at https://github.com/Robinnnnn/skills/tree/a43c989ffcc57c32ae5ee492bb9df2cf3ceebfa1/skills/yt-guitar-tabs. In a fresh work directory, check out that exact revision. uv provisions Python 3.11 and the analysis packages on first use.

```sh
git clone https://github.com/Robinnnnn/skills.git skill-source
git -C skill-source checkout --detach a43c989ffcc57c32ae5ee492bb9df2cf3ceebfa1
skill-source/skills/yt-guitar-tabs/scripts/transcribe --check --output local-check
```

The free check detects notes from generated audio and writes ASCII, MIDI, GP5 and note events. If verification or installation fails, stop and report the error.

## Estimate the cost

Local note detection and mapping are free. Based on measured solo-guitar runs, budget about $0.01–$0.06 per minute for Gemini Decisions 1. Actual charges depend on note density, provider pricing and retries. For a known duration, scale the estimate to the full performance.

If Claude or Codex reviews the outputs under an existing subscription, the additional model spend is the Gemini Decisions 1 charge, subject to the subscription’s own limits. Configure a separate OpenRouter key for Gemini Decisions 1. A subscription does not provide OpenRouter API credit. Optional GLM 5.3 Flash visual review is a separately metered stage available on the hosted site. The local launcher runs Gemini Decisions 1 only. A hosted combined model estimate is a comparison for using both models, excluding any additional agent token charges. For an agent running entirely on metered OpenRouter, add its token charges to the Gemini Decisions 1 estimate. Model choice, reasoning length and retries determine that amount. Use a separate limited key or provider budget if a firm spending ceiling is needed.

## Transcribe

Use OPENROUTER_API_KEY from the user's local environment. If missing, ask the user to configure it privately. Never ask for its value in chat, print it or put it in a file. Run the next command only when the user authorizes paid video review. Detection and guitar mapping run locally. For each attack, a short performance clip and candidate fingerings go to Gemini Decisions 1 (`google/gemini-decision-1`) on OpenRouter. The hosted workflow also offers GLM 5.3 Flash review.

```sh
skill-source/skills/yt-guitar-tabs/scripts/transcribe 'https://youtu.be/VIDEO_ID'
```

Pass --tuning D2,A2,D3,G3,B3,E4 --capo 2 --frets 22 for that setup. Use --output DIRECTORY for another destination. Keep the run directory and rerun the same command to resume saved successful reviews. If YouTube declines the recording, report the source failure.

## Review a difficult phrase

To double-check a section, extract video frames just before, at and after each note onset from the saved performance. This step runs offline.

```sh
skill-source/skills/yt-guitar-tabs/scripts/transcribe --review-phrase guitar-tabs/VIDEO_ID --start 0:08 --end 0:14
```

Inspect the pictures alongside the candidate fingerings. Report which string or fret contacts you can see and where neighboring notes support the hand position. Mark obscured contacts unclear.

## Deliver

In guitar-tabs/VIDEO_ID/ return tab.txt, tab.gp5, performance.mid, notes.json and decisions.json with the title, source and tuning. ASCII and MIDI retain source timing. GP5 uses approximate durations on a 120 BPM grid starting at the first attack. Frets are relative to the capo. Report omitted notes, ambiguous passages, completed checks and reported USD cost; flag any missing charges. Visual preferences are evidence to inspect alongside sustained notes before changing a fingering. Full mixes, slides and obscured hands can reduce accuracy. If vision fails, deliver the saved tab and MIDI and report where review stopped.

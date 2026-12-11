# YouTube to Guitar Tabs

![Ilona Skowrońska playing Chopin’s Nocturne, Op. 9 No. 2, above the synchronized guitar tab](docs/images/nocturne-preview.jpg)

Turn a YouTube guitar performance into tablature. Play the video in sync with the score, drag across the notes to seek, or export ASCII, Guitar Pro and MIDI.

## Try the local demo

With Node.js 22+, npm and Python 3 installed, run these commands from the repository root.

```sh
npm ci
npm run build
npm start
```

Open [localhost:4188](http://localhost:4188) to play the bundled 12-second study. All three exports work without an API key or cloud account.

## Transcribe your own video

Choose **Transcribe your own** in the song menu and paste a YouTube link.

- **Transcribe locally** gives you [instructions for your coding agent](.agents/skills/yt-guitar-tabs/SKILL.md). You’ll need Git, uv, FFmpeg and Deno on your machine. Note detection runs locally. Video fingering checks use your OpenRouter credits.
- **Transcribe remote** runs on a hosted instance. Choose a 15-second preview or the full track. The audio pass produces the tab. Optional Gemini Decisions 1 checks add fingering suggestions to Analysis.

[Phrase-aware Gemini video results](research/phrase-position/README.md) · [Accuracy experiments and benchmarks](research/fingering-review.md) · [Test workflow](.github/workflows/check.yml) · [License](LICENSE) · [Third-party notices](THIRD_PARTY.md)

## Optional Cloudflare hosting

To run your own remote transcription service with saved tabs, follow the [deployment guide](docs/self-hosting.md). Wrangler, D1 and R2 are only needed for self-hosting.

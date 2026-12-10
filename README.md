# yt-guitar-tabs

Play a guitar video alongside synchronized tablature, inspect alternative fingerings and export ASCII tab, Guitar Pro or MIDI. The included 12-second string-crossing study has synthesized audio, an animated fretboard and a score generated from the same note sequence.

## Run the demo

Install Node.js 22 or newer, npm and Python 3. The build uses FFmpeg from the pinned npm dependency or your PATH.

```sh
npm ci
npm run build
npm start
```

Open [the local player](http://localhost:4188). Press play or drag across the score to seek. The demo and its three exports work without a provider account. Its finger positions come directly from the exercise in [scripts/create-demo.py](scripts/create-demo.py).

## Transcribe another video

Select **Transcribe your own** in the song picker and enter the YouTube URL of a solo guitar video.

- **Transcribe locally** gives you the readable instructions to run with an agent on your computer. It needs Git, uv, FFmpeg and Deno. Video review uses an OpenRouter API key from your local environment. The instructions pin the transcription tools to an exact revision.
- **Transcribe remote** uses a hosted runner. The app shows preview and full-track estimates, then redirects the user to OpenRouter to authorize spending. Spotify Basic Pitch detects notes. A fingering search maps pitches to strings and frets. Gemini compares playable alternatives against video clips. GLM reviews disputed fingerings using additional visual context. Each new or resumed review starts with one request. After a successful check, previews and full tracks can check two groups at once with at least $0.16 of the supplementary allowance remaining. Full tracks can check three with $0.24 remaining. When every decoded frame in the passage is identical, the runner keeps the audio-derived tab and skips paid visual review. A fresh still-image job reports zero model requests and $0 in provider charges. Visibility, polyphony and camera angle affect accuracy.

## Self-host the remote workflow

The example Wrangler configuration uses Cloudflare Workers, Durable Objects, Containers, D1 and a private R2 bucket. Enable these services in your account and install Docker for the initial image deployment. The Node demo server serves the frontend and uses process-local state. Use the Worker for durable account history.

1. Authenticate with `npx wrangler login`. Create the database and bucket with `npx wrangler d1 create yt-guitar-tabs-library` and `npx wrangler r2 bucket create yt-guitar-tabs-library`.
2. Set the generated D1 database ID in [wrangler.jsonc](wrangler.jsonc). Adjust resource names there if your account already uses them. Keep the R2 bucket private. The internal container origin in that file is routed by the Worker.
3. Generate two independent random secrets and pipe them directly to Wrangler.

   ```sh
   openssl rand -base64 32 | npx wrangler secret put SESSION_ENCRYPTION_KEY
   openssl rand -base64 32 | npx wrangler secret put RUNNER_SECRET
   ```

4. Run `npx wrangler d1 migrations apply yt-guitar-tabs-library --remote`, then `npm run build` and `npm run deploy:image`. Visit the deployment URL printed by Wrangler. Subsequent application changes can use `npm run deploy`. Rebuild the image when changing native or Python dependencies.
5. Try a preview through the deployed site. OpenRouter supplies a user-authorized spending key through PKCE. The origin must stay stable for users returning to their saved tabs. Account-backed scores, videos, exports and cost records persist through D1 and R2. If the provider omits an account identifier, the generated tab stays associated with that browser session.

The remote runner uses yt-dlp to fetch the source video. Download availability varies by region, video and hosting provider. Charges shown during consent are estimates. The final breakdown reports known provider charges and identifies missing receipts.

## Evaluate the audio transcription

With the runner’s Python dependencies and FFmpeg installed, run `python scripts/benchmark-guitarset.py DATASET results.json` on locally extracted GuitarSet microphone recordings and JAMS annotations. Add `--track RECORDING_STEM` for each recording in a fixed test set. The report counts reference notes, generated notes, one-to-one pitch and onset matches within 60 ms, and matches with the correct string and fret. It also checks whether the video model was offered the annotated fingering among its three options. The benchmark runs offline. [GuitarSet recordings, annotations and license](https://zenodo.org/records/3371780).

A six-player microphone sample had 959 annotated notes and 901 generated notes. Of the 781 pitch/onset matches, 508 landed on the annotated string and fret. At least one offered shape included that position for 769 notes. These counts cover the audio and candidate stages only. Reproduce the sample with these recording IDs.

```text
00_BN2-131-B_solo
01_Funk1-114-Ab_comp
02_Jazz2-110-Bb_solo
03_Rock3-117-Bb_comp
04_SS2-88-F_solo
05_Jazz2-110-Bb_comp
```

[Visual fingering experiments and measured costs](research/fingering-review.md) compare hand crops, full frames and the effect of requiring two models to agree.

## Checks

```sh
npm test
docker build -t yt-guitar-tabs .
docker run --rm yt-guitar-tabs python -m unittest discover -s runner -p 'test_*.py'
```

To regenerate the original example, install FFmpeg and the Python packages from [runner/requirements.txt](runner/requirements.txt), run `python scripts/create-demo.py`, then rebuild the web assets.

The [MIT License](LICENSE) covers the application and demo. See [third-party notices](THIRD_PARTY.md) for the engine and fonts.

# Automatic fretting-hand ranges

This offline research program takes muted performance images and attack times. It returns a fret interval relative to the capo, or an abstention, for each attack. A range is a soft cue for stopped notes. An open string can sound anywhere the hand is positioned.

## Run

Use Python 3.11, a C++17 compiler, and FFmpeg with ffprobe on your path. Run these commands from this directory.

```sh
uv venv --python 3.11 .venv
uv pip install --python .venv/bin/python -r requirements.txt
c++ -fPIC -O3 -ffp-contract=off -std=c++17 -shared search.cpp -o search.so
.venv/bin/python run.py manifest.json ranges.json
```

Each song contains a score-free video path (absolute or relative to the manifest), excerpt start and exclusive end in seconds, capo, maximum playable fret relative to the capo, and attack IDs and times. Attack times use the supplied media clock. This example checks one attack at 2.3 seconds.

```json
{"songs":[{"id":"example","video":"performance.mp4","start":0,"end":8,"capo":0,"frets":22,"events":[{"id":0,"time":2.3}]}]}
```

The acquisition pass tests one frame per second at source times n + 0.25 inside the excerpt. It seeks a narrowing lattice of fret wires, a longitudinal string pattern and a physical nut. FFmpeg detects cuts with scdet threshold 10. A target frame needs a majority of registered rulers in its shot to agree, with supporting anchors at least 1.5 seconds apart. Frame lookup uses presentation timestamps and preserves a delayed video stream start relative to audio.

MediaPipe runs independently on frames with an accepted ruler. At least two non-thumb tips of one hand must project onto the supported neck within 1.5 estimated neck widths of the midline. Two qualifying hands, or an envelope spanning over eight frets, give an abstention. Otherwise the program pads the observed envelope by one fret on each side and clips it to the supported, playable interval.

The output records frame indices, display times, shot IDs, supporting anchors, accepted ranges, abstentions, per-excerpt processing times and shared initialization time. Build and installation time are excluded. The model runs locally without an inference provider. The five-excerpt experiment used FFmpeg 8.0.1 and the versions in requirements.txt on Apple Silicon.

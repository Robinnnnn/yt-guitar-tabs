// Schedule the selected score from the video's clock, including sustained notes
// when the listener seeks or switches versions in the middle of a passage.
export function mountTabAudio(video) {
  let context;
  let recording;
  let tabVideo;
  let pendingTime;
  let notes = [];
  let cursor = 0;
  let timer;
  let enabled = false;
  let bufferedPlayback = false;
  const voices = new Set();

  function stop() {
    clearInterval(timer);
    for (const oscillator of voices) {
      oscillator.disconnect();
      oscillator.stop();
    }
    voices.clear();
  }

  function playNote(note, position, rate) {
    const offset = Math.max(0, position - note.start);
    const remaining = (note.end - Math.max(position, note.start)) / rate;
    if (remaining <= 0.005 || offset >= 5) return;
    const start = context.currentTime + Math.max(0, note.start - position) / rate;
    const end = start + Math.min(remaining, (5 - offset) / rate);
    const hz = 440 * 2 ** ((note.pitch - 69) / 12);
    const peak = 0.065 * Math.sqrt((note.velocity ?? 85) / 127);
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = hz;
    filter.type = 'lowpass';
    filter.Q.value = 0.5;
    filter.frequency.setValueAtTime(Math.min(8000, hz * (2 + 14 * Math.exp(-offset * 4))), start);
    filter.frequency.exponentialRampToValueAtTime(Math.min(8000, hz * 1.5), end);
    envelope.gain.setValueAtTime(0.0001, start);
    const attack = Math.min(start + 0.006, end);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * Math.exp(-offset)), attack);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * Math.exp(-offset - (end - start) * rate)), end);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end + 0.025);
    oscillator.connect(filter).connect(envelope).connect(context.destination);
    oscillator.onended = () => {
      voices.delete(oscillator);
      oscillator.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
    voices.add(oscillator);
    oscillator.start(start);
    oscillator.stop(end + 0.03);
  }

  function schedule() {
    const position = video.currentTime;
    const rate = video.playbackRate;
    while (cursor < notes.length && notes[cursor].start < position + rate * 0.12) {
      playNote(notes[cursor++], position, rate);
    }
  }

  function sync() {
    stop();
    if (!enabled || tabVideo || !bufferedPlayback || video.paused || video.seeking || context?.state !== 'running') return;
    const position = video.currentTime;
    cursor = 0;
    while (cursor < notes.length && notes[cursor].start < position) {
      playNote(notes[cursor++], position, video.playbackRate);
    }
    schedule();
    timer = setInterval(schedule, 40);
  }

  // Keep one seek target across rapid switches while the decoder has no metadata.
  video.addEventListener('loadedmetadata', () => {
    if (pendingTime == null || !video.readyState) return;
    video.currentTime = Math.min(pendingTime, video.duration);
    pendingTime = undefined;
  });
  video.addEventListener('playing', () => { bufferedPlayback = true; sync(); });
  for (const event of ['pause', 'waiting', 'ended', 'emptied']) {
    video.addEventListener(event, () => { bufferedPlayback = false; stop(); });
  }
  video.addEventListener('seeking', stop);
  for (const event of ['seeked', 'ratechange']) video.addEventListener(event, sync);
  window.addEventListener('pagehide', stop);

  async function select(tabSelected) {
    enabled = tabSelected;
    if (enabled && !tabVideo) {
      context ??= new AudioContext();
      if (context.state !== 'running') await context.resume();
    }
    video.muted = enabled && !tabVideo;
    const source = enabled && tabVideo ? tabVideo : recording;
    if (source !== video.getAttribute('src')) {
      const playing = !video.paused && !video.ended;
      const rate = video.playbackRate;
      pendingTime ??= video.currentTime;
      bufferedPlayback = false;
      video.src = source;
      video.defaultPlaybackRate = rate;
      video.playbackRate = rate;
      // Keep play() inside the tap gesture for mobile browsers.
      if (playing) {
        video.play().catch(error => {
          if (error.name !== 'AbortError') video.controls = true;
        });
      }
    }
    sync();
  }

  return {
    setScore(score, renderedVideo) {
      recording ??= video.getAttribute('src');
      tabVideo = renderedVideo;
      notes = tabVideo ? [] : score.events.flatMap(event => event.notes).sort((a, b) => a.start - b.start);
      if (enabled) return select(true);
    },
    select
  };
}

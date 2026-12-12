// Run the tape continuously while the finger moves in one direction. Only
// copy a short window, so rewind never needs a second copy of the whole song.
const windowSeconds = 6;
const crossfade = 0.032;
const idleMs = 85;

function startPass(context, audio, time, direction, volume) {
  const rate = audio.sampleRate;
  const frame = Math.round(time * rate);
  const count = windowSeconds * rate;
  const start = Math.max(0, direction < 0 ? frame - count : frame);
  const end = Math.min(audio.length, direction < 0 ? frame : frame + count);
  if (start >= end) return null;

  const buffer = context.createBuffer(1, end - start, rate);
  const samples = buffer.getChannelData(0);
  audio.copyFromChannel(samples, 0, start);
  if (direction < 0) samples.reverse();

  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 4600;
  filter.Q.value = -3;
  source.connect(filter).connect(gain).connect(context.destination);
  const now = context.currentTime;
  const peak = volume * 0.55;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(peak, now + crossfade);
  source.playbackRate.value = 1.5;
  source.start(now);

  return {
    direction,
    started: now,
    position: time,
    speed: 1.5,
    update(delta, elapsed) {
      // Smooth small variations in finger speed and keep the pitch in a
      // narrow range, even when the full-song slider skips whole passages.
      this.position += direction * this.speed * elapsed;
      const target = Math.max(1, Math.min(2, Math.abs(delta) / elapsed));
      this.speed += (target - this.speed) * (1 - Math.exp(-elapsed / 0.12));
      source.playbackRate.setTargetAtTime(this.speed, context.currentTime, 0.035);
    },
    fade() {
      const t = context.currentTime;
      const level = peak * Math.min(1, (t - now) / crossfade);
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(level, t);
      gain.gain.linearRampToValueAtTime(0, t + crossfade);
      source.stop(t + crossfade);
    },
  };
}

export function createScrubAudio(video, needTap = () => {}, { root = './' } = {}) {
  let enabled = true, disposed = false;
  let context, audio, loading, last, pass, idle;
  function prepare() {
    if (!enabled || loading || audio || video.muted || !window.AudioContext || !window.OfflineAudioContext) return;
    loading = new AbortController();
    const { signal } = loading;
    fetch(new URL(root + 'scrub.mp3', import.meta.url), { priority: 'low', signal })
      .then((response) => {
        if (!response.ok) throw new Error('Missing audio preview');
        return response.arrayBuffer();
      })
      .then((bytes) => {
        if (!signal.aborted) return new OfflineAudioContext(1, 1, 22050).decodeAudioData(bytes);
      })
      .then((buffer) => { if (!signal.aborted) audio = buffer; })
      .catch(() => { if (!signal.aborted) loading = null; }); // A later drag can retry. Seeking still works.
  }
  // Mobile browsers can require an actual tap to unlock sound. Do this
  // synchronously in a gesture, without waiting for the preview to decode.
  function unlock() {
    if (!enabled || video.muted || !window.AudioContext) return;
    try {
      if (!context) {
        context = new AudioContext({ latencyHint: 'interactive' });
        context.onstatechange = () => {
          if (context.state === 'running') needTap(false);
        };
      }
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch { /* The video and slider can always work without Web Audio. */ }
  }
  function stopPass() {
    clearTimeout(idle);
    pass?.fade();
    pass = null;
  }
  function end() {
    stopPass();
    last = null;
  }
  function begin(time) {
    if (!enabled) return;
    end();
    prepare();
    unlock();
    needTap(!video.muted && context?.state === 'suspended');
    last = { time, stamp: context?.currentTime };
  }
  function move(time) {
    if (!enabled || !last || !audio || context?.state !== 'running' || video.muted || !video.volume) return;
    const delta = time - last.time;
    const direction = Math.sign(delta);
    const now = context.currentTime;
    const elapsed = Math.max(0.001, now - last.stamp);
    if (!direction) return;
    if (pass && direction !== pass.direction) {
      // A pixel or two of jitter shouldn't flip the recording backwards.
      if (Math.abs(delta) < 0.024) return;
      stopPass();
    }
    if (pass) {
      pass.update(delta, elapsed);
      const age = now - pass.started;
      // Rejoin the finger on a large jump with a gentle crossfade. Keep
      // even very fast sweeps from turning into a series of tiny chops.
      if (age >= 2.8 || (age >= 0.32 && Math.abs(time - pass.position) > 0.4)) stopPass();
    }
    if (!pass) {
      const start = Math.abs(delta) < 0.18 && elapsed < 0.1 ? last.time : time;
      pass = startPass(context, audio, start, direction, video.volume);
    }
    last = { time, stamp: now };
    clearTimeout(idle);
    idle = setTimeout(stopPass, idleMs);
  }
  function setEnabled(value) {
    if (disposed || enabled === value) return;
    enabled = value;
    if (enabled) return;

    end();
    loading?.abort();
    loading = null;
    // Close only the preview context, including any passes still fading out.
    if (context) {
      context.onstatechange = null;
      context.close().catch(() => {});
      context = null;
    }
    needTap(false);
  }
  function dispose() {
    setEnabled(false);
    disposed = true;
    audio = null;
  }
  return { setEnabled, prepare, unlock, begin, move, end, dispose };
}

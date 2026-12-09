const byId = id => document.getElementById(id);
export const formatClock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds) % 60).padStart(2, '0');

export function mountTransport(video, seek, getTime) {
  const scrub = byId('scrub');
  const toggle = byId('play-toggle');
  const full = byId('full-video');
  const rate = byId('rate');
  const speeds = [0.5, 0.75, 1, 1.25, 1.5];

  function updateRate() {
    const label = video.playbackRate + '×';
    rate.textContent = label;
    rate.setAttribute('aria-label', 'Change playback speed, currently ' + label);
  }

  rate.addEventListener('click', () => {
    const next = speeds.find(speed => speed > video.playbackRate) ?? speeds[0];
    video.defaultPlaybackRate = next;
    video.playbackRate = next;
    updateRate();
  });
  video.addEventListener('ratechange', updateRate);
  updateRate();

  function updateTime() {
    if (!Number.isFinite(video.duration) || !video.duration) {
      scrub.disabled = true;
      scrub.max = 1;
      scrub.value = 0;
      scrub.style.setProperty('--played','0%');
      scrub.removeAttribute('aria-valuetext');
      byId('clock').textContent = '0:00';
      return;
    }
    scrub.disabled = false;
    scrub.max = video.duration;
    const time = getTime();
    scrub.value = time;
    scrub.style.setProperty('--played', (100 * time / video.duration).toFixed(2) + '%');
    const position = formatClock(time) + ' / ' + formatClock(video.duration);
    if (byId('clock').textContent !== position) {
      byId('clock').textContent = position;
      scrub.setAttribute('aria-valuetext', position);
    }
  }
  function updatePlay() {
    const playing = !video.paused && !video.ended;
    toggle.dataset.playing = String(playing);
    toggle.title = playing ? 'Pause performance' : 'Play performance';
    toggle.setAttribute('aria-label', toggle.title);
  }
  function togglePlay() {
    if (video.paused || video.ended) video.play().catch(() => { video.controls = true; });
    else video.pause();
  }
  toggle.addEventListener('click', togglePlay);
  video.addEventListener('click', () => { if (!video.controls) togglePlay(); });
  // Pointer distance is measured in screen pixels so the snap area stays small
  // on both a fifteen-second preview and a full performance.
  let dragId = null;
  function scrubToPointer(event) {
    if (scrub.disabled) return;
    const bounds = scrub.getBoundingClientRect();
    const offset = event.clientX - bounds.left;
    let time = video.duration * offset / bounds.width;
    if (offset <= 10) time = 0;
    if (offset >= bounds.width - 4) time = video.duration;
    seek(time);
  }
  scrub.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || scrub.disabled) return;
    event.preventDefault();
    scrub.focus({preventScroll:true});
    dragId = event.pointerId;
    scrub.setPointerCapture(dragId);
    scrubToPointer(event);
  });
  scrub.addEventListener('pointermove', event => {
    if (event.pointerId === dragId) scrubToPointer(event);
  });
  scrub.addEventListener('pointerup', event => {
    if (event.pointerId !== dragId) return;
    scrubToPointer(event);
    dragId = null;
  });
  scrub.addEventListener('lostpointercapture', () => { dragId = null; });
  scrub.addEventListener('input', () => {
    seek(Number(scrub.value));
  });
  if (!video.requestFullscreen && !video.webkitEnterFullscreen) full.hidden = true;
  full.addEventListener('click', async () => {
    video.controls = true;
    try {
      if (video.requestFullscreen) await video.requestFullscreen();
      else video.webkitEnterFullscreen();
    } catch { video.controls = false; }
  });
  document.addEventListener('fullscreenchange', () => { video.controls = document.fullscreenElement === video; });
  video.addEventListener('webkitendfullscreen', () => { video.controls = false; });
  for (const event of ['emptied', 'loadstart', 'loadedmetadata', 'timeupdate', 'durationchange', 'seeked']) video.addEventListener(event, updateTime);
  for (const event of ['play', 'pause', 'ended']) video.addEventListener(event, updatePlay);
  video.controls = false;
  updateTime();
  updatePlay();
  return updateTime;
}

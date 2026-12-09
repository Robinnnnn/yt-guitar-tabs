// Let the decoder finish a seek before sending the most recent pointer position.
// The score can follow the pointer even while a video byte range is in flight.
export function mountVideoSeek(video, frameFolder, signal) {
  let target = null;
  let decoding = null;
  let frameIndex;
  let preview;
  let revision = 0;

  function clearPreview() {
    revision++;
    preview?.remove();
    preview = null;
  }

  async function previewNote(id, version) {
    frameIndex ??= fetch(frameFolder + '/index.json', {signal})
      .then(response => response.ok ? response.json() : null).catch(() => null);
    const index = (await frameIndex)?.[id]?.[1];
    if (version !== revision || index == null) return;
    const image = new Image();
    image.alt = '';
    image.className = 'scrub-preview';
    image.src = frameFolder + '/' + index + '.jpg';
    try { await image.decode(); } catch { return; }
    if (version !== revision) return;
    if (preview) preview.replaceWith(image);
    else video.parentElement.append(image);
    preview = image;
  }

  function flush() {
    if (target == null || !video.readyState || video.seeking || decoding != null) return;
    decoding = target;
    video.currentTime = target;
  }

  video.addEventListener('loadedmetadata', flush, {signal});
  video.addEventListener('seeked', () => {
    if (video.seeking) return;
    if (decoding === target) {
      target = null;
      clearPreview();
    }
    decoding = null;
    flush();
  }, {signal});
  signal.addEventListener('abort', clearPreview, {once:true});

  return {
    get time() { return target ?? video.currentTime; },
    seek(time, eventId) {
      if (eventId == null && video.readyState) {
        clearPreview();
        target = decoding = null;
        video.currentTime = time;
        return;
      }
      target = time;
      if (frameFolder && eventId != null) {
        const version = ++revision;
        // A buffered video usually supplies the exact frame before the next paint.
        requestAnimationFrame(() => {
          if (version === revision) void previewNote(eventId, version);
        });
      } else clearPreview();
      flush();
    }
  };
}

export function mountSnow(button) {
  let layer;
  function setSnow(enabled) {
    button.setAttribute('aria-pressed', String(enabled));
    if (!enabled) {
      layer?.remove();
      layer = null;
      return;
    }

    layer = document.createElement('div');
    layer.className = 'snowfall';
    layer.setAttribute('aria-hidden', 'true');
    const count = Math.min(96, Math.max(28, Math.round(innerWidth / 12)));
    for (let i = 0; i < count; i++) {
      const flake = document.createElement('i');
      const fall = 15 + Math.random() * 13;
      flake.style.setProperty('--x', ((i + Math.random()) / count * 100) + '%');
      flake.style.setProperty('--size', (2.5 + Math.random() * 2.7) + 'px');
      flake.style.setProperty('--fall', fall + 's');
      flake.style.setProperty('--delay', (-Math.random() * fall) + 's');
      flake.style.setProperty('--sway', (2.8 + Math.random() * 3) + 's');
      flake.style.setProperty('--drift', (10 + Math.random() * 22) + 'px');
      flake.style.setProperty('--opacity', 0.54 + Math.random() * 0.29);
      layer.append(flake);
    }
    document.body.append(layer);
  }

  const preference = 'yt-guitar-tabs:snow';
  let enabled = true;
  try { enabled = localStorage.getItem(preference) !== 'off'; } catch {}
  setSnow(enabled);
  button.addEventListener('click', () => {
    const next = !layer;
    setSnow(next);
    try { localStorage.setItem(preference, next ? 'on' : 'off'); } catch {}
  });
}

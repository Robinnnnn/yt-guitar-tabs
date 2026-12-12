// Private jobs, grants and estimates belong to the existing checkout. Carry
// only a local UI marker through that flow, including the OAuth round trip.
export function checkoutPath(path, source = location.search) {
  if (new URLSearchParams(source).get('from') !== 'nocturne') return path;
  if (!path.startsWith('/?')) return path;
  const params = new URLSearchParams(path.slice(2));
  if (!params.has('job') && params.get('add') !== '1') return path;
  params.set('from', 'nocturne');
  return '/?' + params;
}

const key = 'tab-session/nocturne-return';

export function rememberPlayer(song, time, glow, theme) {
  const params = new URLSearchParams({ song, t: time.toFixed(3), glow });
  if (theme) params.set('theme', theme);
  try { sessionStorage.setItem(key, params.toString()); } catch { /* Back still has the timestamp. */ }
  history.replaceState(history.state, '', '/nocturne/?' + params);
}

// Never use a supplied URL as the link destination. Only restore the
// public performance, its timestamp and appearance in the originating tab.
export function playerReturn(params) {
  if (params.get('from') !== 'nocturne' || !(params.has('job') || params.get('add') === '1')) return null;
  const resume = new URLSearchParams();
  try {
    const saved = new URLSearchParams(sessionStorage.getItem(key) || '');
    for (const name of ['song', 't', 'glow', 'theme']) {
      if (saved.has(name)) resume.set(name, saved.get(name));
    }
  } catch { /* Use the default player. */ }
  return '/nocturne/' + (resume.size ? '?' + resume : '');
}

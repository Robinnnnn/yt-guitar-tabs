export function nocturneRedirect(url, method) {
  if (method !== 'GET' && method !== 'HEAD') return;
  const canonical = '/nocturne/';
  if (url.pathname === '/' && url.searchParams.get('view') === 'nocturne') {
    const params = new URLSearchParams(url.search);
    params.delete('view');
    return canonical + (params.size ? '?' + params : '');
  }
  if (url.pathname !== canonical && /^\/(?:%5c)?nocturne\/?$/i.test(url.pathname)) {
    return canonical + url.search;
  }
}

// Only the standalone demo defaults to Nocturne. Existing links and checkout
// callbacks retain the classic player, as do full catalogs.
export function demoHome(url, catalog) {
  return url.pathname === '/' && !url.search &&
    catalog.length === 1 && catalog[0].syntheticDemo === true;
}

const homeDescription = 'Turn a guitar video into playable tabs. Follow each note as the video plays, then download the score as ASCII, Guitar Pro, or MIDI.';

export function shareInfo(url, catalog) {
  const query = url.searchParams;
  const id = query.get('song');
  const publicRoute = !query.has('job') && !query.has('library') && !query.has('add');
  const song = publicRoute && query.getAll('song').length === 1 && /^[\w-]{11}$/.test(id || '')
    ? catalog.find(item => item.id === id) : null;
  const demo = (song ?? catalog[0])?.syntheticDemo;
  const canonical = new URL('/',url.origin);
  if (song) canonical.searchParams.set('song',song.id);
  return {
    title:song?.title || 'YouTube to Guitar Tabs',
    description:song?.syntheticDemo ? 'Follow an original string-crossing exercise beside its animated fretboard.' : song ? 'Follow ' + song.artist + '’s performance note by note.' : homeDescription,
    canonical:canonical.href,
    image:new URL('/share/' + (song?.id || 'home') + (demo ? '-v2.jpg' : '.jpg?v=2'),url.origin).href,
    alt:song?.syntheticDemo ? 'An animated fretboard beside the study title and description, above the player’s tablature with the sounding notes highlighted.' : song ? song.artist + ' playing guitar above a passage from the tablature.' : 'A guitarist’s fretting hand beside the site title and description, above the player’s six-line tablature with sounding notes highlighted in blue.',
  };
}

function meta(info) {
  return [
    ['name','description',info.description],
    ['property','og:type','website'], ['property','og:site_name','YouTube to Guitar Tabs'],
    ['property','og:title',info.title], ['property','og:description',info.description], ['property','og:url',info.canonical],
    ['property','og:image',info.image], ['property','og:image:type','image/jpeg'],
    ['property','og:image:width','1200'], ['property','og:image:height','630'], ['property','og:image:alt',info.alt],
    ['name','twitter:card','summary_large_image'], ['name','twitter:title',info.title], ['name','twitter:description',info.description],
    ['name','twitter:image',info.image], ['name','twitter:image:alt',info.alt],
  ];
}

const escape = text => text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function renderSharePage(html, url, catalog) {
  const data = shareInfo(url,catalog);
  const head = ['<title>' + escape(data.title) + '</title>', '<link rel="canonical" href="' + escape(data.canonical) + '">'];
  for (const [attr,key,value] of meta(data)) head.push('<meta ' + attr + '="' + key + '" content="' + escape(value) + '">');
  return html.replace(/<title>[^<]*<\/title>/, () => head.join('\n  '));
}

export function updateSharePage(url, catalog) {
  const data = shareInfo(url,catalog);
  document.title = data.title;
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.append(canonical);
  }
  canonical.href = data.canonical;
  for (const [attr,key,value] of meta(data)) {
    const tag = document.querySelector('meta[' + attr + '="' + key + '"]');
    if (tag) tag.content = value;
  }
}

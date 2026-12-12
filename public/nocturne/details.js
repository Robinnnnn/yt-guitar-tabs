// Use the links published by each performer, not a search for the song
// title. Only a verified tab of the artist's own arrangement gets a CTA.
const artists = {
  '4fuF9uU26X8': {
    youtube: '@davidelabbatemusic', instagram: 'davidelabbate_music',
  },
  janKkHWiP38: {
    youtube: '@ChrisWhitemanGuitar', instagram: 'chriswhitemanmusic',
    spotify: '17IsXAmXshdrq8deqy6s92',
    tab: 'https://www.musicnotes.com/l/NtLMS',
    more: {
      Website: 'https://www.chriswhitemanmusic.com/',
      Facebook: 'https://www.facebook.com/ChrisWhitemanMusic/',
      Patreon: 'https://www.patreon.com/ChrisWhitemanMusic',
      'Apple Music': 'https://music.apple.com/us/artist/chris-whiteman/1511198281',
      HearNow: 'https://chriswhiteman.hearnow.com/',
      Arrangements: 'https://www.chriswhitemanmusic.com/chord-melody',
    },
  },
  gIrNZxDOYUY: {
    youtube: '@ilona.guitar', instagram: 'ilona.guitar', tiktok: '@ilona.guitar',
    tab: 'https://ilonaguitar.gumroad.com/l/chopinnocturne',
    more: {
      Patreon: 'https://www.patreon.com/ilonaguitar',
      'Guitar school': 'https://ilonaguitarschool.carrd.co/',
      'Buy Me a Coffee': 'https://www.buymeacoffee.com/ilonaguitar',
    },
  },
  ej95s3triFs: {
    youtube: '@YenneLee', instagram: 'yennelee', spotify: '5wF9b5ANxY6hvPee3UHcJB',
    // Her video links this 2024 edition. Her catalog also lists international stores.
    tab: 'https://yennelee.com/product/autumnleavesyennelee2024tab/',
    more: {
      Website: 'https://yennelee.com/',
      Facebook: 'https://www.facebook.com/ylguitar/',
      'Apple Music': 'https://music.apple.com/us/artist/yenne-lee/1146549108',
      Lessons: 'https://yennelee.com/lessons/',
      'Other tab stores': 'https://yennelee.com/sheet-music-list/',
    },
  },
  'qyOFmR5Om-4': {
    youtube: '@AntoineBoyerMusic', instagram: 'antoineboyermusic', spotify: '2UKlumP0ZZDFcnuOSeNxHP',
    more: {
      Website: 'https://www.antoineboyermusic.com/',
      Facebook: 'https://www.facebook.com/antoineboyermusic/',
      'Apple Music': 'https://music.apple.com/us/artist/antoine-boyer/519935732',
      Deezer: 'https://www.deezer.com/artist/5371171',
      Soundslice: 'https://www.soundslice.com/users/antoineboyermusic/',
      Store: 'https://www.antoineboyermusic.com/store',
    },
  },
  bApQqay1iJA: {
    youtube: '@GianPieroFerrini', instagram: 'gian.piero.ferrini', facebook: 'FerriniGianPiero',
  },
};

export function songDetails(song) {
  // The full transcription and the two studies share a recording, not a score.
  const id = song.id.replace(/-(full|195)$/, '');
  const start = song.sourceStart ? '&t=' + song.sourceStart + 's' : '';
  const data = artists[id] ?? {};
  const profiles = {};
  if (data.youtube) profiles.YouTube = 'https://www.youtube.com/' + data.youtube;
  if (data.instagram) profiles.Instagram = 'https://www.instagram.com/' + data.instagram + '/';
  if (data.spotify) profiles.Spotify = 'https://open.spotify.com/artist/' + data.spotify;
  if (data.facebook) profiles.Facebook = 'https://www.facebook.com/' + data.facebook;
  if (data.tiktok) profiles.TikTok = 'https://www.tiktok.com/' + data.tiktok;
  return {
    artist: song.artist.replace(' (Bee Gees)', ''),
    profiles, more: data.more ?? {}, tab: data.tab,
    video: song.syntheticDemo ? null : 'https://www.youtube.com/watch?v=' + id + start,
    downloads: song.data.startsWith('/nocturne/') ? song.data : '/songs/' + id,
  };
}

function artistLink(service, url, artist, iconOnly) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  if (iconOnly) {
    a.title = service;
    a.setAttribute('aria-label', artist + ' on ' + service);
  } else a.append(service);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#' + (iconOnly ? service.toLowerCase() : 'external'));
  svg.append(use);
  a.append(svg);
  return a;
}

export function mountDetails(film) {
  const trigger = document.querySelector('#show-details');
  const dialog = document.querySelector('#details');
  const more = dialog.querySelector('#more-profiles');
  const links = dialog.querySelector('#artist-links');
  const support = dialog.querySelector('#artist-tab');
  function expand(show) {
    links.hidden = !show;
    more.setAttribute('aria-expanded', String(show));
  }
  more.onclick = () => expand(links.hidden);
  function sync() {
    trigger.hidden = !film.paused || film.seeking || film.readyState < 2 || !!film.error;
    if (!film.paused && dialog.open) dialog.close();
  }
  for (const event of ['loadeddata', 'canplay', 'play', 'pause', 'seeking', 'seeked', 'emptied', 'error']) {
    film.addEventListener(event, sync);
  }
  trigger.onclick = () => {
    expand(false);
    dialog.showModal();
    dialog.scrollTop = 0;
    trigger.setAttribute('aria-expanded', 'true');
  };
  dialog.onclose = () => trigger.setAttribute('aria-expanded', 'false');
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
  // Keep player shortcuts out of the modal. Native Escape and Tab still work.
  dialog.onkeydown = event => event.stopPropagation();
  dialog.querySelector('#close-details').onclick = () => dialog.close();

  return song => {
    if (dialog.open) dialog.close();
    trigger.hidden = true;
    const info = songDetails(song);
    dialog.querySelector('#details-song').textContent = song.title;
    dialog.querySelector('#details-artist').textContent = info.artist;
    const video = dialog.querySelector('#details-video');
    if (info.video) {
      video.href = info.video;
      video.setAttribute('aria-label', song.title + ' on YouTube');
    } else {
      video.removeAttribute('href');
      video.removeAttribute('aria-label');
    }
    dialog.querySelector('.artist-row nav').hidden = !Object.keys(info.profiles).length && !Object.keys(info.more).length;
    dialog.querySelector('#artist-profiles').replaceChildren(
      ...Object.entries(info.profiles).map(([name, url]) => artistLink(name, url, info.artist, true)));
    links.replaceChildren(...Object.entries(info.more).map(([name, url]) => artistLink(name, url, info.artist, false)));
    more.hidden = !links.childElementCount;
    support.hidden = !info.tab;
    if (info.tab) support.href = info.tab;
    else support.removeAttribute('href');
    const label = song.preview ? song.title + ' (' + song.sourceStart + 's excerpt)' : song.title;
    dialog.querySelector('#score-downloads').setAttribute('aria-label', song.preview
      ? 'Download generated tabs for this 30-second excerpt' : 'Download generated tabs');
    for (const link of dialog.querySelectorAll('[data-file]')) {
      link.setAttribute('aria-label', 'Download ' + link.textContent + (song.preview ? ' excerpt' : ''));
      link.href = info.downloads + '/' + link.dataset.file;
      link.download = label + '.' + link.dataset.file.split('.').pop();
    }
  };
}

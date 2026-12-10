import { canRetryJob, generationRequestSignal, reviewProgress, stepStates } from './generation-steps.js';
import { plannedInput, reviewSelection, samePlannedRequest } from './generation-plan.js';
import { hasLibraryAccount, observeConnection, refreshConnection, remainingCredit } from './connection.js';
import { chooseGrant, mountEstimate, previewPastEnd, signInForLibrary } from './generation-consent.js';

const byId = id => document.getElementById(id);
const draftKey = 'yt-guitar-tabs/generation-draft';
const jobsKey = 'yt-guitar-tabs/generations';
const pendingPrefix = 'yt-guitar-tabs/pending-generation/';
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

function read(key) {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
}

export function savedJobs() {
  const jobs = read(jobsKey);
  return Array.isArray(jobs) ? jobs.filter(job => uuid.test(job?.id)) : [];
}

function rememberJob(job) {
  const jobs = savedJobs();
  const existing = jobs.find(item => item.id === job.id);
  const record = {id:job.id, title:job.title || existing?.title, mode:job.mode || existing?.mode};
  try { sessionStorage.setItem(jobsKey, JSON.stringify([record, ...jobs.filter(item => item.id !== job.id)])); } catch { /* The job URL still works. */ }
}

function timestamp(value) {
  if (!value) return 0;
  if (/^\d+(?:\.\d+)?$/.test(value)) return Math.floor(Number(value));
  const parts = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i.exec(value);
  if (!parts) throw new Error('Use a YouTube timestamp such as 90 or 1m30s.');
  return Number(parts[1] || 0) * 3600 + Number(parts[2] || 0) * 60 + Number(parts[3] || 0);
}

export function youtubeInput(raw, mode) {
  const invalid = 'Enter a YouTube video link.';
  let url;
  const value = raw.trim();
  try { url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : 'https://' + value); } catch { throw new Error(invalid); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) throw new Error(invalid);
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  let videoId;
  if (host === 'youtu.be') videoId = url.pathname.slice(1);
  if (['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) {
    videoId = url.pathname === '/watch' ? url.searchParams.get('v') : /^\/(?:embed|live|shorts)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  }
  if (!/^[\w-]{11}$/.test(videoId || '')) throw new Error(invalid);
  const startSeconds = mode === 'full' ? 0 : timestamp(url.searchParams.get('t') || url.searchParams.get('start') || new URLSearchParams(url.hash.slice(1)).get('t'));
  if (!Number.isSafeInteger(startSeconds)) throw new Error('Enter a valid YouTube timestamp.');
  return {videoId, startSeconds, mode};
}

const stage = byId('add-song');
const transport = document.querySelector('.transport');
const emptySheet = byId('empty-sheet');
const navigatePage = path => location.assign(path);

new ResizeObserver(() => {
  const rows = emptySheet.querySelector('.blank-score');
  const first = rows.firstElementChild;
  if (!first.offsetHeight) return;
  const count = Math.max(1, Math.floor(emptySheet.clientHeight / first.offsetHeight));
  while (rows.childElementCount < count) rows.append(first.cloneNode(true));
  while (rows.childElementCount > count) rows.lastElementChild.remove();
}).observe(emptySheet);

export function showGenerationPage(title, {navigate = navigatePage} = {}) {
  restoreGenerationLayout();
  byId('title').textContent = title;
  byId('generation-announcement').textContent = '';
  byId('artist').textContent = '';
  byId('review-title').textContent = 'Analysis';
  byId('score-title').textContent = 'Tabs';
  byId('score-title').classList.remove('sr-only');
  document.querySelector('.workspace').hidden = false;
  stage.hidden = false;
  emptySheet.hidden = false;
  transport.inert = true;
  byId('generation-form').hidden = true;
  byId('generation-message').textContent = '';
  byId('refresh-job').hidden = true;
  byId('job-progress').hidden = true;
  byId('job-steps').hidden = true;
  const back = byId('edit-generation');
  back.hidden = true;
  back.textContent = 'Back to link';
  back.onclick = () => navigate('/?add=1');
  byId('song-meta').hidden = true;
  byId('setup').hidden = true;
}

function restoreGenerationLayout() {
  delete document.querySelector('.workspace').dataset.draft;
  if (stage.parentElement !== byId('video').parentElement) byId('video').after(stage);
  byId('sheet').setAttribute('aria-label', 'Guitar tab. Tap a fret or drag across the notes to seek.');
}

export function showDraftLayout(playback) {
  document.querySelector('.workspace').dataset.draft = playback ? 'video' : 'score';
  byId('review-message').before(stage);
  emptySheet.hidden = true;
  transport.inert = !playback;
  byId('score-title').textContent = 'Draft tablature';
  byId('sheet').setAttribute('aria-label', playback ? 'Draft guitar tab. Tap a fret to seek.' : 'Draft guitar tab. Select a fingering to inspect it.');
  byId('generation-announcement').textContent = 'Draft tablature is available.';
}

export function hideGenerationPage() {
  restoreGenerationLayout();
  stage.hidden = true;
  byId('score-title').classList.add('sr-only');
  emptySheet.hidden = true;
  transport.inert = false;
}

export function mountGenerationForm({signal = new AbortController().signal, navigate = navigatePage, songs = []} = {}) {
  const form = byId('generation-form');
  const url = byId('youtube-url');
  const preview = byId('generate-preview');
  const full = byId('generate-full');
  const remote = byId('remote-dialog');
  const remoteOpen = byId('remote-open');
  byId('remote-close').addEventListener('click', () => remote.close(), {signal});
  signal.addEventListener('abort', () => { if (remote.open) remote.close(); }, {once:true});
  const message = byId('generation-message');
  const draft = read(draftKey) || {};
  // Older drafts kept just one ID. It may be the only record of a lost response.
  if (!draft.version && typeof draft.signature === 'string' && uuid.test(draft.requestId)
      && !savedJobs().some(job => job.id === draft.requestId)) {
    const key = pendingPrefix + draft.signature;
    try {
      if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, draft.requestId);
    } catch { /* Submission checks that the draft can be saved before proceeding. */ }
  }
  const primary = byId('plan-primary');
  let previous;
  try { previous = JSON.parse(draft.signature); } catch { /* A fresh form has no saved request. */ }
  primary.checked = (draft.reviewSelection || reviewSelection(previous || {})).primary;
  function selection() {
    return {primary:primary.checked};
  }
  function readInput(kind) {
    return plannedInput(youtubeInput(url.value, kind), selection());
  }
  const callback = new URL(location.href);
  const requestedMode = callback.searchParams.get('action');
  if (['preview','full'].includes(requestedMode)) {
    callback.searchParams.delete('action');
    history.replaceState(history.state, '', callback);
    let announced = false;
    observeConnection(connected => {
      if ((!connected && !hasLibraryAccount()) || announced) return;
      announced = true;
      byId('generation-announcement').textContent = 'OpenRouter connected. Choose a generation to start.';
      requestAnimationFrame(() => {
        if (signal.aborted || remote.open || document.querySelector('dialog[open]')) return;
        remote.showModal();
        (requestedMode === 'preview' ? preview : full).focus({preventScroll:true});
      });
    }, signal);
  }
  let mode = draft.mode === 'full' ? 'full' : 'preview';
  setBusy(false);
  url.removeAttribute('aria-invalid');
  url.value = draft.url?.trim() ? draft.url : '';
  let firstClick = false;
  url.addEventListener('focus', () => {
    url.select();
    firstClick = true;
  }, {signal});
  url.addEventListener('click', () => {
    if (firstClick) {
      // WebKit places the caret after dispatching the first tap's click.
      requestAnimationFrame(() => {
        if (!signal.aborted && document.activeElement === url) url.select();
      });
    }
    firstClick = false;
  }, {signal});
  url.addEventListener('input', () => { firstClick = false; }, {signal});
  form.hidden = false;

  function setBusy(busy) {
    url.disabled = remoteOpen.disabled = preview.disabled = full.disabled = busy;
    byId('local-open').disabled = busy;
  }
  function save() {
    draft.version = 2;
    draft.url = url.value;
    draft.mode = mode;
    draft.reviewSelection = selection();
    sessionStorage.setItem(draftKey, JSON.stringify(draft));
  }
  function updateActions() {
    let resume = false;
    if (draft.resume) {
      try {
        resume = samePlannedRequest(draft.signature, readInput(draft.mode));
      } catch { /* The link is still being edited. */ }
    }
    preview.querySelector('span').textContent = resume && draft.mode === 'preview' ? 'Resume preview' : '15 sec preview';
    full.querySelector('span').textContent = resume && draft.mode === 'full' ? 'Resume full track' : 'Full track';
  }
  const refreshEstimate = mountEstimate(signal, readInput, () => mode, songs);
  function edited() {
    message.textContent = '';
    url.removeAttribute('aria-invalid');
    try { save(); } catch { /* Submit reports if the draft cannot be saved. */ }
    updateActions();
    refreshEstimate();
  }
  url.addEventListener('input', edited, {signal});
  primary.addEventListener('change', edited, {signal});
  updateActions();
  refreshEstimate();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (url.disabled) return;
    if (!remote.open || ![preview,full].includes(event.submitter)) {
      try {
        youtubeInput(url.value, 'full');
        message.textContent = '';
        if (!remote.open) remote.showModal();
      } catch (error) {
        message.textContent = error.message;
        url.setAttribute('aria-invalid', 'true');
        url.focus();
      }
      return;
    }
    const button = event.submitter;
    mode = button.value;
    refreshEstimate();
    let input;
    try {
      input = readInput(mode);
      if (previewPastEnd(input)) throw new Error('Choose a timestamp before the end of the video.');
    } catch (error) {
      remote.close();
      message.textContent = error.message;
      url.setAttribute('aria-invalid', 'true');
      url.focus();
      return;
    }
    remote.close();
    const signature = JSON.stringify(input);
    const pendingKey = pendingPrefix + signature;
    try {
      if (draft.signature !== signature || !uuid.test(draft.requestId)) {
        // A previous version may have sent this request before losing its response.
        // Reuse its ID while sending only the terms shown on the current form.
        let pending = sessionStorage.getItem(pendingKey);
        if (!uuid.test(pending) && samePlannedRequest(draft.signature, input)) pending = draft.requestId;
        if (!uuid.test(pending)) {
          for (let i = 0; i < sessionStorage.length; i++) {
            const key = sessionStorage.key(i);
            if (key?.startsWith(pendingPrefix) && samePlannedRequest(key.slice(pendingPrefix.length), input)) {
              pending = sessionStorage.getItem(key);
              if (uuid.test(pending)) break;
            }
          }
        }
        const resume = Boolean(draft.resume && pending === draft.requestId);
        if (resume && JSON.parse(draft.signature).secondaryBudgetUsd !== 0) {
          sessionStorage.setItem(pendingPrefix + draft.signature, pending);
        }
        draft.resume = resume;
        draft.signature = signature;
        draft.requestId = uuid.test(pending) ? pending : crypto.randomUUID();
      }
      save();
    } catch {
      message.textContent = 'Enable session storage to save your link before generating.';
      return;
    }
    setBusy(true);
    let navigating = false;
    let focusGenerate = false;
    try {
      const connected = await refreshConnection();
      if (signal?.aborted) return;
      if (connected === null) throw new Error('Could not check your OpenRouter connection. Please try again.');
      // An older paid submission may already have been accepted. Check its ID
      // before asking for a new grant, including after returning from sign-in.
      let olderSubmission = false;
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (!key?.startsWith(pendingPrefix) || key === pendingKey || sessionStorage.getItem(key) !== draft.requestId) continue;
        const oldSignature = key.slice(pendingPrefix.length);
        if (samePlannedRequest(oldSignature, input) && JSON.parse(oldSignature).secondaryBudgetUsd !== 0) olderSubmission = true;
      }
      if (olderSubmission) {
        if (!connected && !hasLibraryAccount()) {
          navigating = await signInForLibrary('/?add=1&action=' + mode, signal);
          return;
        }
        const existing = await fetch('/api/generations/' + draft.requestId, {cache:'no-store', signal});
        if (existing.ok) {
          const job = await existing.json();
          if (job.id !== draft.requestId || !samePlannedRequest(JSON.stringify(job), input)) {
            throw new Error('Could not confirm the previous transcription.');
          }
          rememberJob(job);
          navigating = true;
          navigate('/?job=' + job.id);
          return;
        }
        if (existing.status !== 404) throw new Error(generationError(existing.status));
      }
      const audioOnly = input.primaryReviewEnabled === false;
      if (audioOnly) {
        if (!connected && !hasLibraryAccount()) {
          navigating = await signInForLibrary('/?add=1&action=' + mode, signal, true);
          return;
        }
      } else {
        const approved = await chooseGrant(input, connected ? remainingCredit() ?? Infinity : null, signal, '/?add=1&action=' + mode);
        if (approved !== 'existing') {
          navigating = approved === 'redirect';
          return;
        }
      }
      message.textContent = 'Starting transcription…';
      // The result can be lost even after the server accepts the job. Keep the ID
      // for this exact input across draft edits until a response confirms the job.
      const requestId = draft.requestId;
      sessionStorage.setItem(pendingKey, requestId);
      // A paid submission can succeed after the user switches songs. Save its job
      // in this tab's picker, while the route signal protects the current screen.
      let res = await fetch('/api/generations', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...input, requestId}),
      });
      if (res.status === 409) {
        // A job accepted under older terms already exists. Recover it without resubmitting.
        const existing = await fetch('/api/generations/' + requestId, {cache:'no-store'});
        if (existing.ok) {
          const job = await existing.clone().json();
          if (job.id === requestId && samePlannedRequest(JSON.stringify(job), input)) res = existing;
        }
      }
      if (res.status !== 401) {
        if (!res.ok) {
          const problem = await res.json().catch(() => ({}));
          throw new Error(generationError(res.status, problem.error));
        }
        const job = await res.json();
        if (!uuid.test(job.id)) throw new Error('Could not confirm the transcription. Try again to check this request.');
        rememberJob({...input, ...job});
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
          const key = sessionStorage.key(i);
          if (key?.startsWith(pendingPrefix) && sessionStorage.getItem(key) === requestId) sessionStorage.removeItem(key);
        }
        if (signal?.aborted) return;
        navigating = true;
        navigate('/?job=' + job.id);
        return;
      }
      if (signal?.aborted) return;
      message.textContent = '';
      if (audioOnly) {
        navigating = await signInForLibrary('/?add=1&action=' + mode, signal, true);
        return;
      }
      const grant = await chooseGrant(input, null, signal, '/?add=1&action=' + mode);
      navigating = grant === 'redirect';
      focusGenerate = !navigating && !signal.aborted;
    } catch (error) {
      if (signal?.aborted) return;
      message.textContent = error instanceof TypeError ? 'Could not reach the server. Try again to check this request.' : error.message;
    } finally {
      if (!navigating && !signal.aborted) {
        setBusy(false);
        if (focusGenerate) remoteOpen.focus({preventScroll:true});
      }
    }
  }, {signal});
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      setBusy(false);
      message.textContent = '';
    }
  }, {signal});
}

function generationError(status, error) {
  const messages = {
    400:'The server could not use this video or timestamp.',
    402:'Your OpenRouter credits or key limit are insufficient.',
    403:'This transcription is unavailable in this browser session.',
    404:'This transcription is unavailable in this browser session.',
    409:'The request conflicts with an existing transcription.',
    429:'Too many requests. Please try again later.',
    503:'Transcription is currently unavailable. Please try again later.',
  };
  if (typeof error === 'string' && /\s/.test(error)) return error;
  return messages[status] || 'Could not confirm the transcription. Try again to check this request.';
}

function renderJobProgress(job, unchangedMs = 0) {
  const stage = String(job.stage || '');
  const review = reviewProgress(stage);
  const metered = review?.metered;
  const phase = review ? review.phase
    : stage.startsWith('Detecting guitar notes') ? 'Listening for notes'
    : stage.includes('score and downloads') ? 'Preparing your tabs'
    : stage.includes('performance video') ? 'Preparing video'
    : stage && stage !== 'Starting transcription' ? stage.replaceAll('_', ' ')
    : job.status === 'queued' ? 'Waiting to start' : 'Starting transcription';
  const title = byId('job-phase');
  if (title.textContent !== phase) title.textContent = phase;
  byId('job-progress').hidden = false;
  const meter = byId('job-meter');
  meter.hidden = !metered;
  byId('job-count').parentElement.hidden = !metered;
  if (metered) {
    byId('job-step').textContent = review.label;
    byId('job-count').textContent = review.count;
    meter.setAttribute('aria-label', phase);
    meter.max = review.total;
    meter.value = review.done;
  }
  byId('job-hint').textContent = job.status === 'ready' ? ''
    : metered && unchangedMs >= 60_000 ? 'Waiting for the next progress update.'
    : 'You can return to this tab later.';
}

function pollDelay(ms, signal, shortcut) {
  if (signal?.aborted) return Promise.resolve();
  return new Promise(resolve => {
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', done);
      shortcut?.removeEventListener('click', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener('abort', done, {once:true});
    shortcut?.addEventListener('click', done, {once:true});
  });
}

function showAccessProblem(id, status, signal) {
  const check = byId('refresh-job');
  byId('job-progress').hidden = true;
  byId('job-steps').hidden = true;
  byId('edit-generation').hidden = false;
  if (status === 401) {
    byId('generation-message').textContent = 'Sign in to open this saved tab.';
    check.hidden = false;
    check.textContent = 'Sign in with OpenRouter';
    check.addEventListener('click', () => signInForLibrary('/?job=' + id, signal), {signal});
    signal.addEventListener('abort', () => { check.textContent = 'Check again'; }, {once:true});
  } else {
    byId('generation-message').textContent = 'This tab is unavailable for this account or session.';
  }
}

export async function loadFinalScore(job, signal, onAccessLost) {
  const check = byId('refresh-job');
  let failures = 0;
  while (!signal.aborted) {
    try {
      const response = await fetch('/api/generations/' + job.id + '/score.json', {
        cache:'no-store', signal:generationRequestSignal(signal)
      });
      if ([401,403,404].includes(response.status)) {
        if (signal.aborted) return;
        onAccessLost();
        showAccessProblem(job.id, response.status, signal);
        return;
      }
      if (!response.ok) throw new Error('Final score unavailable');
      return await response.json();
    } catch {
      if (signal.aborted) return;
      byId('generation-message').textContent = 'The finished tabs could not be loaded. Checking again automatically.';
      check.hidden = false;
      await pollDelay(Math.min(30_000, 3000 * 2 ** failures++), signal, check);
      if (!signal.aborted) check.hidden = true;
    }
  }
}

export async function waitForJob(id, {signal, navigate = navigatePage, requestDraft, onAccessLost} = {}) {
  const message = byId('generation-message');
  const check = byId('refresh-job');
  const edit = byId('edit-generation');
  edit.onclick = () => navigate('/?add=1');
  if (!uuid.test(id)) {
    message.textContent = 'This transcription link is invalid.';
    edit.hidden = false;
    return;
  }
  message.textContent = '';
  renderJobProgress({stage:'Opening your tabs',status:'ready'});
  const completed = new Set();
  const showSteps = job => {
    const steps = byId('job-steps');
    steps.hidden = false;
    stepStates(job, completed).forEach((state, i) => {
      const step = steps.children[i];
      step.dataset.state = state;
      const label = step.firstChild.textContent;
      if (!step.lastElementChild) step.append(document.createElement('small'));
      step.lastElementChild.textContent = state === 'skipped' ? 'Skipped' : '';
      step.setAttribute('aria-label', label + (['complete','skipped'].includes(state) ? ', ' + state : ''));
      if (state === 'current') step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
  };
  showSteps({});
  let previousStage, stageSince, lastJob, failures = 0;
  while (!signal?.aborted) {
    let job;
    try {
      const response = await fetch('/api/generations/' + id, {cache:'no-store', signal:generationRequestSignal(signal)});
      if (!response.ok) {
        byId('job-progress').hidden = true;
        if ([401,403,404].includes(response.status)) {
          onAccessLost?.();
          byId('job-steps').hidden = true;
          showAccessProblem(id, response.status, signal);
          return;
        }
        throw new Error('Could not check progress.');
      }
      job = await response.json();
      if (job.id !== id || !['queued','processing','ready','failed'].includes(job.status)) throw new Error('Unknown status.');
    } catch {
      if (signal?.aborted) return;
      if (lastJob) {
        renderJobProgress(lastJob);
        byId('job-phase').textContent = 'Last reported progress';
        byId('job-hint').textContent = '';
      } else byId('job-progress').hidden = true;
      showSteps({...lastJob, status:'unknown'});
      message.textContent = 'Could not reach the status service. Checking again automatically.';
      check.hidden = false;
      await pollDelay(Math.min(30_000, 3000 * 2 ** failures++), signal, check);
      if (signal?.aborted) return;
      check.hidden = true;
      continue;
    }
    if (signal?.aborted) return;
    failures = 0;
    lastJob = job;
    message.textContent = '';
    rememberJob(job);
    showSteps(job);
    if (job.title) byId('title').textContent = job.title;
    if (job.status === 'ready') {
      renderJobProgress({stage:'Opening your tabs',status:'ready'});
      document.dispatchEvent(new Event('library-job-ready'));
      return job;
    }
    if (job.status === 'failed') {
      void requestDraft?.(job);
      byId('job-progress').hidden = true;
      message.textContent = typeof job.error === 'string' && job.error.trim() ? job.error.replaceAll('_', ' ') : 'Transcription failed.';
      edit.hidden = false;
      if (job.retryable && !canRetryJob(job)) {
        edit.hidden = true;
        edit.onclick = null;
        return;
      }
      if (canRetryJob(job)) edit.textContent = 'Return to link to resume';
      edit.onclick = () => {
        const url = 'https://youtu.be/' + job.videoId + (job.startSeconds ? '?t=' + job.startSeconds : '');
        const draft = {url, mode:job.mode, allowance:job.secondaryBudgetUsd ?? '',reviewMode:job.secondaryReviewMode || 'full'};
        if (canRetryJob(job)) {
          const input = youtubeInput(url, job.mode);
          if (job.primaryReviewEnabled !== undefined) input.primaryReviewEnabled = job.primaryReviewEnabled;
          if (job.secondaryBudgetUsd !== undefined && job.secondaryBudgetUsd !== null) {
            Object.assign(input,{secondaryReviewMode:draft.reviewMode,secondaryBudgetUsd:job.secondaryBudgetUsd});
          }
          draft.requestId = job.id;
          draft.signature = JSON.stringify(input);
          draft.resume = true;
        }
        sessionStorage.setItem(draftKey, JSON.stringify(draft));
        navigate('/?add=1');
      };
      return;
    }
    message.textContent = '';
    if (job.stage !== previousStage || stageSince === undefined) {
      previousStage = job.stage;
      stageSince = Date.now();
    }
    renderJobProgress(job, Date.now() - stageSince);
    if (job.status === 'processing') void requestDraft?.(job);
    await pollDelay(3000, signal);
  }
}

export function generatedSong(job) {
  const data = '/api/generations/' + job.id;
  return {id:job.id, title:job.title || 'Your transcription', data, downloads:data,
    video:data + '/performance.mp4', poster:data + '/poster.jpg', job};
}

export function mountReviewRetry(job, reloadReviews, {signal} = {}) {
  const box = byId('retry-reviews');
  if (!canRetryJob(job) || job.primaryReviewEnabled === false) {
    box.hidden = true;
    return;
  }
  const button = byId('retry-reviews-button');
  const status = byId('retry-reviews-status');
  const billing = 'Remaining checks use your OpenRouter credits.';
  status.textContent = billing;
  button.textContent = 'Retry video checks';
  button.disabled = false;
  let checking = false;
  box.hidden = false;
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    button.disabled = true;
    try {
      if (!checking) {
        const connected = await refreshConnection();
        if (signal?.aborted) return;
        if (connected === null) throw new Error('Could not read your OpenRouter allowance.');
        byId('signin-estimate').hidden = true;
        const grant = await chooseGrant({...job,resumeReviews:true},
          connected ? remainingCredit() ?? Infinity : null,signal,'/?job=' + job.id);
        if (grant !== 'existing') return;
        status.textContent = 'Requesting remaining video checks…';
        // If the response is lost, the next action only reads the original job.
        checking = true;
        const response = await fetch('/api/generations', {
          method:'POST', signal, headers:{'Content-Type':'application/json'},
          body:JSON.stringify({requestId:job.id, videoId:job.videoId, mode:job.mode, startSeconds:job.startSeconds, resumeReviews:true}),
        });
        if (!response.ok) {
          checking = response.status >= 500;
          if (response.status === 401) throw new Error('Your OpenRouter session expired.');
          const problem = await response.json().catch(() => ({}));
          throw new Error(generationError(response.status, problem.error));
        }
      }
      while (!signal?.aborted) {
        const response = await fetch('/api/generations/' + job.id, {cache:'no-store', signal});
        if (!response.ok) throw new Error('Could not check progress. Check again.');
        const current = await response.json();
        if (current.id !== job.id) throw new Error('Could not confirm the job status.');
        if (current.status === 'ready') {
          await reloadReviews();
          if (signal?.aborted) return;
          checking = false;
          box.hidden = !canRetryJob(current) || current.primaryReviewEnabled === false;
          status.textContent = billing;
          break;
        }
        if (current.status === 'failed') {
          checking = false;
          throw new Error(current.error || 'The video checks could not finish.');
        }
        if (current.status !== 'queued' && current.status !== 'processing') throw new Error('Could not confirm the job status.');
        const review = reviewProgress(current.stage);
        status.textContent = review ? review.phase + (review.metered ? ' · ' + review.count : '')
          : current.stage || 'Checking the remaining fingerings…';
        await pollDelay(3000, signal);
      }
    } catch (error) {
      if (signal?.aborted) return;
      status.textContent = error instanceof TypeError ? 'Could not reach the server. Check again.' : error.message;
    } finally {
      if (!signal?.aborted) {
        button.textContent = checking ? 'Check review status' : 'Retry video checks';
        button.disabled = false;
      }
    }
  }, {signal});
}

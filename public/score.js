const strings = ['e', 'B', 'G', 'D', 'A', 'E'];
const columnWidth = 24;
const barPadding = 7;

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// Keep a passage intact if it fits. For longer passages, let the section
// layout choose breaks between attacks, never inside a chord. This lets the
// next passage share the row instead of stretching a short tail across it.
export function systemsFor(bars, width) {
  const units = [];
  for (const bar of bars) {
    const wide = bar.events.some(event => event.notes.some(note => note.fret >= 10 || note.harmonic_touch_fret));
    const step = wide ? columnWidth : 21;
    const size = Math.max(1, bar.events.length) * step;
    if (barPadding + size <= width || bar.events.length < 2) {
      units.push({ bar, offset: 0, size });
    } else {
      for (let offset = 0; offset < bar.events.length; offset++) {
        units.push({ bar, offset, size: step });
      }
    }
  }

  const options = Array(units.length + 1);
  options[units.length] = { cost: 0 };
  for (let start = units.length - 1; start >= 0; start--) {
    let used = 0;
    for (let end = start + 1; end <= units.length; end++) {
      const { bar, offset, size } = units[end - 1];
      used += size;
      if (end === start + 1 || !offset) used += barPadding;
      if (used > width && end > start + 1) break;
      const slack = 1 - used / width;
      // Favor bar lines and avoid stranding just one or two attacks at a break.
      const split = units[end]?.offset;
      const penalty = split ? (Math.min(split, bar.events.length - split) < 3 ? 1.25 : 0.05) : 0;
      const cost = 1 + slack ** 2 + penalty + options[end].cost;
      if (!options[start] || cost < options[start].cost) options[start] = { cost, end };
    }
  }

  const systems = [];
  for (let start = 0; start < units.length; start = options[start].end) {
    const parts = [];
    const end = options[start].end;
    for (let i = start; i < end; i++) {
      const { bar, offset } = units[i];
      if (i !== start && offset) continue;
      const limit = units[end]?.bar === bar ? units[end].offset : bar.events.length;
      parts.push({ number: bar.number, continued: offset > 0, events: bar.events.slice(offset, limit) });
    }
    systems.push(parts);
  }
  return systems;
}

// The scroll position follows the latest attack, even in the gap between
// its release and the next attack. Only the visible highlight expires.
export function createScoreCursor(buttons) {
  let position = null;
  let highlighted = null;

  function setActive(id, sounding = true) {
    const next = buttons.get(id) ?? null;
    const moved = next !== position;
    position = next;
    const highlight = sounding ? next : null;
    if (highlight !== highlighted) {
      highlighted?.classList.remove('active');
      highlighted?.removeAttribute('aria-current');
      highlight?.classList.add('active');
      highlight?.setAttribute('aria-current', 'true');
      highlighted = highlight;
    }
    return moved;
  }

  return { setActive, get position() { return position; } };
}

export function mountScore(sheet, score, seek, signal, christmasHighlights = false) {
  const buttons = new Map();
  const times = new Map();
  const headings = new Map();
  for (const section of score.sections) {
    const nearest = score.measures.reduce((best, bar) =>
      Math.abs(bar.start - section.start) < Math.abs(best.start - section.start) ? bar : best);
    headings.set(nearest.number, section.name);
  }
  const bars = score.measures.map(measure => ({
    number: measure.number,
    events: score.events.filter(event => event.measure === measure.number)
  }));
  const page = element('div', 'score-page');
  page.style.setProperty('--string-count', (score.stringLabels ?? strings).length);
  sheet.replaceChildren(page);
  const cursor = createScoreCursor(buttons);
  let current = null;
  let barNodes = new Map();
  let renderedWidth = 0;

  for (const event of score.events) {
    const button = element('button', 'attack');
    button.type = 'button';
    button.dataset.event = event.id;
    const notes = event.notes.map(note => {
      const touch = note.harmonic_touch_fret;
      const fret = element('span', 'fret', String(note.fret) + (touch ? '°' : note.slide_to_fret ? '/' : ''));
      fret.style.gridArea = note.string + ' / 1';
      button.append(fret);
      return 'string ' + note.string + ', fret ' + note.fret + (touch ? ', touch fret ' + touch : note.slide_to_fret ? ', slide to fret ' + note.slide_to_fret : '');
    });
    button.title = 'Passage ' + event.measure + ', ' + event.time.toFixed(2) + ' seconds, ' + notes.join(' and ');
    button.setAttribute('aria-label', button.title);
    times.set(button, event.time);
    buttons.set(event.id, button);
  }

  let gesture = null;
  let suppressClick = false;
  let lastScrubbed = null;
  let touching = false;
  let resumeFollowAt = 0;

  function deferFollow() {
    resumeFollowAt = performance.now() + 1500;
  }

  sheet.addEventListener('touchstart', () => { touching = true; }, {passive: true, signal});
  function finishTouch(event) {
    touching = event.touches.length > 0;
  }
  sheet.addEventListener('touchend', finishTouch, {passive: true, signal});
  sheet.addEventListener('touchcancel', finishTouch, {passive: true, signal});
  sheet.addEventListener('touchmove', deferFollow, {passive: true, signal});
  sheet.addEventListener('wheel', deferFollow, {passive: true, signal});
  sheet.addEventListener('scroll', () => {
    // Keep the grace period running through native momentum scrolling.
    if (performance.now() < resumeFollowAt) deferFollow();
  }, {passive: true, signal});

  function attackAt(event) {
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.attack');
    return times.has(target) ? target : null;
  }

  function scrub(event) {
    // Keep the pitch selection on the staff where this drag began, even if
    // the finger drifts into another row or past either end of the staff.
    const column = gesture.columns.find(item => event.clientX < item.right) ?? gesture.columns.at(-1);
    const target = column.button;
    if (target === gesture.last) return;
    gesture.last = target;
    lastScrubbed = target;
    seek(times.get(target), target.dataset.event);
  }

  page.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    suppressClick = false;
    lastScrubbed = null;
    const target = attackAt(event);
    if (!target) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, target, dragging: false };
    page.setPointerCapture(event.pointerId);
  });

  document.addEventListener('pointermove', event => {
    if (event.pointerId !== gesture?.id) return;
    if (!gesture.dragging) {
      const dx = Math.abs(event.clientX - gesture.x);
      const dy = Math.abs(event.clientY - gesture.y);
      if (Math.max(dx, dy) < 6) return;
      if (event.pointerType === 'touch' && dy >= dx) {
        endGesture(event);
        return;
      }
      const row = gesture.target.closest('.score-staff');
      gesture.columns = [...row.querySelectorAll('.attack')].map(button => ({
        button, right: button.getBoundingClientRect().right
      }));
      gesture.dragging = true;
      sheet.classList.add('scrubbing');
    }
    scrub(event);
  }, {signal});

  function endGesture(event) {
    if (event.pointerId !== gesture?.id) return;
    if (event.type === 'pointerup' && gesture.dragging) scrub(event);
    suppressClick = gesture.dragging || event.type !== 'pointerup' || attackAt(event) !== gesture.target;
    const { target, id } = gesture;
    const tapped = !suppressClick;
    gesture = null;
    sheet.classList.remove('scrubbing');
    if (page.hasPointerCapture(id)) page.releasePointerCapture(id);
    if (tapped) {
      suppressClick = true;
      seek(times.get(target), target.dataset.event);
    }
  }

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    document.addEventListener(type, endGesture, {signal});
  }
  page.addEventListener('click', event => {
    const target = event.target.closest('.attack');
    if (event.detail && suppressClick) return;
    if (times.has(target)) {
      lastScrubbed = null;
      seek(times.get(target), target.dataset.event);
    }
  });

  page.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target.closest('.attack');
    if (!target) return;
    const index = score.events.findIndex(attack => String(attack.id) === target.dataset.event);
    const next = score.events[index + (event.key === 'ArrowLeft' ? -1 : 1)];
    if (next) {
      event.preventDefault();
      buttons.get(next.id).focus();
    }
  });

  function renderSystem(parts, heading) {
    const system = element('div', 'score-system');
    if (heading) system.append(element('h3', 'sr-only', heading));
    const staff = element('div', 'score-staff');
    const labels = element('div', 'score-strings');
    labels.setAttribute('aria-hidden', 'true');
    (score.stringLabels ?? strings).forEach(name => labels.append(element('span', '', name)));
    staff.append(labels);
    const harmonics = [];
    for (const part of parts) {
      const bar = element('div', 'score-bar');
      bar.style.flexGrow = Math.max(1, part.events.length);
      bar.dataset.measure = part.number;
      if (!part.continued) {
        const label = element('span', 'score-bar-number', String(part.number));
        label.setAttribute('aria-hidden', 'true');
        bar.append(label);
      }
      for (const event of part.events) {
        bar.append(buttons.get(event.id));
        event.notes.filter(note => note.harmonic_touch_fret).forEach(note => {
          harmonics.push(note.fret + '° touch ' + note.harmonic_touch_fret);
        });
      }
      if (!barNodes.has(part.number)) barNodes.set(part.number, []);
      barNodes.get(part.number).push(bar);
      if (current === part.number) bar.classList.add('current-measure');
      staff.append(bar);
    }
    system.append(staff);
    if (harmonics.length) system.append(element('p', 'score-harmonics', 'Harmonics · ' + harmonics.join(' / ')));
    return system;
  }

  function layout() {
    const width = Math.floor(page.clientWidth - parseFloat(getComputedStyle(page).getPropertyValue('--string-gutter')));
    if (width <= 0 || width === renderedWidth) return;
    renderedWidth = width;
    const focused = page.contains(document.activeElement) ? document.activeElement : null;
    const top = sheet.getBoundingClientRect().top + sheet.clientTop;
    const focusedBounds = focused?.getBoundingClientRect();
    const focusWasVisible = focusedBounds && focusedBounds.top >= top && focusedBounds.bottom <= top + sheet.clientHeight;
    const anchor = Array.from(page.children).find(row => row.getBoundingClientRect().bottom > top);
    const anchorEvent = anchor?.querySelector('.attack');
    const offset = anchor ? anchor.getBoundingClientRect().top - top : 0;
    const sections = [];
    for (const bar of bars) {
      if (!sections.length || headings.has(bar.number)) sections.push({ heading: headings.get(bar.number), bars: [] });
      sections.at(-1).bars.push(bar);
    }
    barNodes = new Map();
    const fragment = document.createDocumentFragment();
    for (const section of sections) {
      systemsFor(section.bars, width).forEach((parts, index) => {
        fragment.append(renderSystem(parts, index === 0 && section.heading));
      });
    }
    page.replaceChildren(fragment);
    focused?.focus({ preventScroll: true });
    if (anchorEvent) {
      sheet.scrollTop += anchorEvent.closest('.score-system').getBoundingClientRect().top - top - offset;
    }
    if (focusWasVisible) {
      const bounds = focused.getBoundingClientRect();
      if (bounds.top < top) sheet.scrollTop += bounds.top - top;
      else if (bounds.bottom > top + sheet.clientHeight) sheet.scrollTop += bounds.bottom - top - sheet.clientHeight;
    }
  }

  function setMeasure(number) {
    if (current === number) return;
    barNodes.get(current)?.forEach(bar => bar.classList.remove('current-measure'));
    current = number;
    if (christmasHighlights) page.dataset.accent = number % 2 === 1 ? 'cranberry' : 'evergreen';
    barNodes.get(number)?.forEach(bar => bar.classList.add('current-measure'));
  }

  function follow(number, explicit) {
    const parts = barNodes.get(number);
    if (!parts || gesture) return;
    if (explicit) resumeFollowAt = 0;
    else if (touching || performance.now() < resumeFollowAt) return;
    // A delayed media seeking event can arrive just after pointer release.
    if (lastScrubbed && lastScrubbed === cursor.position) return;
    lastScrubbed = null;
    const bar = parts.find(part => part.contains(cursor.position)) ?? parts[0];
    const row = bar.closest('.score-system');
    const distance = row.getBoundingClientRect().top - sheet.getBoundingClientRect().top - sheet.clientTop;
    if (distance < -1 || distance + row.offsetHeight > sheet.clientHeight + 1) sheet.scrollTop += distance;
  }

  layout();
  // Reflowing the score changes its own height. Wait for the next frame so
  // resizing the player cannot trigger another resize in the same delivery.
  let pendingLayout;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(pendingLayout);
    pendingLayout = requestAnimationFrame(layout);
  });
  observer.observe(page);
  signal.addEventListener('abort', () => {
    observer.disconnect();
    cancelAnimationFrame(pendingLayout);
    sheet.classList.remove('scrubbing');
  }, {once:true});
  return { setActive: cursor.setActive, follow, setMeasure };
}

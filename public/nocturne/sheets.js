// Both sheets and confirmation dialogs focus their static header on open.
// Native dialogs handle Tab, Escape and focus return.
function prepareDialog(dialog) {
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
  dialog.querySelector('.sheet-close').onclick = () => dialog.close();
  dialog.onkeydown = event => event.stopPropagation();
  return () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}

export function mountSheet(trigger, dialog) {
  const open = prepareDialog(dialog);
  trigger.onclick = () => {
    open();
    trigger.setAttribute('aria-expanded', 'true');
  };
  dialog.onclose = () => trigger.setAttribute('aria-expanded', 'false');
}

// Only register destinations supplied by the built-in catalog or About links.
// An identical hostname or a later change to the same element isn't enough.
const curatedLinks = new WeakMap();
export function setCuratedLink(link, href) {
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  curatedLinks.set(link, link.href);
}

export function mountExternalLinks(view, confirmation) {
  for (const link of view.querySelectorAll('#about a[href]')) setCuratedLink(link, link.href);
  const open = prepareDialog(confirmation);
  const url = confirmation.querySelector('#confirm-url');
  const go = confirmation.querySelector('#confirm-open');
  const dismiss = () => confirmation.close();
  confirmation.querySelector('#confirm-cancel').onclick = dismiss;
  go.onclick = dismiss;

  function confirm(event) {
    const link = event.target.closest?.('.sheet a[href]:not([download])');
    if (!link || event.defaultPrevented || confirmation.contains(link) || link.origin === location.origin) return;
    const web = link.protocol === 'https:' || link.protocol === 'http:';
    if (web && curatedLinks.get(link) === link.href) return;
    event.preventDefault();
    if (!web || confirmation.open) return;
    go.href = link.href;
    url.textContent = go.href;
    const sheet = link.closest('dialog');
    sheet.addEventListener('close', dismiss, {once:true});
    confirmation.onclose = () => sheet.removeEventListener('close', dismiss);
    open();
  }
  view.addEventListener('click', confirm);
  view.addEventListener('auxclick', event => {
    if (event.button === 1) confirm(event);
  });
}

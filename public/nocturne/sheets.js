// Keep native focus return, Escape and Tab. Both dialogs initially focus their
// static header so opening a sheet never selects an action on the user's behalf.
export function mountSheet(trigger, dialog, beforeOpen) {
  trigger.onclick = () => {
    beforeOpen?.();
    dialog.showModal();
    dialog.scrollTop = 0;
    trigger.setAttribute('aria-expanded', 'true');
  };
  dialog.onclose = () => trigger.setAttribute('aria-expanded', 'false');
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
  dialog.querySelector('.sheet-close').onclick = () => dialog.close();
  dialog.onkeydown = event => event.stopPropagation();
}

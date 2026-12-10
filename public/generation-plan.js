// Keep saved request terms intact across sign-in and lost submission responses.
export function reviewSelection(input = {}) {
  return {
    primary:input.primaryReviewEnabled !== false,
    secondary:input.primaryReviewEnabled !== false && (input.secondaryBudgetUsd ?? 0) > 0,
    mode:input.secondaryReviewMode === 'sampled' ? 'sampled' : 'full',
    cap:input.secondaryBudgetUsd > 0 ? String(input.secondaryBudgetUsd) : '',
  };
}

export function plannedInput(source, selection, draft, recommend) {
  let previous;
  try { previous = JSON.parse(draft.signature); } catch { /* No previous submission. */ }
  if (previous && previous.videoId === source.videoId && previous.mode === source.mode &&
      previous.startSeconds === source.startSeconds) {
    const saved = draft.signatureSelection || reviewSelection(previous);
    if (saved.primary === selection.primary && (!saved.primary ||
        (saved.secondary === selection.secondary && (!saved.secondary ||
         (saved.mode === selection.mode && saved.cap === selection.cap))))) return previous;
  }
  const input = {...source, primaryReviewEnabled:selection.primary, secondaryReviewMode:selection.mode};
  const cap = selection.cap === '' ? recommend(input) : Number(selection.cap);
  return {...input, secondaryBudgetUsd:selection.primary && selection.secondary ? cap : 0};
}

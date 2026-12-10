// Keep saved request terms intact across sign-in and lost submission responses.
export function reviewSelection(input = {}) {
  return {
    primary:input.primaryReviewEnabled !== false,
    secondary:input.primaryReviewEnabled !== false && (input.secondaryBudgetUsd ?? 0) > 0,
  };
}

export function plannedInput(source, selection, draft, recommend) {
  let previous;
  try { previous = JSON.parse(draft.signature); } catch { /* No previous submission. */ }
  if (previous && previous.videoId === source.videoId && previous.mode === source.mode &&
      previous.startSeconds === source.startSeconds) {
    const saved = draft.signatureSelection || reviewSelection(previous);
    if (saved.primary === selection.primary && (!saved.primary || saved.secondary === selection.secondary)) {
      return previous;
    }
  }
  const input = {...source, primaryReviewEnabled:selection.primary, secondaryReviewMode:'full'};
  return {...input, secondaryBudgetUsd:selection.primary && selection.secondary ? recommend(input) : 0};
}

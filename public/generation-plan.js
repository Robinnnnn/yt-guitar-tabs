export function reviewSelection(input = {}) {
  return {primary:input.primaryReviewEnabled !== false};
}

export function plannedInput({videoId, startSeconds, mode}, selection) {
  // Explicitly disable second reviews even when a saved draft came from an older form.
  return {videoId, startSeconds, mode, primaryReviewEnabled:selection.primary, ...(selection.primary ? {reviewEngine:'astra'} : {}), secondaryReviewMode:'full', secondaryBudgetUsd:0};
}

export function samePlannedRequest(signature, input) {
  try {
    const saved = JSON.parse(signature);
    return saved.videoId === input.videoId && saved.mode === input.mode && saved.startSeconds === input.startSeconds &&
      reviewSelection(saved).primary === input.primaryReviewEnabled &&
      (!input.primaryReviewEnabled || (saved.reviewEngine || 'gemini') === (input.reviewEngine || 'gemini'));
  } catch { return false; }
}

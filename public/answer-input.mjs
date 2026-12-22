// Keep keyboard focus on the learner's editable answer, not on the
// containing <main>. Focus synchronously after a user-initiated transition
// so mobile browsers can open the keyboard, without forcing a second tap.
export function focusCurrentView(main) {
  const field = main.querySelector('#answer');
  if (field && !field.disabled && !field.readOnly) {
    field.focus();
  } else {
    main.focus({preventScroll: true});
  }
}

// Preserve native input/composition/paste. Explicit focus on tap is a
// fallback when a browser leaves focus on the containing page instead.
export function bindAnswerInput(field, onDraft) {
  if (!field || field.disabled || field.readOnly) return;
  field.addEventListener('click', () => {
    if (field.ownerDocument.activeElement !== field) field.focus();
  });
  field.addEventListener('input', () => onDraft(field.value));
}

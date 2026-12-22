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
// Enter checks the answer; Shift+Enter still adds a line. Enter that confirms a
// suggestion from a phone or language keyboard is left alone.
export function bindAnswerInput(field, onDraft, onSubmit) {
  if (!field || field.disabled || field.readOnly) return;
  field.addEventListener('click', () => {
    if (field.ownerDocument.activeElement !== field) field.focus();
  });
  field.addEventListener('input', () => onDraft(field.value));
  if (onSubmit) field.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (!event.repeat) onSubmit();
  });
}

// Explicit accessible control avoids browser-specific details/summary interaction
// issues and never rebuilds the answer field (which would lose its draft/focus).
export function bindHint(button, panel, onReveal) {
  if (!button || !panel) return;
  button.addEventListener('click', () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    button.setAttribute('aria-expanded', String(opening));
    button.textContent = opening ? 'Hide hint' : 'Need a hint?';
    if (opening) onReveal();
  });
}

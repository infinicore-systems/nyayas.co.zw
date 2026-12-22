// The short welcome shown before the start page. Its Shona comes from the reviewed
// "Makadii?" phrase in the curriculum, so a correction there also reaches this screen.
import { byId } from './curriculum.mjs';

export const greetingPhrase = byId['greeting-r'];

// The address remembers that the welcome was passed, so a reload does not repeat it
// and nothing has to be stored on the device.
export const START_HASH = '#start';

export function shouldGreet({ hash, hasSavedCopy }) {
  return !hasSavedCopy && hash !== START_HASH;
}

// The emblem turns once on arrival, not again when the meaning is shown.
const emblem = (turning) =>
  `<img class="greeting-emblem${turning ? ' turning' : ''}" src="/assets/nyayas/nyayas-favicon-transparent.svg" alt="" width="512" height="512">`;

export function greetingView(escape, revealed) {
  const { prompt, answer, explain } = greetingPhrase;
  return `<section class="greeting" aria-labelledby="greeting-title">${emblem(!revealed)}
  <p class="eyebrow">Welcome to Nyayas</p>
  <h1 id="greeting-title" lang="sn">${escape(prompt)}</h1>
  ${
    revealed
      ? `<div class="greeting-reveal" id="greeting-reveal" tabindex="-1"><p class="greeting-meaning">“${escape(answer)}”</p><p>${escape(explain)} Now let’s see what else you know.</p></div>
  <button type="button" class="primary" data-action="begin">Let’s begin →</button>`
      : `<p>Someone is greeting you in Shona. Do you know what they said?</p>
  <button type="button" class="primary" data-action="reveal-greeting">Show me the meaning</button>
  <button type="button" class="text-button greeting-skip" data-action="begin">Skip the welcome</button>`
  }</section>`;
}

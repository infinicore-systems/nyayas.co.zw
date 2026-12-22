import { rounds } from './rounds.mjs';
import { allGroups, buildMessage, emptyMarks, groupMarks, nextGroup, readMarks, tally } from './review-core.mjs';

const KEY = 'nyayas-review';
const round = allGroups(rounds);
const main = document.querySelector('#main');
let marks = emptyMarks();
let saveFailed = false;
try {
  marks = readMarks(round, localStorage.getItem(KEY));
} catch {
  saveFailed = true;
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(marks));
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
}

// Text always goes in as text, never as markup.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (value === true) node.setAttribute(name, '');
    else if (value !== false && value != null) node.setAttribute(name, value);
  }
  node.append(...children.filter((child) => child != null && child !== false));
  return node;
}

const things = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const kind = (group, count) =>
  group.items[0].shona ? things(count, 'phrase', 'phrases') : things(count, 'note', 'notes');

let toastTimer;
function toast(text) {
  const box = document.querySelector('#toast');
  box.textContent = text;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 3500);
}

function detailsField(name, label) {
  const input = el('input', { id: name, autocomplete: 'off', maxlength: 80, oninput: () => {
    marks[name] = input.value;
    save();
  } });
  input.value = marks[name];
  return el('div', { class: 'field' },
    el('label', { for: name }, label, ' ', el('span', { class: 'optional' }, '(optional)')), input);
}

function groupLink(group) {
  const { done, flags } = groupMarks(marks, group);
  const flagged = Object.keys(flags).length;
  const status = [done ? '✓ Checked' : kind(group, group.items.length), flagged && `${flagged} marked`];
  return el('li', {}, el('a', { class: `group-link${done ? ' done' : ''}`, href: `#${group.id}` },
    group.title, el('small', {}, status.filter(Boolean).join(', '))));
}

function homeView() {
  const total = tally(round, marks);
  const next = nextGroup(round, marks);
  const started = total.unchecked < total.items || total.change + total.unsure > 0;
  return [
    el('h1', { tabindex: -1 }, 'Help us check our Shona'),
    el('p', {}, 'Would a Shona speaker really say this, and is the English right? You only need to point out what is wrong.'),
    el('ol', { class: 'steps' },
      el('li', {}, 'Read a group of phrases.'),
      el('li', {}, 'Tap “Something is wrong” on any that need fixing.'),
      el('li', {}, 'Tap one button to say the rest are right.')),
    el('div', { class: 'review-actions' },
      next && el('a', { class: 'primary wide', href: `#${next.id}` }, started ? `Continue: ${next.title}` : 'Start'),
      started && el('a', { class: `${next ? 'secondary' : 'primary'} wide`, href: '#send' }, 'Send my answers')),
    ...rounds.flatMap((part) => [
      el('h2', { class: 'round-title', id: part.id }, part.title),
      el('ul', { class: 'group-list', 'aria-labelledby': part.id }, ...part.groups.map(groupLink)),
    ]),
    el('p', { class: 'small muted' }, saveFailed
      ? 'This browser is not letting the page save, so please send your answers before you close it.'
      : 'Your answers are kept on this device, so you can stop and come back. Nothing reaches us until you send it.'),
    started && el('button', { class: 'text-button small', type: 'button', onclick: () => {
      if (!confirm('Clear all your answers on this device?')) return;
      marks = emptyMarks();
      save();
      show();
    } }, 'Clear my answers'),
  ];
}

function itemCard(group, index, onChange) {
  const item = group.items[index];
  const { flags } = groupMarks(marks, group);
  const card = el('li', { class: 'item' });
  const draw = (focus) => {
    const flagged = index in flags;
    card.classList.toggle('flagged', flagged);
    const content = item.shona
      ? [
          el('p', { class: 'shona', lang: 'sn' }, item.shona),
          el('p', { class: 'english' }, item.english),
          item.also && el('p', { class: 'detail' }, el('b', {}, 'We also accept: '), el('span', { lang: 'sn' }, item.also.join(', '))),
          el('p', { class: 'detail' }, el('b', {}, 'Learners are told: '), item.note),
        ]
      : [el('p', { class: 'detail' }, item.topic), el('p', { class: 'note-text' }, item.note)];
    let control;
    if (flagged) {
      const id = `fix-${index}`;
      const box = el('textarea', { id, 'aria-describedby': `${id}-help`, maxlength: 600, oninput: () => {
        flags[index] = box.value;
        save();
      } });
      box.value = flags[index];
      control = el('div', { class: 'flag-box' },
        el('label', { for: id }, 'What should it say?'),
        el('span', { class: 'small muted', id: `${id}-help` }, 'Leave this empty if you are not sure.'),
        box,
        el('button', { class: 'flag-button', type: 'button', onclick: () => {
          delete flags[index];
          save();
          draw(true);
          onChange();
        } }, 'It is right after all'));
    } else {
      control = el('button', { class: 'flag-button', type: 'button', 'aria-label': `Something is wrong with: ${item.shona ?? item.note}`, onclick: () => {
        flags[index] = '';
        save();
        draw(true);
        onChange();
      } }, 'Something is wrong');
    }
    card.replaceChildren(...content.filter(Boolean), control);
    if (focus) card.querySelector('textarea, button').focus();
  };
  draw(false);
  return card;
}

function groupView(group) {
  const mine = groupMarks(marks, group);
  const count = group.items.length;
  const approve = el('button', { class: 'primary wide', type: 'button', onclick: () => {
    mine.done = true;
    save();
    toast(`${group.title}: saved`);
    const next = nextGroup(round, marks, group.id);
    location.hash = next ? next.id : 'send';
  } });
  const label = () => {
    const rest = count - Object.keys(mine.flags).length;
    approve.textContent = rest === count ? `All ${count} are right`
      : rest === 0 ? 'Save and go on'
      : rest === 1 ? 'The other one is right'
      : `The other ${rest} are right`;
  };
  label();
  return [
    el('a', { class: 'back-link', href: '#' }, '← All groups'),
    el('p', { class: 'eyebrow' }, `Group ${round.groups.indexOf(group) + 1} of ${round.groups.length} · ${rounds.find(({ groups }) => groups.includes(group)).title}`),
    el('h1', { tabindex: -1 }, group.title),
    el('p', {}, `Read all ${kind(group, count)}, including the smaller text. Mark only what is wrong, then use the button at the end.`),
    el('ul', { class: 'items' }, ...group.items.map((_, index) => itemCard(group, index, label))),
    approve,
  ];
}

function sendView() {
  const total = tally(round, marks);
  const preview = el('div', { class: 'message-preview', id: 'message' });
  const whatsapp = el('a', { class: 'primary wide', target: '_blank', rel: 'noopener noreferrer' }, 'Send on WhatsApp');
  const refresh = () => {
    preview.textContent = buildMessage(rounds, marks);
    whatsapp.href = `https://wa.me/?text=${encodeURIComponent(preview.textContent)}`;
  };
  refresh();
  const next = nextGroup(round, marks);
  const fields = el('div', { oninput: refresh },
    detailsField('name', 'Your name'), detailsField('area', 'Dialect or home area'));
  return [
    el('a', { class: 'back-link', href: '#' }, '← All groups'),
    el('h1', { tabindex: -1 }, next ? 'Send what you have so far' : 'All done. Thank you!'),
    el('p', {}, next
      ? `${things(total.unchecked, 'item is', 'items are')} still to check. You can send now and finish later.`
      : 'One last step: send your answers to the person who gave you this link.'),
    fields,
    el('div', { class: 'review-actions' },
      whatsapp,
      navigator.share && el('button', { class: 'secondary wide', type: 'button', onclick: async () => {
        try {
          await navigator.share({ text: preview.textContent });
        } catch (error) {
          if (error.name !== 'AbortError') toast('Sharing did not work. Try copying instead.');
        }
      } }, 'Send another way'),
      el('button', { class: 'secondary wide', type: 'button', onclick: async () => {
        try {
          await navigator.clipboard.writeText(preview.textContent);
          toast('Copied. Paste it into any message.');
        } catch {
          getSelection().selectAllChildren(preview);
          toast('Select the message below and copy it.');
        }
      } }, 'Copy the message')),
    el('h2', { class: 'eyebrow message-title' }, 'Your message'),
    preview,
  ];
}

function show(moveFocus = true) {
  const target = location.hash.slice(1);
  if (target === 'main') return;
  const group = round.groups.find(({ id }) => id === target);
  const view = target === 'send' ? sendView() : group ? groupView(group) : homeView();
  main.replaceChildren(...view.filter(Boolean));
  if (!moveFocus) return;
  scrollTo(0, 0);
  main.querySelector('h1').focus({ preventScroll: true });
}

addEventListener('hashchange', () => show());
show(false);

import {
  skills,
  people,
  verbs,
  byId,
  diagnosticIds,
  questions,
  sentence,
  CURRICULUM,
} from './curriculum.mjs';
import {
  newSession,
  statistics,
  recommend,
  submit,
  advance,
  beginPractice,
  exportProgress,
  importProgress,
  feedbackNote,
  markVariant,
  canMarkVariant,
  encouragement,
  MAX_BYTES,
  placement,
  PLACEMENTS,
  startExercise,
  revealHint,
  reviewReason,
} from './engine.mjs';
import { lessons, exerciseHint } from './lessons.mjs';
import { focusCurrentView, bindAnswerInput, bindHint } from './answer-input.mjs';
import { createDeviceStore } from './device-store.mjs';
import { greetingView, shouldGreet, START_HASH } from './greeting.mjs';
const device = createDeviceStore(() => localStorage);
const main = document.querySelector('#main'),
  nav = document.querySelector('#nav'),
  dialog = document.querySelector('#dialog'),
  toast = document.querySelector('#toast');
let state = null,
  contacts = { email: '', phone: '' },
  view = shouldGreet({ hash: location.hash, hasSavedCopy: device.read() !== null }) ? 'greeting' : 'welcome',
  greetingRevealed = false,
  selection = '',
  notice = '',
  timer,
  openingEmail = false,
  deviceFailed = false,
  historyLimit = 20,
  builderValues = { person: 'i', verb: 'shanda', tense: 'general' };
const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const E = esc;
const cls = (x) => (['subject', 'tense', 'object', 'verb', 'ending', 'neg'].includes(x) ? x : 'verb');
const labelDirection = (q) =>
  q.direction === 'sn-en'
    ? 'Shona → English'
    : q.direction === 'who'
      ? 'Identify the person'
      : 'English → Shona';
const btn = (label, action, kind = 'primary', extra = '') =>
  `<button type="button" class="${kind}" data-action="${action}" ${extra}>${E(label)}</button>`;
function showToast(text) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove('show'), 4500);
}
function breakdown(parts, sh, en) {
  return `<div class="parts"><div class="parts-grid">${parts.map(([part, meaning, role]) => `<div class="part"><b class="${cls(role)}" lang="sn">${E(part)}</b><small>${E(meaning)}</small></div>`).join('')}</div><hr><div class="assembled" lang="sn">${E(sh)}</div><p class="translation">${E(en)}</p></div>`;
}
function header(title, subtitle, tag = '') {
  return `<div class="lesson-head"><div><h1>${E(title)}</h1><p class="muted">${E(subtitle)}</p></div>${tag ? `<span class="pill">${E(tag)}</span>` : ''}</div>`;
}
const pageTitles = {
  learn: 'Learn',
  builder: 'Sentence builder',
  progress: 'Your progress',
  save: 'Save & exit',
};
function render() {
  remember();
  nav.innerHTML = state
    ? ['learn', 'builder', 'progress', 'save']
        .map(
          (v, i) =>
            `<button type="button" data-view="${v}" class="nav-link ${view === v ? 'active' : ''} ${v === 'save' ? 'save' : ''}" ${view === v ? 'aria-current="page"' : ''}>${['Learn', 'Builder', 'Progress', 'Save & exit'][i]}</button>`,
        )
        .join('')
    : '';
  if (view === 'greeting') main.innerHTML = greetingView(E, greetingRevealed);
  else if (view === 'welcome') welcome();
  else if (view === 'learn') learn();
  else if (view === 'builder') builder();
  else if (view === 'progress') progress();
  else if (view === 'save') save();
  main.dataset.view = view;
  document.title = pageTitles[view] ? pageTitles[view] + ' · Nyayas' : 'Nyayas — Learn Shona';
}
// Keeps the copy on this device up to date, if the learner asked for one.
function remember() {
  if (!state) return;
  const result = device.update(exportProgress(state));
  if (result === 'changed')
    showToast('Saved progress was changed in another tab, so this tab has stopped saving on this device.');
  if (result === 'failed' && !deviceFailed)
    showToast('Your latest progress could not be saved on this device. Download a file instead.');
  deviceFailed = result === 'failed';
}
function startRemembering() {
  deviceFailed = false;
  if (device.start(exportProgress(state))) return true;
  showToast('This browser did not allow saving on this device. Download a file instead.');
  return false;
}
function savedOnDevice() {
  const text = device.read();
  if (text === null) return null;
  try {
    return { text, state: importProgress(text), at: JSON.parse(text).exportedAt };
  } catch {
    return { text, state: null };
  }
}
// Someone else may share this device, so never replace a saved copy without asking.
function mayReplaceSaved() {
  const saved = savedOnDevice();
  if (!saved) return true;
  const owner = saved.state ? saved.state.learner.firstName + '’s progress' : 'progress';
  return confirm(`This device already has ${owner} saved. Replace it?`);
}
// Rendering replaces the buttons, so put focus back where the learner was.
function renderInPlace(action) {
  render();
  (main.querySelector(`[data-action="${action}"]`) ?? main).focus({ preventScroll: true });
}
function showFeedback() {
  const feedback = main.querySelector('.feedback');
  if (!feedback) return;
  feedback.focus({ preventScroll: true });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  feedback.scrollIntoView({ block: 'nearest', behavior: calm ? 'instant' : 'smooth' });
}
function focusRenderedView() {
  window.scrollTo({ top: 0, behavior: 'instant' });
  focusCurrentView(main);
}
function switchView(v) {
  view = v;
  notice = '';
  render();
  focusRenderedView();
}
function leaveGreeting() {
  history.replaceState(null, '', START_HASH);
  switchView('welcome');
}
function savedCard() {
  const saved = savedOnDevice();
  if (!saved) return '';
  if (!saved.state)
    return `<div class="status-note saved-card"><h3>Saved progress could not be opened</h3><p>Progress saved on this device is damaged or from another version. You can download it before deleting it.</p><div class="button-row">${btn('Download it', 'download-saved', 'secondary')}${btn('Delete from this device', 'forget', 'ghost')}</div></div>`;
  const date = Number.isFinite(Date.parse(saved.at))
    ? ' Last saved ' + new Date(saved.at).toLocaleDateString('en-GB', { dateStyle: 'long' }) + '.'
    : '';
  return `<div class="status-note saved-card"><h3>Welcome back, ${E(saved.state.learner.firstName)}</h3><p>Your progress is saved on this device.${E(date)}</p><div class="button-row">${btn('Continue learning →', 'resume')}${btn('Delete from this device', 'forget', 'ghost')}</div></div>`;
}
function welcome() {
  main.innerHTML = `${savedCard()}<div class="welcome-grid">
  <section class="hero"><div class="eyebrow">A language for everyday life</div><h1>Speak Shona.<br><span class="hero-accent">Feel at home.</span></h1><p>You may know more Shona than you realise. Let’s connect the words you know, build sentences, and help you join the conversation.</p>
  <div class="hero-label">See how the language fits together</div>${breakdown(
    [
      ['ndi', 'I', 'subject'],
      ['cha', 'will', 'tense'],
      ['ku', 'you', 'object'],
      ['udza', 'tell', 'verb'],
    ],
    'Ndichakuudza',
    'I will tell you.',
  )}</section>
  <section class="card welcome-form"><div class="eyebrow">Titange · Let’s begin</div><h2>Make it your own.</h2><p class="muted">First, 11 short questions to find your starting point. Then we teach the patterns you need before practising them. You can say “I’m not sure” at any time. No account required.</p>
  <form id="start-form"><div class="field"><label for="name">First name</label><input id="name" name="name" autocomplete="given-name" maxlength="60" required placeholder="What should we call you?"></div>
  <div class="field"><label for="email">Email <span class="optional">· optional, for sharing on your device</span></label><input id="email" name="email" type="email" autocomplete="email" maxlength="150" placeholder="you@example.com"></div>
  <div class="field"><label for="phone">WhatsApp number <span class="optional">· optional</span></label><input id="phone" name="phone" type="tel" autocomplete="tel" placeholder="+263 7X XXX XXXX" maxlength="30"></div>
  ${device.available() ? `<label class="remember-field"><input id="remember" type="checkbox"><span><strong>Remember me on this device</strong><small>Saves your first name and answers in this browser. Leave it off on a shared device.</small></span></label>` : ''}
  <button class="primary wide" type="submit">Find my starting point →</button></form>
  <label class="file-field">↥ Continue from a progress file<input id="import-file" type="file" accept=".json,application/json"></label>
  <p class="privacy-note"><span class="privacy-icon">◆</span> Your details and answers stay in your browser. To carry on later, choose “Remember me” or save a JSON file before closing. <button class="text-button" data-action="privacy">Learn more</button></p>
  <div id="welcome-error" class="error" role="alert"></div></section></div>
  <section class="how-grid" aria-label="How it works"><div class="how-card"><div class="how-icon">?</div><h3>Find your starting point</h3><p class="muted">Discover the patterns you already know and what needs practice.</p></div><div class="how-card"><div class="how-icon">↔</div><h3>Learn by doing</h3><p class="muted">Break down words, practise both directions and build real sentences.</p></div><div class="how-card"><div class="how-icon">↓</div><h3>Keep your progress</h3><p class="muted">One portable file, or saved on your device if you choose. No account.</p></div></section>`;
  document.querySelector('#start-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target),
      name = String(fd.get('name')).trim();
    if (!name) {
      document.querySelector('#welcome-error').textContent = 'Please enter a first name.';
      return;
    }
    const wanted = document.querySelector('#remember')?.checked;
    if (wanted && !mayReplaceSaved()) return;
    contacts = { email: String(fd.get('email')).trim(), phone: String(fd.get('phone')).trim() };
    state = newSession(name);
    selection = '';
    if (wanted) startRemembering();
    switchView('learn');
  });
  document.querySelector('#import-file').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      if (f.size > MAX_BYTES) throw Error('This progress file exceeds 2 MB.');
      const s = importProgress(await f.text());
      const wanted = document.querySelector('#remember')?.checked;
      if (wanted && !mayReplaceSaved()) {
        e.target.value = '';
        return;
      }
      state = s;
      contacts = { email: '', phone: '' };
      selection = s.draft;
      const kept = !wanted || startRemembering();
      switchView('learn');
      if (kept) showToast('Welcome back, ' + s.learner.firstName + '! Your progress is restored.');
    } catch (err) {
      document.querySelector('#welcome-error').textContent = err.message;
      e.target.value = '';
    }
  });
}
function statCards() {
  const diag = placement(state),
    practice = state.attempts.filter((a) => a.mode === 'practice'),
    mastered = Object.values(statistics(state)).filter((s) => s.mastered).length;
  return `<div class="stat-grid"><div class="stat"><strong>${diag.confirmed}/${diag.total}</strong><span>Diagnostic confirmed</span></div><div class="stat"><strong>${practice.length}</strong><span>Practice attempts</span></div><div class="stat"><strong>${mastered}/${skills.length}</strong><span>Skills strong in practice</span></div></div>`;
}
function scoreExplanation() {
  const p = placement(state);
  return `<section class="score-panel"><h3>How your starting point is assessed</h3><p>${p.complete ? `<strong>${E(p.level.name)}</strong> · ${p.confirmed}/${p.total} confirmed in your written assessment. ${E(p.level.description)}` : 'Your starting level will appear after all 11 questions.'}</p>
  <div class="placement-bands">${PLACEMENTS.map((l) => `<div class="placement-band ${p.level === l ? 'current-band' : ''}"><strong>${E(l.name)}</strong><span>${E(l.range)} / 11 confirmed</span></div>`).join('')}</div>
  <p class="small muted">One point per confirmed answer; partial, skipped, unmatched and self-reviewed answers do not add a point. ${p.partial ? E(p.partial) + ' partial answer(s) recognised. ' : ''}The starting band is only a snapshot, not a pass/fail result or a spoken-fluency rating. Each skill is assessed separately, so we teach what you need even if your overall band is high.</p>
  <h3>What makes a skill strong?</h3><p class="small muted">Four different practice answers correct without hints, including Shona → English (or person recognition) and English → Shona, plus at least 80% independent correctness across your most recent five attempts in that skill. Correct answers with hints still count as learning, but not as independent evidence. Your diagnostic answers do not count towards this practice threshold.</p></section>`;
}
function sidebar(current) {
  const stats = statistics(state),
    p = placement(state);
  return `<aside><section class="card side-card"><h3>Your journey</h3>${p.complete ? `<p class="journey-level"><strong>${E(p.level.name)}</strong> <span class="muted">starting band</span></p>` : ''}${statCards()}${skills
    .map((s) => {
      const x = stats[s.id];
      return `<div class="skill-row ${s.id === current ? 'selected-focus' : ''}"><span class="skill-name">${E(s.short)}</span><span class="skill-state ${x.mastered ? 'done' : ''}">${x.mastered ? '✓ Strong' : x.practice ? 'Practising' : x.diagnostic.length ? 'Assessed' : 'Explore'}</span></div>`;
    })
    .join(
      '',
    )}${btn('How scoring works', 'scoring', 'ghost wide')}</section><section class="card side-card"><h3>Take your time.</h3><p class="muted">Learning is about understanding, not speed. Use hints or return to the lesson whenever you get stuck.</p>${state.focus ? btn('Return to adaptive learning', 'adaptive', 'secondary wide') : ''}${btn('Save progress', 'save', 'secondary wide')}</section></aside>`;
}
function lessonView(s) {
  const l = lessons[s.id];
  main.innerHTML = `${header(s.name, 'Let’s learn the pattern first, ' + state.learner.firstName + '.', 'Lesson')}
  <div class="lesson-grid"><div><section class="card teaching-card"><div class="learning-goal"><strong>By the end of this lesson</strong><p>${E(l.goal)}</p></div><h2>Understand the pattern</h2><p>${E(l.intro)}</p>
  <h3>Compare these examples</h3>${l.examples.map((x) => breakdown(x.parts, x.sh, x.en)).join('')}
  ${l.table ? `<h3>${E(l.table.heading)}</h3><table class="lesson-table"><thead><tr>${l.table.columns.map((x) => `<th scope="col">${E(x)}</th>`).join('')}</tr></thead><tbody>${l.table.rows.map((r) => `<tr>${r.map((x, i) => `<td${i < r.length - 1 ? ' lang="sn"' : ''}>${E(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}
  <div class="lesson-tip"><strong>Remember this</strong><p>${E(l.takeaway)}</p></div>
  <p class="muted small">Say the examples aloud, spot the part that changes, then try a similar sentence. You can come back to this lesson at any time.</p>
  <div class="button-row">${btn('I’m ready — let’s practise →', 'start-exercise')}${btn('Explore sentence builder', 'builder', 'secondary')}</div></section></div>${sidebar(s.id)}</div>`;
}
function lessonExample(s) {
  return `<div class="lesson-tip"><strong>${E(s.name)}</strong><br>${E(s.tip)}</div>`;
}
const reviewNotes = {
  missed: 'You practised this one earlier. See if it comes more easily now.',
  strong: 'A quick review of a skill you are strong in.',
};
function learn() {
  if (state.phase === 'summary') {
    summary();
    return;
  }
  const q = byId[state.currentId],
    s = skills.find((x) => x.id === q.skill),
    diag = state.phase === 'diagnostic',
    last = state.attempts.at(-1);
  if (state.lessonPending) {
    lessonView(s);
    return;
  }
  const skillStats = statistics(state)[s.id],
    reviewNote = reviewNotes[reviewReason(state)];
  const percent = diag
    ? Math.round(((state.diagnosticIndex + (state.answered ? 1 : 0)) / diagnosticIds.length) * 100)
    : Math.round((Math.min(skillStats.distinct, 4) / 4) * 100);
  const title = diag ? 'Find your starting point' : s.name;
  main.innerHTML = `${header(title, diag ? 'No pressure, ' + state.learner.firstName + '. This is not a test you can fail. Skip anything unfamiliar.' : 'Try applying the pattern, ' + state.learner.firstName + '.', diag ? 'Starting-point assessment' : 'Practice')}
  <div class="lesson-grid"><div><div class="progress-label"><span>${diag ? 'Question ' + (state.diagnosticIndex + 1) + ' of ' + diagnosticIds.length : 'Different independent answers in this skill'}</span><span>${diag ? percent + '%' : Math.min(skillStats.distinct, 4) + ' / 4'}</span></div><div class="progress-strip"><div class="progress-fill" style="width:${percent}%"></div></div>
  ${!diag ? ' <p class="small muted practice-progress-note">A strong skill also needs both translation directions and consistent recent answers.</p>' : ''}<section class="card exercise-card" aria-label="Current exercise"><div class="exercise-type"><span class="circle">${diag ? '?' : '↔'}</span>${E(labelDirection(q))}</div>${reviewNote ? `<p class="prompt-note review-note">${E(reviewNote)}</p>` : ''}<p class="prompt" lang="${q.direction === 'en-sn' ? 'en' : 'sn'}">${E(q.prompt)}</p><form id="answer-form">
  ${q.options ? `<p class="prompt-note">Choose one answer below.</p><div class="options" role="group" aria-label="Choose who is performing the action">${q.options.map((x) => `<button type="button" class="option ${state.draft === x ? 'selected' : ''}" aria-pressed="${state.draft === x}" data-option="${E(x)}" ${state.answered ? 'disabled' : ''}>${E(x)}</button>`).join('')}</div>` : `<label for="answer" class="prompt-note">${state.answered ? 'Your checked answer' : 'Your translation'}</label><textarea rows="2" id="answer" class="answer-input" maxlength="500" inputmode="text" enterkeyhint="done" lang="${q.direction === 'en-sn' ? 'sn' : 'en'}" ${q.direction === 'en-sn' ? 'spellcheck="false" autocorrect="off"' : ''} placeholder="${state.answered ? 'Skipped' : 'Tap here and type your translation…'}" ${state.answered ? 'readonly' : ''}>${E(state.draft)}</textarea>`}
  ${!state.answered ? `<div class="exercise-actions">${btn('I’m not sure', 'skip', 'ghost')}<button class="primary" type="button" id="check">Check my answer →</button></div>` : ''}</form>
  ${state.answered ? `<section class="feedback ${E(last.verdict)}" tabindex="-1" aria-labelledby="feedback-title" aria-describedby="feedback-note"><h3 id="feedback-title">${E(encouragement(state))}</h3><p id="feedback-note">${E(feedbackNote(q, last))}</p><div class="answer-label">Expected answer</div><div class="correct-answer" lang="${q.direction === 'en-sn' ? 'sn' : 'en'}">${E(q.answer)}</div>${breakdown(q.parts, q.direction === 'en-sn' ? q.answer : q.prompt, q.direction === 'en-sn' ? q.prompt : q.direction === 'who' ? q.answer + ' (subject)' : q.answer)}<p>${E(q.explain)}</p>${last.assisted ? '<p class="small muted">Guided practice · You used a hint. Try the next example independently when ready.</p>' : ''}${!diag ? lessonExample(s) : ''}<div class="button-row">${canMarkVariant(last) ? btn('My wording is also valid', 'variant', 'secondary') : ''}${btn(diag && state.diagnosticIndex === diagnosticIds.length - 1 ? 'See my learning plan →' : 'Next question →', 'next')}</div></section>` : !diag ? `<div class="practice-help"><button type="button" class="secondary hint-button" id="hint-toggle" aria-expanded="${state.hintUsed}" aria-controls="hint-panel">${state.hintUsed ? 'Hide hint' : 'Need a hint?'}</button>${btn('Review the lesson', 'review-lesson', 'ghost')}<div id="hint-panel" class="lesson-tip" ${state.hintUsed ? '' : 'hidden'}><strong>Try this clue</strong><p>${E(exerciseHint(q))}</p><small>Using a hint is encouraged while learning. This answer will be marked as guided practice.</small></div></div>` : ''}
  </section></div>${sidebar(q.skill)}</div>`;
  const form = document.querySelector('#answer-form');
  // This is a purely local action. Do not rely on a browser form submission;
  // read the current input directly so autofill/paste is also captured.
  const checkAnswer = () => {
    if (state.answered) return;
    const input = form.querySelector('#answer')?.value ?? state.draft;
    state.draft = input;
    if (!input.trim()) {
      showToast('Enter an answer, or choose “I’m not sure”.');
      return;
    }
    answer(input);
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    checkAnswer();
  });
  form.querySelector('#check')?.addEventListener('click', checkAnswer);
  bindAnswerInput(
    form.querySelector('#answer'),
    (value) => {
      state.draft = value;
    },
    checkAnswer,
  );
  bindHint(document.querySelector('#hint-toggle'), document.querySelector('#hint-panel'), () => {
    state = revealHint(state);
  });
  document.querySelectorAll('[data-option]').forEach((b) =>
    b.addEventListener('click', () => {
      if (state.answered) return;
      state.draft = b.dataset.option;
      document.querySelectorAll('[data-option]').forEach((x) => {
        const yes = x === b;
        x.classList.toggle('selected', yes);
        x.setAttribute('aria-pressed', String(yes));
      });
    }),
  );
}
function answer(input) {
  try {
    state = submit(state, input);
    render();
    showFeedback();
  } catch (err) {
    showToast(err.message);
  }
}
function summary() {
  const stats = statistics(state),
    recommended = recommend(state),
    rec = skills.find((s) => s.id === recommended);
  main.innerHTML = `${header('Your starting point', 'You already have something to build on, ' + state.learner.firstName + '.', 'Assessment complete')}<section class="card"><h2>Let’s work on ${E(rec.short.toLowerCase())}.</h2><p class="muted">We’ll explain each pattern with worked examples, then practise similar sentences. This is a written starting point, not a judgement of your ability.</p>${statCards()}<div class="button-row summary-cta">${btn('Start my personalised lesson →', 'practice')}${btn('Save my progress', 'save', 'secondary')}</div>${scoreExplanation()}<h3>Your skill-by-skill assessment</h3><div class="summary-grid">${skills
    .map((s) => {
      const x = stats[s.id],
        a = x.diagnostic;
      const status = !a.length
        ? 'Not yet assessed'
        : a.every((a) => a.verdict === 'correct')
          ? 'Initial strength'
          : a.some((a) => a.verdict === 'correct')
            ? 'Mixed evidence'
            : 'Needs practice';
      return `<div class="summary-card"><span class="pill">${E(status)}</span><h3>${E(s.short)}</h3><p class="muted">${E(s.description)}</p></div>`;
    })
    .join('')}</div></section>`;
}
function builder() {
  const p = people.find((x) => x.id === builderValues.person),
    v = verbs.find((x) => x.id === builderValues.verb),
    t = builderValues.tense,
    x = sentence(p, v, t);
  main.innerHTML = `${header('Build a sentence', 'Change the person, time or action and watch the Shona change.', 'Explore freely')}<div class="builder-grid"><section class="card builder"><h2>Try it yourself</h2><div class="field"><label for="builder-person">Who?</label><select id="builder-person">${people.map((x) => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${E(x.pronoun)}</option>`).join('')}</select></div><div class="field"><label for="builder-tense">When?</label><select id="builder-tense">${[
    ['general', 'General present'],
    ['now', 'Happening now'],
    ['future', 'Future'],
    ['past', 'Past'],
  ]
    .map(([id, n]) => `<option value="${id}" ${id === t ? 'selected' : ''}>${E(n)}</option>`)
    .join(
      '',
    )}</select></div><div class="field"><label for="builder-verb">Action</label><select id="builder-verb">${verbs
    .slice(0, 7)
    .map(
      (x) => `<option value="${x.id}" ${x.id === v.id ? 'selected' : ''}>${E(x.inf + ' — ' + x.en)}</option>`,
    )
    .join(
      '',
    )}</select></div><p class="muted small">These examples use regular verbs. More complex forms will be introduced as the curriculum grows.</p></section><section class="builder-preview"><div class="eyebrow">Your sentence</div><div id="builder-result" aria-live="polite">${breakdown(x.parts, x.sh, x.en)}</div><div class="legend"><span style="--color:var(--part-subject)">Person</span><span style="--color:var(--part-tense)">Time / aspect</span><span style="--color:var(--part-verb)">Action</span></div></section></div><div class="button-row" style="margin-top:20px">${btn('Back to my lesson', 'learn', 'secondary')}</div>`;
  for (const [key, id] of [
    ['person', 'builder-person'],
    ['verb', 'builder-verb'],
    ['tense', 'builder-tense'],
  ])
    document.querySelector('#' + id).addEventListener('change', (e) => {
      builderValues[key] = e.target.value;
      const x = sentence(
        people.find((p) => p.id === builderValues.person),
        verbs.find((v) => v.id === builderValues.verb),
        builderValues.tense,
      );
      document.querySelector('#builder-result').innerHTML = breakdown(x.parts, x.sh, x.en);
    });
}
function progress() {
  const stats = statistics(state);
  main.innerHTML = `${header('Your progress', 'Every attempt counts. Nothing is sent to Nyayas.', 'Your learning record')}<section class="card">${statCards()}${scoreExplanation()}<div class="summary-grid">${skills
    .map((s) => {
      const x = stats[s.id];
      return `<div class="summary-card"><span class="pill">${x.mastered ? 'Strong practice' : x.attempts ? 'In progress' : 'Not assessed'}</span><h3>${E(s.short)}</h3><p class="muted">${x.correct} confirmed correct · ${x.attempts} attempts</p><p class="muted">${x.self ? x.self + ' self-reviewed · ' : ''}${x.distinct} different answers correct without hints${x.assisted ? ' · ' + x.assisted + ' guided correct' : ''}</p>${state.phase !== 'diagnostic' ? `<button class="text-button" style="margin-top:10px;color:var(--green)" data-focus="${s.id}">Learn this skill</button>` : ''}</div>`;
    })
    .join(
      '',
    )}</div><div class="button-row">${btn('Continue learning', 'learn')}${btn('Save a copy', 'save', 'secondary')}</div></section><section class="card" style="margin-top:16px"><h2>Recent attempts</h2><p class="muted small">Confirmed answers and self-reviewed translations are kept separate. Your file holds the full history.</p><div class="history-list">${
    state.attempts
      .slice(-historyLimit)
      .reverse()
      .map((a) => {
        const q = byId[a.id];
        return `<div class="history-item"><div><p><strong lang="${q.direction === 'en-sn' ? 'en' : 'sn'}">${E(q.prompt)}</strong></p><p class="muted">Your answer: ${E(a.answer || 'Skipped')}</p><p class="muted">Expected: <span lang="${q.direction === 'en-sn' ? 'sn' : 'en'}">${E(q.answer)}</span></p></div><span class="pill">${E(a.verdict === 'correct' ? (a.assisted ? 'Correct with hint' : 'Correct') : a.verdict === 'self' ? 'Self-reviewed' : a.verdict === 'review' ? 'Review' : a.verdict === 'partial' ? 'Partial' : a.verdict === 'missed' ? 'Try again' : 'Skipped')}</span></div>`;
      })
      .join('') || '<p class="muted">Your attempts will appear here.</p>'
  }</div>${state.attempts.length > historyLimit ? btn('Show more', 'more-history', 'secondary') : ''}</section>`;
}
function fileName() {
  return 'nyayas-progress-' + new Date().toISOString().slice(0, 10) + '.json';
}
function getFile() {
  return new File([exportProgress(state)], fileName(), { type: 'application/json' });
}
function download(f = getFile()) {
  const url = URL.createObjectURL(f),
    a = document.createElement('a');
  a.href = url;
  a.download = f.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  if (!state) return;
  notice = 'Download requested. Check your Downloads folder before ending the session.';
  renderInPlace('download');
  showToast(notice);
}
async function share() {
  const f = getFile();
  if (!navigator.share || !navigator.canShare?.({ files: [f] })) {
    notice =
      'Your browser does not support sharing JSON attachments. Download your file and attach it in your email or WhatsApp app.';
    renderInPlace('share');
    return;
  }
  try {
    await navigator.share({
      files: [f],
      title: 'My Nyayas progress',
      text: 'Keep this file to continue learning Shona at nyayas.co.zw.',
    });
    notice =
      'File passed to your sharing app. Check that you have saved or sent it before ending your session.';
    renderInPlace('share');
  } catch (err) {
    if (err.name !== 'AbortError') {
      notice = 'Sharing was unavailable. Download the file instead.';
      renderInPlace('share');
    }
  }
}
function deviceSection() {
  const heading = '<hr class="divider"><h3>Remember me on this device</h3>';
  if (device.remembering())
    return `${heading}<p class="muted small">${deviceFailed ? '<strong>Your latest progress could not be saved here.</strong> Download a file to keep it.' : '<strong>On.</strong> Your first name and answers are saved in this browser as you learn.'} Anyone who uses this browser can open them. Your browser may clear them, so keep a file as a backup.</p>${btn('Delete from this device', 'forget', 'secondary')}`;
  if (!device.available())
    return `${heading}<p class="muted small">This browser does not allow saving on this device. Download a file instead.</p>`;
  return `${heading}<p class="muted small"><strong>Off.</strong> Turn this on to save your first name and answers in this browser, so you can close the page and continue later. Leave it off on a shared device.</p>${btn('Remember me on this device', 'remember', 'secondary')}`;
}
function save() {
  main.innerHTML = `<section class="card export-card"><div class="eyebrow">Your progress belongs to you</div><h1>Save your journey.</h1><p>When you return, upload your JSON file and pick up exactly where you left off — including lessons, unfinished questions and your learning history.</p>${statCards()}<div class="button-row">${btn('Download progress JSON ↓', 'download', 'primary wide')}</div>${deviceSection()}<hr class="divider"><h3>Send a copy to yourself</h3><p class="muted small">Use your own device’s share sheet to choose email or WhatsApp and attach the JSON. Nyayas cannot send messages automatically from your account.</p><div class="field"><label for="save-email">Email <span class="optional">· optional recipient reminder</span></label><input type="email" id="save-email" maxlength="150" value="${E(contacts.email)}" placeholder="you@example.com"></div><div class="field"><label for="save-phone">WhatsApp number <span class="optional">· optional recipient reminder</span></label><input type="tel" id="save-phone" maxlength="30" value="${E(contacts.phone)}" placeholder="+263..."></div><div class="share-grid">${btn('Share JSON attachment', 'share', 'secondary')}${btn('Open email draft', 'email', 'secondary')}${btn('Open WhatsApp self-chat', 'whatsapp', 'secondary')}</div><p class="small muted">The email/WhatsApp shortcuts open drafts only; attach the downloaded file manually. Sharing is handled by your chosen app, which has its own privacy policy.</p>${notice ? `<div class="status-note" role="status">${E(notice)}</div>` : ''}<hr class="divider"><div class="button-row">${btn('Keep learning', 'learn', 'secondary')}${btn('End session', 'end', 'ghost')}</div><p class="privacy-note"><span class="privacy-icon">◆</span> ${device.remembering() ? 'Ending this session keeps your progress on this device until you delete it.' : 'Closing or ending this session clears the learning data from the app.'} Keep your file somewhere safe; we cannot recover it for you.</p></section>`;
  for (const [key, id] of [
    ['email', 'save-email'],
    ['phone', 'save-phone'],
  ])
    document.querySelector('#' + id).addEventListener('input', (e) => {
      contacts[key] = e.target.value;
    });
}
function showPrivacy() {
  document.querySelector('#dialog-content').innerHTML =
    `<h2>Privacy by design</h2><p>Nyayas runs its lessons and grading in your browser. There is no account, database, analytics or cookie set by the learning application. Your name and answers are held in memory and included in the file you choose to export.</p><p><strong>Remember me on this device</strong> is off unless you turn it on. It then saves your first name, answers and place in the course in this browser’s local storage. They are not sent to Nyayas and are not encrypted, so anyone using this browser can open them. Choose “Delete from this device” on the start page or under Save &amp; exit to remove them. Your browser may also clear them.</p><p>Contact details are held temporarily and excluded from both the JSON and the copy on your device. Email and WhatsApp sharing occurs only when you choose an external app; that app may retain any message or file you send. The hosting provider may process ordinary request metadata such as IP addresses to serve the site.</p><p>Your progress file is plain JSON, not encrypted. Keep it private if you prefer. Nyayas cannot recover lost progress files; you may start a new assessment anytime.</p><p class="muted small">Curriculum version: ${E(CURRICULUM)}. Automated checks use supported answers, not a human or AI tutor. Regional variants may be missed; you can record your own review.</p>`;
  dialog.showModal();
}
document.querySelector('#privacy').addEventListener('click', showPrivacy);
document.querySelector('#home').addEventListener('click', (e) => {
  e.preventDefault();
  if (state) switchView('learn');
  else leaveGreeting();
});
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action],[data-view],[data-focus]');
  if (!target) return;
  if (target.dataset.view) {
    if (state) switchView(target.dataset.view);
    return;
  }
  if (target.dataset.focus) {
    if (state.phase === 'diagnostic') return;
    if (
      state.phase === 'practice' &&
      !state.answered &&
      state.draft.trim() &&
      !confirm('Discard your unfinished answer and change skill?')
    )
      return;
    state = beginPractice(state, target.dataset.focus);
    switchView('learn');
    return;
  }
  switch (target.dataset.action) {
    case 'reveal-greeting':
      greetingRevealed = true;
      render();
      main.querySelector('#greeting-reveal').focus({ preventScroll: true });
      break;
    case 'begin':
      leaveGreeting();
      break;
    case 'privacy':
      showPrivacy();
      break;
    case 'skip':
      answer('');
      break;
    case 'next': {
      const chosen = state.focus;
      state = advance(state);
      render();
      focusRenderedView();
      if (chosen && !state.focus)
        showToast(`${skills.find((s) => s.id === chosen).short} is strong now. Back to adaptive learning.`);
      break;
    }
    case 'practice':
      state = beginPractice(state);
      switchView('learn');
      break;
    case 'start-exercise':
      state = startExercise(state);
      switchView('learn');
      break;
    case 'review-lesson':
      if (state.phase === 'practice' && !state.answered) {
        state = { ...revealHint(state), lessonPending: true };
        switchView('learn');
      }
      break;
    case 'builder':
      switchView('builder');
      break;
    case 'scoring':
      document.querySelector('#dialog-content').innerHTML = scoreExplanation();
      dialog.showModal();
      break;
    case 'variant':
      state = markVariant(state);
      render();
      showFeedback();
      break;
    case 'adaptive':
      if (state.phase === 'practice') {
        if (
          !state.answered &&
          state.draft.trim() &&
          !confirm('Discard your unfinished answer and return to adaptive practice?')
        )
          break;
        state = beginPractice(state);
        switchView('learn');
      }
      break;
    case 'learn':
      switchView('learn');
      break;
    case 'save':
      switchView('save');
      break;
    case 'resume': {
      // Read again: another tab may have saved or deleted it since the page was drawn.
      const saved = savedOnDevice();
      if (!saved?.state) {
        switchView('welcome');
        break;
      }
      state = saved.state;
      contacts = { email: '', phone: '' };
      selection = state.draft;
      device.resume(saved.text);
      switchView('learn');
      showToast('Welcome back, ' + state.learner.firstName + '! Your progress is restored.');
      break;
    }
    case 'remember':
      if (!mayReplaceSaved()) break;
      if (startRemembering()) showToast('Your progress is now saved on this device.');
      renderInPlace('forget');
      break;
    case 'forget':
      if (
        !confirm(
          state
            ? 'Delete the progress saved on this device? You can keep learning in this tab, but download a file if you want to keep it.'
            : 'Delete the progress saved on this device? This cannot be undone.',
        )
      )
        break;
      if (device.remove()) showToast('Saved progress was deleted from this device.');
      else
        showToast(
          'This browser did not allow the deletion. Clear this site’s data in your browser settings.',
        );
      deviceFailed = false;
      if (state) renderInPlace('remember');
      else switchView('welcome');
      break;
    case 'download-saved': {
      const text = device.read();
      if (text !== null) download(new File([text], fileName(), { type: 'application/json' }));
      break;
    }
    case 'download':
      download();
      break;
    case 'share':
      share();
      break;
    case 'email': {
      const email = document.querySelector('#save-email');
      if (email.value && !email.checkValidity()) {
        email.reportValidity();
        break;
      }
      if (!confirm('Open your email app? Attach your downloaded JSON file manually.')) break;
      openingEmail = true;
      setTimeout(() => (openingEmail = false), 1000);
      location.href =
        'mailto:' +
        encodeURIComponent(contacts.email) +
        '?subject=' +
        encodeURIComponent('My Nyayas Shona progress') +
        '&body=' +
        encodeURIComponent('Attach your Nyayas progress JSON file here. Keep it to continue later.');
      notice = 'Email draft requested. Attach the downloaded file before sending.';
      renderInPlace('email');
      break;
    }
    case 'whatsapp': {
      const phone = contacts.phone.replace(/[\s()+.-]/g, '');
      if (!/^\d{8,15}$/.test(phone) || !contacts.phone.startsWith('+')) {
        showToast('Use your own number in international format, beginning with +.');
        break;
      }
      if (!confirm('Open WhatsApp for this number? The site will not send or attach the file automatically.'))
        break;
      window.open(
        'https://wa.me/' +
          phone +
          '?text=' +
          encodeURIComponent('My Nyayas progress — attach the downloaded JSON file here.'),
        '_blank',
        'noopener,noreferrer',
      );
      notice = 'WhatsApp chat requested. Attach the downloaded file manually.';
      renderInPlace('whatsapp');
      break;
    }
    case 'end': {
      if (
        !confirm(
          device.remembering() && !deviceFailed
            ? 'End this session? Your progress stays saved on this device.'
            : 'End this session and clear progress from this tab? Make sure you have saved a JSON file first.',
        )
      )
        break;
      remember();
      device.stop();
      deviceFailed = false;
      state = null;
      contacts = { email: '', phone: '' };
      notice = '';
      selection = '';
      historyLimit = 20;
      builderValues = { person: 'i', verb: 'shanda', tense: 'general' };
      switchView('welcome');
      break;
    }
    case 'more-history':
      historyLimit += 30;
      renderInPlace('more-history');
      break;
  }
});
// Phones can discard a tab without closing it, so save half-typed answers when it is hidden.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') remember();
});
window.addEventListener('beforeunload', (e) => {
  // Opening an email draft does not leave the page, so it needs no warning.
  // Progress saved on this device needs none either.
  remember();
  if (state && !openingEmail && (!device.remembering() || deviceFailed)) {
    e.preventDefault();
    e.returnValue = '';
  }
});
render();

// Simulated learners: each kind of learner should get a sensible path through practice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { byId, diagnosticIds, skills } from '../public/curriculum.mjs';
import {
  newSession,
  submit,
  advance,
  beginPractice,
  startExercise,
  revealHint,
  markVariant,
  statistics,
  reviewReason,
  exportProgress,
  importProgress,
} from '../public/engine.mjs';

const skill = (id) => byId[id].skill;
const strongCount = (state) => Object.values(statistics(state)).filter((s) => s.mastered).length;
const unassisted = (a) => a.verdict === 'correct' && !a.assisted;

// `knows(state, step)` decides whether this learner gets the current question right.
function practise(knows, steps, { focus = null, seed = 'learner' } = {}) {
  let state = newSession('Test', seed);
  for (const id of diagnosticIds) state = advance(submit(state, knows(state, -1) ? byId[id].answer : ''));
  state = beginPractice(state, focus);
  const path = [];
  for (let step = 0; step < steps; step++) {
    path.push({
      id: state.currentId,
      skill: skill(state.currentId),
      lesson: state.lessonPending,
      reason: reviewReason(state),
      strongBefore: strongCount(state),
      focus: state.focus,
    });
    state = startExercise(state);
    state = advance(submit(state, knows(state, step) ? byId[state.currentId].answer : 'banana'));
  }
  return { state, path };
}
function random(seed) {
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}

test('always right: every skill once with its lesson, then mixed practice without lessons', () => {
  const { path } = practise(() => true, 80);
  assert.equal(
    path.findIndex((p) => p.strongBefore === skills.length),
    36,
  );
  assert.equal(path.filter((p) => p.lesson).length, skills.length);
  assert.ok(path.slice(36).every((p) => !p.lesson));
  assert.equal(new Set(path.slice(36, 45).map((p) => p.skill)).size, skills.length);
});

test('sometimes wrong: becomes strong everywhere and missed questions return soon', () => {
  for (const seed of [11, 22, 33, 44]) {
    const next = random(seed);
    const { state, path } = practise(() => next() < 0.7, 200, { seed: String(seed) });
    assert.ok(path.some((p) => p.strongBefore === skills.length));
    const practice = state.attempts.filter((a) => a.mode === 'practice');
    const waits = [];
    practice.forEach((a, i) => {
      if (unassisted(a)) return;
      const back = practice.findIndex((b, j) => j > i && b.id === a.id);
      if (back > 0) waits.push(back - i - 1);
    });
    assert.ok(Math.min(...waits) >= 3, 'A question never returns straight away.');
    waits.sort((a, b) => a - b);
    assert.ok(waits[waits.length >> 1] <= 15, `Median wait was ${waits[waits.length >> 1]}`);
  }
});

test('always wrong: tries every skill instead of staying on the first one', () => {
  const { path } = practise(() => false, 200);
  assert.equal(new Set(path.map((p) => p.skill)).size, skills.length);
  let turn = 0;
  path.forEach((p, i) => {
    turn = i && path[i - 1].skill === p.skill ? turn + 1 : 1;
    assert.ok(turn <= 20);
    assert.equal(p.lesson, turn === 1, 'Each turn starts with the lesson, and only then.');
  });
});

test('new to every phrase: each skill still becomes strong within one turn', () => {
  const { path } = practise((state) => state.attempts.some((a) => a.id === state.currentId), 150);
  assert.ok(path.at(-1).strongBefore >= skills.length - 1);
  const firstTurns = skills.map((s) => {
    const start = path.findIndex((p) => p.skill === s.id && p.lesson);
    return path.slice(start, start + 20).some((p) => p.strongBefore > path[start].strongBefore);
  });
  assert.ok(firstTurns.every(Boolean));
});

test('one missed question returns after three others, then after longer gaps', () => {
  const { path } = practise((state, step) => step !== 0, 120, { focus: null });
  const seen = path.flatMap((p, i) => (p.id === path[0].id ? [i] : []));
  assert.equal(seen[1], 4);
  assert.equal(path[4].reason, 'missed');
  assert.ok(seen[2] - seen[1] > 10 && seen[2] - seen[1] <= 14);
  assert.ok(seen[3] - seen[2] > 30 && seen[3] - seen[2] <= 34);
});

test('a hint brings the question back; a self-reviewed answer does not', () => {
  const after = (first) => {
    let state = startExercise(beginPractice(practise(() => true, 0).state, 'tense'));
    const id = state.currentId;
    state = advance(first(state));
    for (let i = 0; i < 3; i++) state = advance(submit(startExercise(state), byId[state.currentId].answer));
    return state.currentId === id;
  };
  assert.equal(
    after((s) => submit(revealHint(s), byId[s.currentId].answer)),
    true,
  );
  assert.equal(
    after((s) => markVariant(submit(s, 'another wording'))),
    false,
  );
});

test('a strong skill is reviewed while another is learned, without repeating a lesson', () => {
  // Right on everything except one skill, which therefore takes a full turn.
  const { path } = practise((s) => skill(s.currentId) !== 'negative', 80);
  const i = path.findIndex((p) => p.reason === 'strong');
  assert.ok(i > 0 && path[i].strongBefore < skills.length);
  assert.equal(path[i - 1].skill, 'negative');
  assert.equal(path[i + 1].skill, 'negative');
  assert.equal(path[i].lesson, false);
  assert.equal(path[i + 1].lesson, false);
});

test('a chosen skill returns to adaptive learning once strong', () => {
  const { path } = practise(() => true, 8, { focus: 'clause' });
  assert.deepEqual(
    path.map((p) => p.focus),
    ['clause', 'clause', 'clause', 'clause', null, null, null, null],
  );
  assert.ok(path.slice(0, 4).every((p) => p.skill === 'clause'));
  assert.ok(path[4].skill !== 'clause' && path[4].lesson);
  // Choosing a skill that is already strong still gives a short set, not one question.
  let state = beginPractice(practise(() => true, 40).state, 'noun');
  for (let i = 0; i < 4; i++) {
    assert.equal(state.focus, 'noun');
    assert.equal(skill(state.currentId), 'noun');
    state = advance(submit(startExercise(state), byId[state.currentId].answer));
  }
  assert.equal(state.focus, null);
});

test('the practice order survives saving, and files without the new field still open', () => {
  let state = beginPractice(practise(() => true, 40).state, 'noun');
  assert.deepEqual(importProgress(exportProgress(state)), state);
  const { focusFrom, ...older } = state;
  assert.deepEqual(importProgress(exportProgress(older)), older);
  for (const bad of [-1, 1.5, 'x'])
    assert.throws(() => importProgress(exportProgress({ ...state, focusFrom: bad })));
  const next = random(5);
  state = practise(() => next() < 0.6, 60).state;
  const restored = importProgress(exportProgress(state));
  const go = (s) => advance(submit(startExercise(s), 'banana')).currentId;
  assert.equal(go(restored), go(state));
});

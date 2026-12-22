import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  byId,
  questions,
  skills,
  shonaAlternates,
  people,
  verbs,
  sentence,
  diagnosticIds,
} from '../public/curriculum.mjs';
import { evaluate, newSession, submit, advance, beginPractice, startExercise } from '../public/engine.mjs';

const record = JSON.parse(readFileSync(new URL('../docs/shona-review.json', import.meta.url), 'utf8'));
const phrase = (q) => q.id.replace(/-[rp]$/, '');
const phrases = new Set(questions.filter((q) => q.direction !== 'who').map(phrase));

test('every skill has at least 12 different sentences', () => {
  for (const s of skills) {
    const shona = questions.filter((q) => q.skill === s.id && q.direction === 'en-sn').map((q) => q.answer);
    assert.ok(new Set(shona).size >= 12, s.id + ' has ' + new Set(shona).size);
  }
});

test('every phrase and accepted answer is recorded as reviewed or awaiting review, once', () => {
  const lists = [...record.reviews, record.awaiting];
  const covers = (list, id) =>
    list.exercises.includes(id) || list.patterns.some((p) => id.startsWith(p.slice(0, -1)));
  for (const id of phrases) {
    const phrased = lists.filter((list) => list.exercises.includes(id));
    const found = phrased.length ? phrased : lists.filter((list) => covers(list, id));
    assert.equal(found.length, 1, id + ' is missing from docs/shona-review.json, or listed twice');
  }
  for (const list of lists) for (const id of list.exercises) assert.ok(phrases.has(id), id);
  const recorded = lists.flatMap((list) =>
    Object.entries(list.acceptedAnswers).flatMap(([id, all]) => all.map((a) => id + ': ' + a)),
  );
  const used = Object.entries(shonaAlternates).flatMap(([id, all]) => all.map((a) => id + ': ' + a));
  assert.deepEqual(recorded.sort(), used.sort());
});

test('past and negative mistakes are explained', () => {
  const cases = [
    ['tense-past-we-shanda-p', 'Ndakashanda', /nda- \(I\).*ta-/],
    ['tense-past-we-shanda-p', 'Tichashanda', /future.*past/],
    ['tense-past-we-shanda-p', 'Takashandi', /finishes in -a/],
    ['tense-past-we-shanda-r', 'They worked', /ta- \(we\), not they/],
    ['tense-past-we-shanda-r', 'We work', /general present.*past/],
    ['negative-we-shanda-p', 'Havashandi', /va- \(they\).*ti-/],
    ['negative-we-shanda-p', 'Hatishanda', /finishes in -i/],
    ['negative-we-shanda-p', 'Tinoshanda', /general present.*not so/],
    ['negative-we-shanda-r', 'We work', /not so/],
  ];
  for (const [id, answer, note] of cases) {
    const result = evaluate(byId[id], answer);
    assert.equal(result.verdict, 'partial', answer);
    assert.match(result.note, note);
  }
});

test('ordinary wording is accepted for the new sentences', () => {
  for (const [id, answer] of [
    ['tense-past-we-taura-r', 'We talked'],
    ['negative-he-shanda-r', "She doesn't work"],
    ['negative-they-taura-r', "They don't talk"],
    ['think-come-tomorrow-r', "I think he'll come tomorrow"],
    ['his-book-r', 'his or her book'],
    ['name-ask-r', "What's your name?"],
  ])
    assert.equal(evaluate(byId[id], answer).verdict, 'correct', answer);
  const past = evaluate(byId['tense-past-you-shanda-p'], 'Makashanda');
  assert.equal(past.verdict, 'correct');
  assert.match(past.note, /ma-, the respectful.*wa-/);
  assert.match(evaluate(byId['negative-you-shanda-p'], 'Hamushandi').note, /mu-, the respectful/);
});

test('the sentence builder forms the past', () => {
  const we = people.find((p) => p.id === 'we');
  assert.equal(
    sentence(
      we,
      verbs.find((v) => v.id === 'bika'),
      'past',
    ).sh,
    'Takabika',
  );
});

test('a learner meets every pattern of a skill before it can become strong', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e']) {
    let state = newSession('Test', seed);
    for (const id of diagnosticIds) state = advance(submit(state, byId[id].answer));
    state = beginPractice(state, 'tense');
    const met = new Set();
    for (let i = 0; i < 4; i++) {
      met.add(byId[state.currentId].meta.tense ?? 'phrase');
      state = advance(submit(startExercise(state), byId[state.currentId].answer));
    }
    assert.deepEqual([...met].sort(), ['future', 'now', 'past', 'phrase']);
  }
});

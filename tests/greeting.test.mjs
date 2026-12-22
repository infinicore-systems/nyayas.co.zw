import test from 'node:test';
import assert from 'node:assert/strict';
import { greetingPhrase, greetingView, shouldGreet, START_HASH } from '../public/greeting.mjs';
import { diagnosticIds } from '../public/curriculum.mjs';

test('the welcome is for new visitors only', () => {
  assert.equal(shouldGreet({ hash: '', hasSavedCopy: false }), true);
  assert.equal(shouldGreet({ hash: START_HASH, hasSavedCopy: false }), false);
  assert.equal(shouldGreet({ hash: '', hasSavedCopy: true }), false);
});

test('the welcome does not give away an assessment answer', () => {
  assert.ok(greetingPhrase);
  assert.ok(!diagnosticIds.includes(greetingPhrase.id));
});

test('the greeting is marked as Shona, and its meaning appears only when asked for', () => {
  const same = (text) => text;
  assert.ok(greetingView(same, false).includes(`lang="sn">${greetingPhrase.prompt}<`));
  assert.ok(!greetingView(same, false).includes(greetingPhrase.answer));
  assert.ok(greetingView(same, true).includes(greetingPhrase.answer));
});

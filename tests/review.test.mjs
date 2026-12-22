import test from 'node:test';
import assert from 'node:assert/strict';
import { rounds } from '../public/review/rounds.mjs';
import { allGroups, buildMessage, emptyMarks, groupMarks, nextGroup, readMarks, tally } from '../public/review/review-core.mjs';

const sample = {
  id: 'round-x',
  title: 'Sample',
  groups: [
    { id: 'a', title: 'First', items: [{ shona: 'Ndiani?', english: 'Who is it?', note: 'n' }, { shona: 'Inguvai?', english: 'What time is it?', note: 'n' }, { shona: 'Pamusoroi.', english: 'Excuse me.', note: 'n' }] },
    { id: 'b', title: 'Second', items: [{ topic: 'T', note: 'A grammar note.' }] },
  ],
};

test('the current rounds are complete and their ids are unique and safe to link to', () => {
  const round = allGroups(rounds);
  const ids = round.groups.map((group) => group.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const group of round.groups) {
    assert.match(group.id, /^[a-z-]+$/);
    assert.ok(!['send', 'main', ...rounds.map(({ id }) => id)].includes(group.id));
    assert.ok(group.items.length);
    for (const item of group.items) {
      assert.ok(item.note);
      assert.ok(item.shona ? item.english : item.topic);
    }
  }
});

test('approving a group counts everything not flagged as right', () => {
  const marks = emptyMarks();
  const first = groupMarks(marks, sample.groups[0]);
  first.flags[1] = 'Inguvai here?';
  first.flags[2] = '  ';
  assert.deepEqual(tally(sample, marks), { items: 4, right: 0, change: 1, unsure: 1, unchecked: 2 });
  first.done = true;
  assert.deepEqual(tally(sample, marks), { items: 4, right: 1, change: 1, unsure: 1, unchecked: 1 });
  assert.equal(nextGroup(sample, marks, 'a').id, 'b');
  groupMarks(marks, sample.groups[1]).done = true;
  assert.equal(nextGroup(sample, marks, 'a'), null);
});

test('the message says what is right, wrong, unsure and unchecked', () => {
  const marks = emptyMarks();
  marks.name = 'Example';
  const first = groupMarks(marks, sample.groups[0]);
  first.done = true;
  first.flags[1] = 'Better\nwording';
  first.flags[2] = '';
  const message = buildMessage([sample], marks);
  assert.match(message, /Reviewed by: Example/);
  assert.match(message, /Right: 1 of 4/);
  assert.match(message, /Needs a change:\n1\. Inguvai\? \(First 2\)\n   Better wording/);
  assert.match(message, /Not sure:\n1\. Pamusoroi\. \(First 3\)/);
  assert.match(message, /Not checked yet: Second/);

  const other = { id: 'round-y', title: 'Other', groups: [{ id: 'c', title: 'Third', items: [{ topic: 'T', note: 'n' }] }] };
  const both = buildMessage([sample, other], marks);
  assert.match(both, /SAMPLE\nRight: 1 of 4/);
  assert.match(both, /OTHER\nRight: 0 of 1\nNot checked yet: all groups\nRef: round-y-/);
});

test('saved marks come back, except for wording that has changed', () => {
  const marks = emptyMarks();
  for (const group of sample.groups) groupMarks(marks, group).done = true;
  groupMarks(marks, sample.groups[0]).flags[0] = 'x';
  const text = JSON.stringify(marks);
  assert.deepEqual(readMarks(sample, text), marks);

  const changed = structuredClone(sample);
  changed.groups[0].items[0].english = 'Who is there?';
  const after = readMarks(changed, text);
  assert.equal(groupMarks(after, changed.groups[0]).done, false);
  assert.equal(groupMarks(after, changed.groups[1]).done, true);
  assert.deepEqual(readMarks(sample, 'not json'), emptyMarks());
  assert.deepEqual(readMarks(sample, null), emptyMarks());
});

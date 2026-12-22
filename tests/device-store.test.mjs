import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeviceStore, DEVICE_KEY } from '../public/device-store.mjs';

function fakeStorage() {
  const data = new Map();
  return {
    data,
    full: false,
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      if (this.full) throw new Error('QuotaExceededError');
      data.set(key, value);
    },
    removeItem: (key) => data.delete(key),
  };
}

test('writes nothing until the learner asks', () => {
  const storage = fakeStorage(),
    store = createDeviceStore(() => storage);
  assert.equal(store.available(), true);
  assert.equal(store.read(), null);
  assert.equal(store.update('a'), 'off');
  assert.equal(storage.data.size, 0);
});

test('saves, continues in a new tab, and deletes everything', () => {
  const storage = fakeStorage(),
    first = createDeviceStore(() => storage);
  assert.equal(first.start('a'), true);
  assert.equal(first.update('b'), 'saved');
  first.stop();
  assert.equal(first.update('c'), 'off');
  const second = createDeviceStore(() => storage);
  assert.equal(second.remembering(), false);
  second.resume(second.read());
  assert.equal(second.update('d'), 'saved');
  assert.deepEqual([...storage.data], [[DEVICE_KEY, 'd']]);
  assert.equal(second.remove(), true);
  assert.equal(second.update('e'), 'off');
  assert.equal(storage.data.size, 0);
});

test('a tab never overwrites or brings back what another tab changed or deleted', () => {
  const storage = fakeStorage(),
    one = createDeviceStore(() => storage),
    two = createDeviceStore(() => storage);
  one.start('a');
  two.resume(two.read());
  assert.equal(two.update('b'), 'saved');
  assert.equal(one.update('c'), 'changed');
  assert.equal(one.remembering(), false);
  assert.equal(two.read(), 'b');
  one.remove();
  assert.equal(two.update('d'), 'changed');
  assert.equal(storage.data.size, 0);
});

test('full or blocked storage is reported and never breaks the app', () => {
  const storage = fakeStorage(),
    store = createDeviceStore(() => storage);
  store.start('a');
  storage.full = true;
  assert.equal(store.update('b'), 'failed');
  assert.equal(store.read(), 'a');
  storage.full = false;
  assert.equal(store.update('c'), 'saved');
  const blocked = createDeviceStore(() => {
    throw new Error('SecurityError');
  });
  assert.equal(blocked.available(), false);
  assert.equal(blocked.read(), null);
  assert.equal(blocked.start('a'), false);
  assert.equal(blocked.remembering(), false);
  assert.equal(blocked.remove(), false);
});

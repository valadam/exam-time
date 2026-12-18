import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blank, canSave, clear, load, save, storageKey } from '../public/js/store.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: (key) => { data.delete(key); },
  };
}

const refusing = {
  getItem() { throw new Error('blocked'); },
  setItem() { throw new Error('QuotaExceededError'); },
  removeItem() { throw new Error('blocked'); },
};

test('blank holds the defaults and cannot be changed', () => {
  assert.deepEqual(blank, {
    'module-code': '', 'module-title': '', 'exam-start': '', 'exam-end': '', password: '', 'colour-mode': 'default', theme: 'dark', 'password-shown': false,
  });
  assert.ok(Object.isFrozen(blank));
});

test('load gives the defaults when nothing is saved', () => {
  assert.deepEqual(load(memoryStorage()), blank);
});

test('save then load gives the same entries', () => {
  const storage = memoryStorage();
  const entries = { ...blank, 'exam-start': '09:30', 'exam-end': '11:00', password: 'Il1O0x', 'colour-mode': 'purple', theme: 'light' };
  assert.equal(save(storage, entries), true);
  assert.deepEqual(load(storage), entries);
});

test('load keeps only known fields with valid values', () => {
  const storage = memoryStorage({
    [storageKey]: JSON.stringify({ 'exam-start': '09:30', password: 2275, 'colour-mode': 'green', theme: 'sepia', extra: 'x' }),
  });
  assert.deepEqual(load(storage), { ...blank, 'exam-start': '09:30' });
});

test('load keeps the password shown / hidden choice, only as true or false', () => {
  assert.equal(load(memoryStorage({ [storageKey]: JSON.stringify({ 'password-shown': true }) }))['password-shown'], true);
  assert.equal(load(memoryStorage({ [storageKey]: JSON.stringify({ 'password-shown': 'yes' }) }))['password-shown'], false);
});

test('load falls back to the defaults on unreadable data', () => {
  for (const saved of ['{not json', 'null', '[1,2]', '"text"']) {
    assert.deepEqual(load(memoryStorage({ [storageKey]: saved })), blank, saved);
  }
});

test('load returns a copy, never blank itself', () => {
  const entries = load(memoryStorage());
  entries.password = 'changed';
  assert.equal(blank.password, '');
});

test('a missing or refusing storage never throws', () => {
  assert.deepEqual(load(null), blank);
  assert.deepEqual(load(refusing), blank);
  assert.equal(save(null, blank), false);
  assert.equal(save(refusing, blank), false);
  assert.doesNotThrow(() => clear(null));
  assert.doesNotThrow(() => clear(refusing));
});

test('clear removes the saved entries', () => {
  const storage = memoryStorage();
  save(storage, { ...blank, password: '2275' });
  clear(storage);
  assert.equal(storage.getItem(storageKey), null);
});

test('canSave tells whether the browser keeps data, and leaves nothing behind', () => {
  const storage = memoryStorage();
  assert.equal(canSave(storage), true);
  assert.equal(storage.data.size, 0);
  assert.equal(canSave(refusing), false);
  assert.equal(canSave(null), false);
});

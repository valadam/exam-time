import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blank, canSave, clear, fromEditForm, load, save, storageKey } from '../public/js/store.js';
import { endBeforeStartMessage, timeFormatMessage } from '../public/js/time.js';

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

const form = (values) => ({ 'module-code': '', 'module-title': '', 'exam-start': '', 'exam-end': '', password: '', ...values });

test('blank holds the defaults and cannot be changed', () => {
  assert.deepEqual(blank, {
    'module-code': '', 'module-title': '', 'exam-start': '', 'exam-end': '', password: '', 'colour-mode': 'default', theme: 'dark',
  });
  assert.ok(Object.isFrozen(blank));
});

test('fromEditForm normalises the times and trims the texts', () => {
  const result = fromEditForm(form({ 'module-code': ' M30235 ', 'module-title': '  Database Systems ', 'exam-start': '930', 'exam-end': '11.00', password: '  2275 ' }));
  assert.deepEqual(result, {
    entries: { 'module-code': 'M30235', 'module-title': 'Database Systems', 'exam-start': '09:30', 'exam-end': '11:00', password: '2275' },
  });
});

test('fromEditForm writes the module code in capitals', () => {
  for (const [typed, saved] of [['m1234', 'M1234'], [' a123 ', 'A123'], ['M30235', 'M30235']]) {
    const result = fromEditForm(form({ 'module-code': typed, 'exam-start': '09:30', 'exam-end': '11:00' }));
    assert.equal(result.entries['module-code'], saved, typed);
  }
});

test('fromEditForm starts every word of the module title with a capital and keeps the rest as typed', () => {
  for (const [typed, saved] of [['database systems', 'Database Systems'], [' advanced AI and IoT ', 'Advanced AI And IoT'], ['3D modelling', '3D Modelling'], ['real-time  systems', 'Real-time  Systems'], ['Database Systems', 'Database Systems']]) {
    const result = fromEditForm(form({ 'module-title': typed, 'exam-start': '09:30', 'exam-end': '11:00' }));
    assert.equal(result.entries['module-title'], saved, typed);
  }
});

test('fromEditForm keeps a field of spaces blank', () => {
  const result = fromEditForm(form({ 'module-title': '   ', 'exam-start': '09:30', 'exam-end': '11:00', password: '   ' }));
  assert.equal(result.entries['module-title'], '');
  assert.equal(result.entries.password, '');
});

test('fromEditForm returns the time messages', () => {
  assert.deepEqual(fromEditForm(form({ 'exam-end': '11:00' })), { error: timeFormatMessage });
  assert.deepEqual(fromEditForm(form({ 'exam-start': '11:00', 'exam-end': '09:30' })), { error: endBeforeStartMessage });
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

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEdit, catalogueFrom, messages } from '../public/js/edit.js';
import { blank } from '../public/js/store.js';

const catalogue = catalogueFrom([
  ['M21269', 'DATABASE PRINCIPLES'],
  ['M40095', 'DATA ENGINEERING AND AI'],
  ['M41923', 'PROJECT'],
  ['M41924', 'PROJECT'],
]);
const edit = (values, field, text) => applyEdit({ ...blank, ...values }, field, text, catalogue);

test('exam start: a lone hour, saved as HH:MM', () => {
  assert.deepEqual(edit({}, 'exam-start', '9'), { changes: { 'exam-start': '09:00' } });
});

test('exam start: a new start keeps the duration and moves the end', () => {
  assert.deepEqual(edit({ 'exam-start': '09:30', 'exam-end': '11:00' }, 'exam-start', '10'), { changes: { 'exam-start': '10:00', 'exam-end': '11:30' } });
});

test('exam start: refused when the kept duration would end after midnight', () => {
  assert.deepEqual(edit({ 'exam-start': '09:00', 'exam-end': '23:00' }, 'exam-start', '12'), { error: messages.midnight });
});

test('exam start: with only an end set, it must come before the end', () => {
  assert.deepEqual(edit({ 'exam-end': '11:00' }, 'exam-start', '12'), { error: messages.endBeforeStart });
  assert.deepEqual(edit({ 'exam-end': '11:00' }, 'exam-start', '10'), { changes: { 'exam-start': '10:00' } });
});

test('exam end: saved, changing the duration; refused before the start or when unreadable', () => {
  assert.deepEqual(edit({ 'exam-start': '09:30' }, 'exam-end', '11'), { changes: { 'exam-end': '11:00' } });
  assert.deepEqual(edit({ 'exam-start': '09:30' }, 'exam-end', '9'), { error: messages.endBeforeStart });
  assert.deepEqual(edit({ 'exam-start': '09:30' }, 'exam-end', 'x'), { error: messages.time });
});

test('duration: moves the end; needs a start; not past midnight; readable', () => {
  assert.deepEqual(edit({ 'exam-start': '09:30' }, 'duration', '2'), { changes: { 'exam-end': '11:30' } });
  assert.deepEqual(edit({ 'exam-start': '09:30' }, 'duration', '45'), { changes: { 'exam-end': '10:15' } });
  assert.deepEqual(edit({}, 'duration', '2'), { error: messages.startFirst });
  assert.deepEqual(edit({ 'exam-start': '22:00' }, 'duration', '3'), { error: messages.midnight });
  assert.deepEqual(edit({ 'exam-start': '09:30' }, 'duration', 'abc'), { error: messages.duration });
});

test('clearing a time removes it; clearing the duration removes the end', () => {
  assert.deepEqual(edit({ 'exam-start': '09:30' }, 'exam-start', '  '), { changes: { 'exam-start': '' } });
  assert.deepEqual(edit({ 'exam-end': '11:00' }, 'exam-end', ''), { changes: { 'exam-end': '' } });
  assert.deepEqual(edit({ 'exam-start': '09:30', 'exam-end': '11:00' }, 'duration', ''), { changes: { 'exam-end': '' } });
});

test('the messages', () => {
  assert.deepEqual(messages, {
    time: 'Enter a time as HH:MM, for example 09:30.',
    endBeforeStart: 'Exam end must be after exam start.',
    duration: 'Enter hours (2), minutes (45) or hours and minutes (1:30).',
    startFirst: 'Enter exam start first.',
    midnight: 'The exam would end after midnight.',
  });
});

test('module code: capitals, and a known code brings its title', () => {
  assert.deepEqual(edit({}, 'module-code', ' m21269 '), { changes: { 'module-code': 'M21269', 'module-title': 'DATABASE PRINCIPLES' } });
});

test('module code not in the catalogue: kept; a catalogue title of the previous code is cleared, a typed one kept', () => {
  assert.deepEqual(edit({ 'module-code': 'M40095', 'module-title': 'DATA ENGINEERING AND AI' }, 'module-code', 'm99999'), { changes: { 'module-code': 'M99999', 'module-title': '' } });
  assert.deepEqual(edit({ 'module-code': 'M99999', 'module-title': 'New Module' }, 'module-code', 'M99998'), { changes: { 'module-code': 'M99998' } });
});

test('module title: a title of one module brings its code, in the catalogue wording', () => {
  assert.deepEqual(edit({}, 'module-title', 'database principles'), { changes: { 'module-title': 'DATABASE PRINCIPLES', 'module-code': 'M21269' } });
});

test('module title: a shared or unknown title is kept as typed, each word capitalised, code untouched', () => {
  assert.deepEqual(edit({ 'module-code': 'M41923' }, 'module-title', 'project'), { changes: { 'module-title': 'Project' } });
  assert.deepEqual(edit({}, 'module-title', '  advanced AI and IoT '), { changes: { 'module-title': 'Advanced AI And IoT' } });
});

test('password: trimmed; spaces only make it blank', () => {
  assert.deepEqual(edit({}, 'password', '  2275 '), { changes: { password: '2275' } });
  assert.deepEqual(edit({}, 'password', '   '), { changes: { password: '' } });
});

test('catalogueFrom: codes to titles, and titles (any case) to their codes', () => {
  assert.equal(catalogue.codeTitles.get('M40095'), 'DATA ENGINEERING AND AI');
  assert.deepEqual(catalogue.titleCodes.get('PROJECT'), ['M41923', 'M41924']);
});

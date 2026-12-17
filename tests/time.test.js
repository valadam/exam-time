import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  clockText,
  dateText,
  durationBetween,
  durationText,
  endBeforeStartMessage,
  formatTime,
  parseTime,
  readExamTimes,
  timeFormatMessage,
} from '../public/js/time.js';

test('parseTime reads the forms a lecturer types', () => {
  assert.equal(parseTime('09:30'), 570);
  assert.equal(parseTime('9:30'), 570);
  assert.equal(parseTime('0930'), 570);
  assert.equal(parseTime('930'), 570);
  assert.equal(parseTime('9.30'), 570);
  assert.equal(parseTime(' 14:05 '), 845);
  assert.equal(parseTime('23:59'), 1439);
});

test('parseTime reads midnight as 0, not as missing', () => {
  assert.equal(parseTime('00:00'), 0);
  assert.equal(parseTime('0000'), 0);
});

test('parseTime rejects anything else', () => {
  for (const text of ['', '   ', '24:00', '25:00', '9:60', '9:5', '9 30', '9-30', '9:30am', '09:30:00', '12345', 'abc']) {
    assert.equal(parseTime(text), null, text);
  }
});

test('formatTime writes HH:MM', () => {
  assert.equal(formatTime(570), '09:30');
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(1439), '23:59');
});

test('durationText uses words', () => {
  assert.equal(durationText(1), '1 minute');
  assert.equal(durationText(45), '45 minutes');
  assert.equal(durationText(60), '1 hour');
  assert.equal(durationText(61), '1 hour 1 minute');
  assert.equal(durationText(90), '1 hour 30 minutes');
  assert.equal(durationText(120), '2 hours');
});

test('durationBetween is empty until both times are valid', () => {
  assert.equal(durationBetween('09:30', '11:00'), '1 hour 30 minutes');
  assert.equal(durationBetween('00:00', '01:30'), '1 hour 30 minutes');
  assert.equal(durationBetween('', '11:00'), '');
  assert.equal(durationBetween('09:30', ''), '');
  assert.equal(durationBetween('11:00', '09:30'), '');
  assert.equal(durationBetween('99:99', '11:00'), '');
});

test('readExamTimes normalises both times', () => {
  assert.deepEqual(readExamTimes('9.30', '1100'), { start: '09:30', end: '11:00' });
  assert.deepEqual(readExamTimes('00:00', '01:30'), { start: '00:00', end: '01:30' });
});

test('readExamTimes asks for HH:MM when a time is missing or unreadable', () => {
  assert.equal(timeFormatMessage, 'Enter exam start and exam end as HH:MM, for example 09:30.');
  assert.deepEqual(readExamTimes('', '11:00'), { error: timeFormatMessage });
  assert.deepEqual(readExamTimes('09:30', ''), { error: timeFormatMessage });
  assert.deepEqual(readExamTimes('9 30', '11:00'), { error: timeFormatMessage });
});

test('readExamTimes refuses an end not after the start', () => {
  assert.equal(endBeforeStartMessage, 'Exam end must be after exam start.');
  assert.deepEqual(readExamTimes('11:00', '09:30'), { error: endBeforeStartMessage });
  assert.deepEqual(readExamTimes('09:30', '09:30'), { error: endBeforeStartMessage });
});

test('clockText is 24-hour HH:MM:SS', () => {
  assert.equal(clockText(new Date(2026, 11, 16, 10, 33, 31)), '10:33:31');
  assert.equal(clockText(new Date(2026, 11, 16, 0, 5, 9)), '00:05:09');
  assert.equal(clockText(new Date(2026, 11, 16, 23, 59, 59)), '23:59:59');
});

test('dateText is the UK long form with a comma after the day', () => {
  assert.equal(dateText(new Date(2026, 11, 17, 9, 0)), 'Thursday, 17 December 2026');
  assert.equal(dateText(new Date(2027, 0, 1, 0, 0)), 'Friday, 1 January 2027');
});

import { formatTime, parseDuration, parseTime } from './time.js';

// The rules for a value edited on the page: what is saved, what else changes with it, or the message to show.

export const messages = {
  time: 'Enter a time as HH:MM, for example 09:30.',
  endBeforeStart: 'Exam end must be after exam start.',
  duration: 'Enter hours (2), minutes (45) or hours and minutes (1:30).',
  startFirst: 'Enter exam start first.',
  midnight: 'The exam would end after midnight.',
};

const lastMinute = 1439;
const minutesOf = (time) => (time ? parseTime(time) : null);
const capitaliseWords = (text) => text.replace(/(^|\s)(\S)/g, (match, space, letter) => space + letter.toUpperCase());

export function catalogueFrom(rows) {
  const codeTitles = new Map(rows);
  const titleCodes = new Map();
  for (const [code, title] of rows) {
    const key = title.toUpperCase();
    titleCodes.set(key, [...(titleCodes.get(key) ?? []), code]);
  }
  return { codeTitles, titleCodes };
}

// Start, end and duration recalculate each other: a new start keeps the duration, a new end or duration moves the other.
// Only start and end are saved; the duration is worked out from them.
function editTimes(entries, field, text) {
  const start = minutesOf(entries['exam-start']);
  const end = minutesOf(entries['exam-end']);
  const length = start !== null && end !== null ? end - start : null;
  if (!text) return { changes: { [field === 'duration' ? 'exam-end' : field]: '' } };
  if (field === 'exam-start') {
    const value = parseTime(text);
    if (value === null) return { error: messages.time };
    if (length !== null) {
      return value + length > lastMinute ? { error: messages.midnight } : { changes: { 'exam-start': formatTime(value), 'exam-end': formatTime(value + length) } };
    }
    if (end !== null && end <= value) return { error: messages.endBeforeStart };
    return { changes: { 'exam-start': formatTime(value) } };
  }
  if (field === 'exam-end') {
    const value = parseTime(text);
    if (value === null) return { error: messages.time };
    if (start !== null && value <= start) return { error: messages.endBeforeStart };
    return { changes: { 'exam-end': formatTime(value) } };
  }
  const value = parseDuration(text);
  if (value === null) return { error: messages.duration };
  if (start === null) return { error: messages.startFirst };
  if (start + value > lastMinute) return { error: messages.midnight };
  return { changes: { 'exam-end': formatTime(start + value) } };
}

function editModule(entries, field, text, { codeTitles, titleCodes }) {
  if (field === 'module-code') {
    const code = text.toUpperCase();
    if (codeTitles.has(code)) return { changes: { 'module-code': code, 'module-title': codeTitles.get(code) } };
    // A code not in the catalogue is kept (a module added after the yearly update), its title typed by hand; a title the
    // catalogue gave the previous code is cleared, so it never shows next to the wrong code.
    const catalogueTitle = entries['module-title'] !== '' && entries['module-title'] === codeTitles.get(entries['module-code']);
    return { changes: { 'module-code': code, ...(catalogueTitle ? { 'module-title': '' } : {}) } };
  }
  const codes = titleCodes.get(text.toUpperCase());
  if (codes?.length === 1) return { changes: { 'module-title': codeTitles.get(codes[0]), 'module-code': codes[0] } };
  return { changes: { 'module-title': capitaliseWords(text) } };
}

export function applyEdit(entries, field, typed, catalogue) {
  const text = typed.trim();
  if (field === 'password') return { changes: { password: text } };
  if (field.startsWith('module-')) return editModule(entries, field, text, catalogue);
  return editTimes(entries, field, text);
}

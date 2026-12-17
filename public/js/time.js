// Time rules: what a lecturer may type for exam start and end, the duration, and the clock and date text.

const clockFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const timeFormatMessage = 'Enter exam start and exam end as HH:MM, for example 09:30.';
export const endBeforeStartMessage = 'Exam end must be after exam start.';

// Minutes after midnight for "9:30", "09:30", "930", "0930" or "9.30"; null for anything else.
export function parseTime(text) {
  const match = /^([01]?\d|2[0-3])[:.]?([0-5]\d)$/.exec(text.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function formatTime(minutes) {
  const pad = (number) => String(number).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function durationText(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [];
  if (hours) parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
  if (rest) parts.push(`${rest} ${rest === 1 ? 'minute' : 'minutes'}`);
  return parts.join(' ');
}

export function durationBetween(start, end) {
  const from = parseTime(start);
  const to = parseTime(end);
  return from === null || to === null || to <= from ? '' : durationText(to - from);
}

export function readExamTimes(startText, endText) {
  const start = parseTime(startText);
  const end = parseTime(endText);
  if (start === null || end === null) return { error: timeFormatMessage };
  if (end <= start) return { error: endBeforeStartMessage };
  return { start: formatTime(start), end: formatTime(end) };
}

export function clockText(date) {
  return clockFormat.format(date);
}

export function dateText(date) {
  return dateFormat.format(date);
}

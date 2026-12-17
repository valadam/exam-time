import { readExamTimes } from './time.js';

// The entries: their shape, reading them from the Edit form, and keeping them in localStorage until Clear.

export const storageKey = 'exam-time';
const colourModes = ['default', 'blue', 'purple', 'high-contrast'];
const themes = ['dark', 'light'];
const textFields = ['module-code', 'module-title', 'exam-start', 'exam-end', 'password'];

export const blank = Object.freeze({
  'module-code': '',
  'module-title': '',
  'exam-start': '',
  'exam-end': '',
  password: '',
  'colour-mode': 'default',
  theme: 'dark',
});

export function fromEditForm(values) {
  const times = readExamTimes(values['exam-start'], values['exam-end']);
  if (times.error) return times;
  return {
    entries: {
      'module-code': values['module-code'].trim().toUpperCase(),
      // Only first letters change, so acronyms typed in capitals (AI, IoT) stay as they are.
      'module-title': values['module-title'].trim().replace(/(^|\s)(\S)/g, (match, space, letter) => space + letter.toUpperCase()),
      'exam-start': times.start,
      'exam-end': times.end,
      password: values.password.trim(),
    },
  };
}

// Storage can be missing, blocked or full, and what was saved can be anything: every access is guarded, and only
// the known fields come back (texts only if they are strings, colour and theme only from their lists).
export function load(storage) {
  let saved;
  try {
    saved = JSON.parse(storage.getItem(storageKey));
  } catch {
    return { ...blank };
  }
  const entries = { ...blank };
  if (typeof saved !== 'object' || saved === null) return entries;
  for (const name of textFields) {
    if (typeof saved[name] === 'string') entries[name] = saved[name];
  }
  if (colourModes.includes(saved['colour-mode'])) entries['colour-mode'] = saved['colour-mode'];
  if (themes.includes(saved.theme)) entries.theme = saved.theme;
  return entries;
}

export function save(storage, entries) {
  try {
    storage.setItem(storageKey, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function clear(storage) {
  try {
    storage.removeItem(storageKey);
  } catch {
    // Nothing could have been saved, so there is nothing to remove.
  }
}

export function canSave(storage) {
  const probe = `${storageKey}-check`;
  try {
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

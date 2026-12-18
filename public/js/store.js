// The entries: their shape, and keeping them in localStorage until Clear.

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
  'password-shown': false,
});

// Storage can be missing, blocked or full, and what was saved can be anything: every access is guarded, and only
// the known fields come back (texts only if they are strings, colour and theme only from their lists, the password
// choice only as true or false).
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
  if (typeof saved['password-shown'] === 'boolean') entries['password-shown'] = saved['password-shown'];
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

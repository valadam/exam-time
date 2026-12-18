import { clockText, dateText, durationBetween, formatTime, parseTime } from './time.js';
import { applyEdit, catalogueFrom } from './edit.js';
import { blank, canSave, clear, load, save } from './store.js';

const root = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const clearDialog = $('#clear-dialog');
const colourNames = { default: 'Default', blue: 'Blue', purple: 'Purple', 'high-contrast': 'High Contrast' };
// Reading window.localStorage itself throws when the browser blocks storage for the site.
function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const storage = browserStorage();
let entries = load(storage);
let saving = canSave(storage);
let modules = [];
let catalogue = catalogueFrom(modules);

function update(changes) {
  entries = { ...entries, ...changes };
  saving = save(storage, entries);
  render();
}

const minutesOf = (time) => (time ? parseTime(time) : null);

function render() {
  root.dataset.theme = entries.theme;
  root.dataset.colour = entries['colour-mode'];
  root.dataset.password = entries['password-shown'] ? 'shown' : 'hidden';
  const shown = { ...entries, duration: durationBetween(entries['exam-start'], entries['exam-end']) };
  for (const input of document.querySelectorAll('[data-field]')) {
    if (input === document.activeElement || input.getAttribute('aria-invalid') === 'true') continue;
    input.value = shown[input.dataset.field];
    input.toggleAttribute('data-empty', input.value === '');
  }
  $('#password').closest('dd').style.setProperty('--chars', Math.max($('#password').value.length, 4));
  for (const item of document.querySelectorAll('[data-colour-choice]')) {
    item.setAttribute('aria-pressed', String(item.dataset.colourChoice === entries['colour-mode']));
  }
  for (const item of document.querySelectorAll('[data-theme-choice]')) {
    item.setAttribute('aria-pressed', String(item.dataset.themeChoice === entries.theme));
  }
  $('[data-colour-name]').textContent = colourNames[entries['colour-mode']];
  $('[data-theme-name]').textContent = entries.theme === 'dark' ? 'Dark' : 'Light';
  const eye = $('[data-action="toggle-password"]');
  const eyeLabel = entries['password-shown'] ? 'Hide password' : 'Show password';
  eye.setAttribute('aria-pressed', String(entries['password-shown']));
  eye.setAttribute('aria-label', eyeLabel);
  eye.title = eyeLabel;
  $('[data-storage-note]').hidden = saving;
}

function showError(input, text) {
  const message = input.getAttribute('aria-describedby') && document.getElementById(input.getAttribute('aria-describedby'));
  if (message) message.textContent = text;
  if (text) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

function commit(input) {
  const result = applyEdit(entries, input.dataset.field, input.value, catalogue);
  showError(input, result.error ?? '');
  if (result.changes) update(result.changes);
}

async function loadModules() {
  modules = await fetch('data/modules.json').then((response) => response.json());
  catalogue = catalogueFrom(modules);
}

// Our own suggestion list (a combobox): the browser's own list closes when the page adds the "M", mixes in its form
// history and cannot be checked. Codes match from the start, titles by every typed word; 8 at most.
const suggestions = $('#module-suggestions');
let suggestionFor = null;
let activeIndex = -1;

function matches(input) {
  const typed = input.value.trim().toUpperCase();
  if (!typed) return [];
  if (input.dataset.field === 'module-code') return modules.filter(([code]) => code.startsWith(typed)).slice(0, 8);
  const words = typed.split(/\s+/);
  return modules.filter(([, title]) => words.every((word) => title.toUpperCase().includes(word))).slice(0, 8);
}

function showSuggestions(input) {
  const found = matches(input);
  suggestions.replaceChildren(...found.map(([code, title], index) => {
    const item = document.createElement('li');
    item.id = `module-suggestion-${index}`;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', 'false');
    item.dataset.code = code;
    const codePart = document.createElement('span');
    codePart.className = 'suggestion-code';
    codePart.textContent = code;
    const titlePart = document.createElement('span');
    titlePart.className = 'suggestion-title';
    titlePart.textContent = title;
    item.append(codePart, titlePart);
    return item;
  }));
  suggestionFor = found.length ? input : null;
  activeIndex = -1;
  suggestions.hidden = !found.length;
  for (const field of document.querySelectorAll('[role="combobox"]')) {
    field.setAttribute('aria-expanded', String(field === suggestionFor));
    field.removeAttribute('aria-activedescendant');
  }
}

function hideSuggestions() {
  suggestions.hidden = true;
  suggestionFor = null;
  for (const field of document.querySelectorAll('[role="combobox"]')) {
    field.setAttribute('aria-expanded', 'false');
    field.removeAttribute('aria-activedescendant');
  }
}

function moveActive(step) {
  const items = [...suggestions.children];
  if (!items.length) return;
  activeIndex = (activeIndex + step + items.length) % items.length;
  items.forEach((item, index) => item.setAttribute('aria-selected', String(index === activeIndex)));
  suggestionFor.setAttribute('aria-activedescendant', items[activeIndex].id);
}

function pick(code) {
  const codeInput = $('[data-field="module-code"]');
  codeInput.value = code;
  showError(codeInput, '');
  update({ 'module-code': code, 'module-title': catalogue.codeTitles.get(code) });
  for (const field of document.querySelectorAll('[data-field^="module-"]')) {
    field.value = entries[field.dataset.field];
    field.toggleAttribute('data-empty', field.value === '');
  }
  hideSuggestions();
}

suggestions.addEventListener('mousedown', (event) => {
  const item = event.target.closest('[role="option"]');
  if (!item) return;
  event.preventDefault();
  pick(item.dataset.code);
});

function tick() {
  const now = new Date();
  $('[data-clock]').textContent = clockText(now);
  $('[data-date]').textContent = dateText(now);
  setTimeout(tick, 1000 - (Date.now() % 1000));
}

let idleTimer;
function wake() {
  root.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (document.querySelector('dialog[open], :popover-open') || document.activeElement.matches('[data-field]')) return;
    root.classList.add('idle');
    if (document.activeElement.closest('.controls, .eye')) document.activeElement.blur();
  }, 3000);
}

async function keepScreenOn() {
  if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
  try {
    await navigator.wakeLock.request('screen');
  } catch {
    // Refused (power saving, policy): the page works without it.
  }
}

for (const input of document.querySelectorAll('[data-field]')) {
  input.addEventListener('focus', () => {
    if (input.dataset.field === 'duration') {
      const start = minutesOf(entries['exam-start']);
      const end = minutesOf(entries['exam-end']);
      if (start !== null && end !== null && input.getAttribute('aria-invalid') !== 'true') input.value = formatTime(end - start).replace(/^0/, '');
    }
    input.select();
  });
  input.addEventListener('input', (event) => {
    // Module codes are "M" and five digits: two typed digits get their "M" (one digit could start a medical code,
    // "5MBBS201"), and a code that matches a module fills in its title at once.
    if (input.dataset.field === 'module-code') {
      if (/^\d{2,}$/.test(input.value)) input.value = `M${input.value}`;
      if (catalogue.codeTitles.has(input.value.toUpperCase())) commit(input);
    }
    if (input.dataset.field.startsWith('module-')) showSuggestions(input);
    input.toggleAttribute('data-empty', input.value === '');
    if (input.dataset.field === 'password') input.closest('dd').style.setProperty('--chars', Math.max(input.value.length, 4));
  });
  input.addEventListener('keydown', (event) => {
    if (suggestionFor === input && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      moveActive(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (suggestionFor === input && event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      pick(suggestions.children[activeIndex].dataset.code);
      return;
    }
    if (suggestionFor === input && event.key === 'Escape') {
      hideSuggestions();
      return;
    }
    if (event.key === 'Enter') input.blur();
    if (event.key === 'Escape') {
      input.dataset.reverting = 'true';
      showError(input, '');
      input.blur();
    }
  });
  input.addEventListener('blur', () => {
    if (suggestionFor === input) hideSuggestions();
    if (input.dataset.reverting) {
      delete input.dataset.reverting;
      render();
      return;
    }
    commit(input);
  });
}

$('[data-action="toggle-password"]').addEventListener('click', () => update({ 'password-shown': !entries['password-shown'] }));
for (const item of document.querySelectorAll('[data-colour-choice]')) {
  item.addEventListener('click', () => update({ 'colour-mode': item.dataset.colourChoice }));
}
for (const item of document.querySelectorAll('[data-theme-choice]')) {
  item.addEventListener('click', () => update({ theme: item.dataset.themeChoice }));
}
$('[data-action="fullscreen"]').addEventListener('click', () => {
  const change = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen();
  change.catch(() => {
    $('[data-controls-message]').textContent = 'Full screen is not available on this PC.';
    setTimeout(() => { $('[data-controls-message]').textContent = ''; }, 6000);
  });
});
document.addEventListener('fullscreenchange', () => {
  const label = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  $('[data-action="fullscreen"]').setAttribute('aria-label', label);
  $('[data-action="fullscreen"]').title = label;
});
$('[data-action="clear"]').addEventListener('click', () => {
  $('#menu').hidePopover();
  clearDialog.returnValue = '';
  clearDialog.showModal();
});
clearDialog.addEventListener('close', () => {
  if (clearDialog.returnValue !== 'clear') return;
  clear(storage);
  entries = { ...blank };
  for (const input of document.querySelectorAll('[data-field]')) showError(input, '');
  render();
});
for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}
for (const type of ['mousemove', 'mousedown', 'keydown', 'focusin']) document.addEventListener(type, wake);
document.addEventListener('visibilitychange', keepScreenOn);

render();
tick();
wake();
keepScreenOn();
loadModules();

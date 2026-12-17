import { clockText, dateText, durationBetween } from './time.js';
import { blank, canSave, clear, fromEditForm, load, save } from './store.js';

const root = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const editDialog = $('#edit-dialog');
const editForm = $('#edit-form');
const clearDialog = $('#clear-dialog');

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

function update(changes) {
  entries = { ...entries, ...changes };
  saving = save(storage, entries);
  render();
}

function render() {
  root.dataset.theme = entries.theme;
  root.dataset.colour = entries['colour-mode'];
  const shown = { ...entries, duration: durationBetween(entries['exam-start'], entries['exam-end']) };
  for (const element of document.querySelectorAll('[data-value]')) {
    const text = shown[element.dataset.value];
    element.textContent = text;
    element.toggleAttribute('data-empty', text === '');
  }
  $('[data-value="password"]').style.setProperty('--chars', Math.max(entries.password.length, 4));
  // An empty heading is an accessibility error: the module heading is hidden until a module is entered.
  $('.module').hidden = !entries['module-code'] && !entries['module-title'];
  for (const item of document.querySelectorAll('[data-colour-choice]')) {
    item.setAttribute('aria-pressed', String(item.dataset.colourChoice === entries['colour-mode']));
  }
}

function tick() {
  const now = new Date();
  $('[data-clock]').textContent = clockText(now);
  $('[data-date]').textContent = dateText(now);
  setTimeout(tick, 1000 - (Date.now() % 1000));
}

function openEdit() {
  for (const input of editForm.querySelectorAll('input')) input.value = entries[input.name];
  $('[data-error]').textContent = '';
  $('[data-storage-note]').hidden = saving;
  editDialog.showModal();
  const timesSet = entries['exam-start'] && entries['exam-end'];
  (timesSet ? editForm.elements.password : editForm.querySelector('input')).focus();
}

function saveEdit(event) {
  const result = fromEditForm(Object.fromEntries(new FormData(editForm)));
  if (result.error) {
    event.preventDefault();
    $('[data-error]').textContent = result.error;
    return;
  }
  update(result.entries);
}

let idleTimer;
function wake() {
  root.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (document.querySelector('dialog[open], :popover-open')) return;
    root.classList.add('idle');
    // A hidden button keeping focus would act on Enter without being seen.
    if (document.activeElement.closest('.controls')) document.activeElement.blur();
  }, 3000);
}

async function keepScreenOn() {
  if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
  try {
    await navigator.wakeLock.request('screen');
  } catch {
    // Refused (power saving, policy): the page works without it, and the projector shows no message.
  }
}

$('[data-action="edit"]').addEventListener('click', openEdit);
editForm.addEventListener('submit', saveEdit);
$('[data-action="theme"]').addEventListener('click', () => update({ theme: entries.theme === 'dark' ? 'light' : 'dark' }));
$('[data-action="fullscreen"]').addEventListener('click', () => {
  const change = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen();
  change.catch(() => {
    $('[data-controls-message]').textContent = 'Full screen is not available on this PC.';
    setTimeout(() => { $('[data-controls-message]').textContent = ''; }, 6000);
  });
});
document.addEventListener('fullscreenchange', () => {
  $('[data-fullscreen-label]').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
});
// A dialog keeps its last result until it is set again: start each Clear empty, so only the Clear button clears.
$('[data-action="clear"]').addEventListener('click', () => {
  clearDialog.returnValue = '';
  clearDialog.showModal();
});
clearDialog.addEventListener('close', () => {
  if (clearDialog.returnValue !== 'clear') return;
  clear(storage);
  entries = { ...blank };
  render();
});
for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}
for (const item of document.querySelectorAll('[data-colour-choice]')) {
  item.addEventListener('click', () => {
    update({ 'colour-mode': item.dataset.colourChoice });
    $('#colour-menu').hidePopover();
  });
}
for (const type of ['mousemove', 'mousedown', 'keydown', 'focusin']) document.addEventListener(type, wake);
document.addEventListener('visibilitychange', keepScreenOn);

render();
tick();
wake();
keepScreenOn();

import { clockText, dateText, durationBetween } from './time.js';
import { load } from './store.js';

const root = document.documentElement;
const $ = (selector) => document.querySelector(selector);

// Reading window.localStorage itself throws when the browser blocks storage for the site.
function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const entries = load(browserStorage());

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
}

function tick() {
  const now = new Date();
  $('[data-clock]').textContent = clockText(now);
  $('[data-date]').textContent = dateText(now);
  setTimeout(tick, 1000 - (Date.now() % 1000));
}

render();
tick();

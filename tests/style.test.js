import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('colours are written only as custom properties', () => {
  const css = readFileSync(new URL('../public/css/style.css', import.meta.url), 'utf8');
  const literals = css.split('\n').filter((line) => /#[0-9a-f]{3,8}\b|rgba?\(/i.test(line) && !/^\s*--[\w-]+:/.test(line));
  assert.deepEqual(literals, []);
});

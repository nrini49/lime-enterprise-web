/**
 * Noal (2026-12-04): Rosie comes with Harbor Heavy, not Harbor Light.
 * Harbor Light remains a standalone indicator pack; this only guards
 * copy that says what Rosie includes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const ROSIE_INCLUDES_LIGHT = [
  /Rosie includes Harbor Light/i,
  /Rosie then includes Harbor Light/i,
  /Harbor Light is included with Rosie/i,
  /Harbor Light comes with Rosie/i,
  /which includes Harbor Light/i,
];

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'tests') continue;
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (/\.(html|json|mjs|md)$/.test(name)) acc.push(p);
  }
  return acc;
}

test('Rosie copy names LIME Harbor Master and no retired indicator packs', () => {
  const hits = [];
  for (const file of walk(root)) {
    const text = readFileSync(file, 'utf8');
    for (const re of ROSIE_INCLUDES_LIGHT) {
      if (re.test(text)) hits.push(`${path.relative(root, file)} matches ${re}`);
    }
  }
  assert.deepEqual(hits, []);

  const indicators = readFileSync(path.join(root, 'indicators/index.html'), 'utf8');
  const help = readFileSync(path.join(root, 'help/index.html'), 'utf8');
  const thanks = readFileSync(path.join(root, 'buy-keelwise-trading/thank-you/index.html'), 'utf8');
  const offer = readFileSync(path.join(root, 'data/indicators-offer.json'), 'utf8');
  assert.match(indicators, /The Keelwise Trading server includes LIME Harbor Master/);
  assert.match(indicators, /The Keelwise Trading server then includes LIME Harbor Master/);
  assert.match(help, /LIME Harbor Master comes with the Keelwise Trading server/);
  assert.match(thanks, /LIME Harbor Master is included/);
  assert.match(offer, /LIME Harbor Master is included with it/);
  assert.doesNotMatch(indicators, /Rosie includes Harbor Light/);
  assert.doesNotMatch(help, /Harbor Light comes with Rosie/);
  assert.doesNotMatch(thanks, /Harbor Light is included/);
});

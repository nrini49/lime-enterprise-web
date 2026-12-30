import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function walk(dir = '') {
  return readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.name.startsWith('.') || e.name === 'node_modules' || ['tests', 'dist', 'shots'].includes(rel)) return [];
    if (e.isDirectory()) return walk(rel);
    return e.isFile() ? [rel] : [];
  });
}

test('every contact form offers current topics and retains Turnstile and the honeypot', () => {
  let forms = 0;
  for (const file of walk()) {
    if (!/\.(html|json|js|mjs|md)$/.test(file)) continue;
    const text = readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(text, /Harbor[ _-]*(Light|Heavy)/i, file + ' contains a retired indicator name');
    if (!file.endsWith('.html')) continue;
    const $ = cheerio.load(text);
    $('form[data-contact-form]').each((_, el) => {
      forms++;
      const f = $(el);
      const options = f.find('select[name="pack"] option').toArray().map((o) => [$(o).attr('value'), $(o).text()]);
      assert.deepEqual(options, [
        ['', 'Please choose'],
        ['lime-harbor-master', 'LIME Harbor Master'],
        ['rosie', 'The Keelwise Trading server'],
        ['question', 'A question'],
      ], file);
      assert.equal(f.find('.cf-turnstile[data-sitekey="0x4AAAAAAHJjZKfTmLgRHVx5"]').length, 1, file);
      assert.equal(f.find('input[name="website"]').length, 1, file);
      assert.ok(text.includes('challenges.cloudflare.com/turnstile/'), file);
    });
  }
  assert.ok(forms > 0);
});

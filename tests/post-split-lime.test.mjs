/**
 * After the 2026-12-04 split, limesignalworks.com is its own LIME site.
 * It must not claim to carry the same pages as keelwisetrading.com, and the
 * Meet Harbor Now video card on Harbor Now must not say Keelwise Trading.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAME_PAGES = /carry the same pages|flagship behind them|same pages, and/i;
const KEELWISE_POSTER_SHA256 =
  '44913d9040562a56dccded66c68d7ca065b89186dcff45b5b6866bc4d40e3b6b';

function walkHtml(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'tests') continue;
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walkHtml(p, acc);
    else if (name.endsWith('.html')) acc.push(p);
  }
  return acc;
}

function pngText(buf) {
  const out = {};
  let i = 8;
  while (i + 8 <= buf.length) {
    const len = buf.readUInt32BE(i);
    const type = buf.subarray(i + 4, i + 8).toString('ascii');
    const data = buf.subarray(i + 8, i + 8 + len);
    if (type === 'tEXt') {
      const z = data.indexOf(0);
      if (z >= 0) out[data.subarray(0, z).toString('latin1')] = data.subarray(z + 1).toString('utf8');
    }
    if (type === 'IEND') break;
    i += 12 + len;
  }
  return out;
}

test('LIME pages do not say they carry the same pages as keelwisetrading.com', () => {
  const files = walkHtml(root);
  assert.ok(files.some((f) => f.endsWith('/blog/index.html')), 'blog is in the walk');
  for (const file of files) {
    const html = readFileSync(file, 'utf8');
    const rel = path.relative(root, file);
    assert.doesNotMatch(html, SAME_PAGES, `${rel} has no same-pages wording`);
    const $ = cheerio.load(html);
    assert.equal($('footer .foot__twin').length, 0, `${rel} has no twin-site footer line`);
  }
  for (const rel of ['src/template.html', 'src/harbor.mjs']) {
    const text = readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(text, SAME_PAGES, `${rel} has no same-pages wording`);
    assert.doesNotMatch(text, /foot__twin/, `${rel} has no twin-site footer markup`);
  }
});

test('Harbor Now video card on LIME keeps the LIME poster and the in-house note', () => {
  const $ = cheerio.load(readFileSync(path.join(root, 'harbor-now/index.html'), 'utf8'));
  const card = $('[data-meet-harbor-now]');
  assert.equal(card.length, 1, 'one Meet Harbor Now card on Harbor Now');
  assert.equal(
    card.find('.page-video__note').text().replace(/\s+/g, ' ').trim(),
    'In-house we often refer to the Harbor Keelwise Trading server as Rosie for brevity.',
  );
  const withoutNote = card.clone();
  withoutNote.find('.page-video__note').remove();
  assert.doesNotMatch(withoutNote.text(), /Keelwise Trading/);

  const posterRels = [
    'assets/img/video/meet-harbor-now-poster.png',
    'harbor-now/meet-harbor-now-poster.png',
  ];
  for (const rel of posterRels) {
    const buf = readFileSync(path.join(root, rel));
    const sha = createHash('sha256').update(buf).digest('hex');
    assert.notEqual(sha, KEELWISE_POSTER_SHA256, `${rel} is not the Keelwise title card`);
    const meta = pngText(buf);
    assert.equal(meta.Brand, 'LIME Signalworks', `${rel} poster brand is LIME Signalworks`);
    assert.notEqual(meta.Brand, 'Keelwise Trading');
  }
});

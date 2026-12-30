import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const root = process.cwd();
const line = 'Keelwise Trading, a product of LIME Signalworks Enterprise';
function* html(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'dist', 'screenshots'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* html(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

test('Keelwise Trading headers and footers carry the product line', () => {
  let count = 0;
  for (const file of html(root)) {
    const s = readFileSync(file, 'utf8');
    if (!s.includes('brand__name') && !s.includes('<footer')) continue;
    const $ = cheerio.load(s);
    const units = $('.brand__unit');
    if (units.length) {
      count++;
      assert.equal(units.text(), line, path.relative(root, file));
      assert.equal($('footer .foot__grid > div > .label:first-child').text(), line, path.relative(root, file));
    }
    $.root().find('script,style').remove();
    assert.ok(!$('header, footer').text().includes('LIME Enterprise'), path.relative(root, file));
  }
  assert.ok(count > 0);
});

test('Keelwise Trading brand rules preserve the product line', () => {
  const brand = JSON.parse(readFileSync(path.join(root, 'brands/keelwise.json'), 'utf8'));
  assert.equal(brand.productLine, line);
  assert.ok(brand.protect.includes(line));
  const footer = brand.rules.find(([p]) => p === 'LIME Signalworks LLC · LIME Enterprise');
  const header = brand.rules.find(([p]) => p.includes('brand__unit'));
  assert.equal(footer[1], '{{PRODUCT_LINE}}');
  assert.ok(header[1].includes('{{PRODUCT_LINE}}'));
});

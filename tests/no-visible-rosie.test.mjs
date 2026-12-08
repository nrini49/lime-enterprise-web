import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

// 2026-12-07 (Noal): "Rosie" is an internal-use name, not for the website. On the site pages the
// visible name is "the Keelwise Trading server". Only Noal's own verbatim sentences keep "Rosie":
//   1. the welcome banner, 2. the footer flagship line, 3. the in-house video line, 4. the signed
//   sleep quote. Blog posts, Harbor Now and /products/ are handled separately (not checked here).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_TOP = new Set(['blog', 'harbor-now', 'products', 'node_modules', 'src', 'assets', 'data', 'tests', 'scripts', 'docs', 'brands', 'comments-api', 'contact-api', '.git']);

const ALLOWED = [
  'Welcome to Rosie Keelwise Trading, our automated trading operator from LIME Signalworks, who never blinks.',
  'Rosie Keelwise Trading is the flagship product of LIME Signalworks, LLC.',
  'In-house we often refer to the Harbor Keelwise Trading server as Rosie for brevity.',
  "I sleep like a baby now, and not only because I found the right device. I know Rosie is on watch, with my stops already in place. I know what's protecting me while I rest.",
];

// The two sample-data demo pages mirror the Operator Workstation screen. ROSIE there is the name
// printed on the workstation's own POWER / ROSIE / ROUTE switches, so those labels stay.
const DEMO_CONTROL_LABELS = [
  /ROSIE: (ON|OFF)/g,
  /POWER, ROSIE and (ROUTE|the route)/g,
  /POWER \/ ROSIE \/ ROUTE/g,
  /Power → Rosie → Arm/g,
  /POWER on, ROSIE on/g,
  /^ROSIE$/g,
];

function htmlFiles(dir, top = true) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (top && SKIP_TOP.has(name)) continue;
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) out.push(...htmlFiles(p, false));
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

const squash = (s) => s.replace(/\s+/g, ' ').trim();

function visibleStrings($) {
  const out = [];
  const title = squash($('title').first().text());
  if (title) out.push(title);
  for (const attr of ['alt', 'title', 'content', 'aria-label', 'placeholder']) {
    $('[' + attr + ']').each((_, el) => {
      const v = squash($(el).attr(attr) || '');
      if (v && !/^https?:\/\//i.test(v)) out.push(v);
    });
  }
  $('script, style, noscript').remove();
  const body = $.root().html() || '';
  for (const chunk of body.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '\n').split('\n')) {
    const s = squash(chunk);
    if (s) out.push(s);
  }
  return out;
}

test('site pages: no visible "Rosie" outside Noal\'s four verbatim sentences', () => {
  const hits = [];
  for (const file of htmlFiles(root)) {
    const rel = path.relative(root, file);
    const raw = readFileSync(file, 'utf8');
    const $ = cheerio.load(raw);
    const isDemo = /^keelwise-trading-demo/.test(rel);
    for (let s of visibleStrings($)) {
      if (!/rosie/i.test(s)) continue;
      for (const a of ALLOWED) s = s.split(a).join(' ');
      if (s === 'Rosie Keelwise Trading' && /Welcome to <strong>Rosie Keelwise Trading<\/strong>, our automated trading operator from LIME Signalworks, who never blinks\./.test(raw)) continue;
      if (isDemo) for (const re of DEMO_CONTROL_LABELS) s = s.replace(re, ' ');
      if (/rosie/i.test(s)) hits.push(rel + ': ' + s.slice(0, 200));
    }
  }
  assert.deepEqual(hits, [], 'visible "Rosie" left on site pages:\n' + hits.join('\n'));
});

test('site pages: Noal\'s four verbatim "Rosie" sentences are unchanged', () => {
  const home = readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(home.includes('Welcome to <strong>Rosie Keelwise Trading</strong>, our automated trading operator from LIME Signalworks, who never blinks.'), 'welcome banner');
  assert.ok(home.includes('Rosie Keelwise Trading is the flagship product of LIME Signalworks, LLC.'), 'footer flagship line');
  assert.ok(home.includes(ALLOWED[2]), 'in-house video line');
  const how = path.join(root, 'how-keelwise-trading-works/index.html');
  assert.ok(existsSync(how) && readFileSync(how, 'utf8').includes(ALLOWED[3]), 'signed sleep quote');
});

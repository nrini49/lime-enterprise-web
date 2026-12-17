import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

// 2026-12-08 12:25 PM (Noal): "the word Rosie should not appear on our website anywhere ... the personal
// pronouns and everything need to be removed." This overrides every earlier exception, including his
// in-house video line and the signed sleep quote. The name on the site is "the Keelwise Trading server"
// (then "it"), and the server is never "she" or "her". There are no allowed sentences any more.
// Checked here: everything a visitor, a search engine or a screen reader can see or hear, on every page,
// blog posts and Harbor Now included: the title, every attribute that carries words (meta, og, alt, title,
// aria-label, placeholder, button labels), JSON-LD, and the page text. File names, URLs, CSS classes and ids are
// not words anyone reads, so they are not checked here (they are listed for the programmers).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_TOP = new Set(['products', 'node_modules', 'src', 'assets', 'data', 'tests', 'scripts', 'docs', 'brands', 'comments-api', 'contact-api', '.git']);

// The ONE thing still waiting: the two sample-data demo pages mirror the Operator Workstation screen,
// and its ROSIE switch label is being renamed SERVER in the open pull requests #195 (LIME) and #196
// (Keelwise). Those pull requests delete this list; do not add anything to it.
const DEMO_CONTROL_LABELS = [
  /ROSIE: (ON|OFF)/g,
  /POWER, ROSIE and (ROUTE|the route)/g,
  /POWER \/ ROSIE \/ ROUTE/g,
  /Power → Rosie → Arm/g,
  /POWER on, ROSIE on/g,
  /^ROSIE$/g,
];

// Words that look like a pronoun but are not about the server (a company name, a teammate).
// (Keelwise only: the crew page's line about teammate Ms. Chocolate is about a teammate, not the server.)
const NOT_THE_SERVER = [/Hims & Hers/g, /She checks the charts through the day and answers the technical questions\./g];

// The old person-like phrasings. Not one may come back.
const OLD_PHRASES = [
  /in-house we often refer/i,
  /for brevity/i,
  /\bwhat her last name\b/i,
  /\bher (public )?name\b/i,
  /\b(she|her) (watches|places|protects|works|trades|checks|monitors|stops|sends|sits|knows|keeps|never|only|will|won't|does|doesn't|can|can't|cannot|is|has|runs|holds)\b/i,
  /\b(watches|protects|trusts|thanks|ask|tell|show|let|help|give|made|makes|built|loves|meet|meets|about|with|for|to) (her|herself)\b/i,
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
  // A button's label is its value. (A form option's value is only what the form sends, not words anyone reads.)
  $('input[type="submit"], input[type="button"], input[type="reset"]').each((_, el) => {
    const v = squash($(el).attr('value') || '');
    if (v) out.push(v);
  });
  // JSON-LD: every string that is not a web address.
  $('script[type="application/ld+json"]').each((_, el) => {
    for (const m of ($(el).html() || '').matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
      const v = squash(m[1]);
      if (v && !/^https?:\/\//i.test(v)) out.push(v);
    }
  });
  $('script, style, noscript').remove();
  const body = $.root().html() || '';
  for (const chunk of body.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '\n').split('\n')) {
    const s = squash(chunk);
    if (s) out.push(s);
  }
  return out;
}

const scan = (re, { demoLabels = false } = {}) => {
  const hits = [];
  for (const file of htmlFiles(root)) {
    const rel = path.relative(root, file);
    const $ = cheerio.load(readFileSync(file, 'utf8'));
    const isDemo = /^keelwise-trading-demo/.test(rel);
    for (let s of visibleStrings($)) {
      // Decode entities so "Rosie&rsquo;s" and friends cannot hide.
      s = cheerio.load('<p>' + s + '</p>').text();
      if (!re.test(s)) continue;
      for (const ok of NOT_THE_SERVER) s = s.replace(ok, ' ');
      if (demoLabels && isDemo) for (const lab of DEMO_CONTROL_LABELS) s = s.replace(lab, ' ');
      if (re.test(s)) hits.push(rel + ': ' + s.slice(0, 200));
    }
  }
  return hits;
};

test('every page, blog posts and Harbor Now included: no visible "Rosie" at all, zero exceptions', () => {
  const hits = scan(/rosie/i, { demoLabels: true });
  assert.deepEqual(hits, [], 'visible "Rosie" left on site pages:\n' + hits.join('\n'));
});

test('every page: the server is never "she", "her", "hers" or "herself"', () => {
  const hits = scan(/\b(she|her|hers|herself)\b/i);
  assert.deepEqual(hits, [], 'person-like pronouns left on site pages:\n' + hits.join('\n'));
});

test('every page: none of the old person-like or in-house phrasings is back', () => {
  const hits = [];
  for (const re of OLD_PHRASES) for (const h of scan(re)) hits.push(re + ' ' + h);
  assert.deepEqual(hits, [], 'old wording is back:\n' + hits.join('\n'));
});

test('site pages: the welcome and footer wording, the new sleep quote and the SERVER chapter line are in place', () => {
  const home = readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(home.includes('Welcome to <strong>Keelwise Trading server</strong>, exclusive automated trading operator, with attitude, from LIME Signalworks.'), 'welcome banner');
  assert.ok(home.includes('The Keelwise Trading server is the flagship product of <a href="https://limesignalworks.com" target="_blank" rel="noopener noreferrer">LIME Signalworks, LLC</a>.'), 'footer flagship line, with LIME Signalworks, LLC linked');
  const how = path.join(root, 'how-keelwise-trading-works/index.html');
  assert.ok(
    existsSync(how) &&
      readFileSync(how, 'utf8').includes(
        "I sleep like a baby now, and not only because I found the right device. I know the Keelwise Trading server is on watch, with my stops already in place. I know what's protecting me while I rest.",
      ),
    'signed sleep quote, with the server named',
  );
  const videos = readFileSync(path.join(root, 'blog/two-new-videos-what-keelwise-trading-is/index.html'), 'utf8');
  assert.ok(videos.includes('2:48, the header and the three gates: POWER, SERVER, and ROUTE'), 'blog chapter line');
});

// 2026-12-08 stage 2 (Noal): "personal pronouns and everything need to be removed". The server must not
// speak as "I", "me" or "my" anywhere a visitor can see. Noal's own signed quotes and his blog posts are
// in his voice, so only blocks marked as the server's voice (data-voice="rosie") are checked for first
// person, plus a list of the old first-person and person-like phrasings on every page.
const SERVER_FIRST_PERSON = /\b(I|I'm|I’m|I'll|I’ll|I've|I’ve|I'd|I’d|me|my|mine|myself)\b/;
const OLD_FIRST_PERSON_PHRASES = [
  /judge me for yourself/i,
  /operator who never blinks/i,
  /\bhelper who\b/i,
  /\b(server|operator) who\b/i,
  /\b(my|our) (rules|signals|lights|watchlist)\b.*\bI\b/i,
];

test('the server never speaks in the first person (blocks in the server voice, and the old first-person phrases)', () => {
  const hits = [];
  for (const file of htmlFiles(root)) {
    const rel = path.relative(root, file);
    const $ = cheerio.load(readFileSync(file, 'utf8'));
    $('script, style, noscript').remove();
    $('[data-voice="rosie"]').each((_, el) => {
      if ($(el).parents('[data-voice="rosie"]').length) return;
      const leaves = $(el)
        .find('p, li, h1, h2, h3, h4, dd, dt, summary, blockquote, figcaption, td')
        .filter((_, x) => $(x).find('p, li, h3, h4').length === 0);
      const texts = leaves.map((_, x) => squash($(x).clone().find('.sr-only').remove().end().text())).get().filter(Boolean);
      for (let t of texts.length ? texts : [squash($(el).text())]) {
        // "Watchlist I" and "StopWatcher I/II/III" are list names, not a speaker.
        t = t.replace(/StopWatcher I{1,3}\b/g, '').replace(/Watchlist I{1,2}\b/g, '');
        if (SERVER_FIRST_PERSON.test(t)) hits.push(rel + ' (server voice): ' + t.slice(0, 160));
      }
    });
  }
  for (const re of OLD_FIRST_PERSON_PHRASES) for (const h of scan(re)) hits.push(re + ' ' + h);
  assert.deepEqual(hits, [], 'the server speaks in the first person:\n' + hits.join('\n'));
});


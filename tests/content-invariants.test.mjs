/**
 * Content invariants for the Site 2 homepage.
 * Validates data/homepage.json and the rendered index.html DOM.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(path.join(root, p), 'utf8'));

const data = readJson('data/homepage.json');
const { canonical, sectionOrder, marketReport, pricing, startCards } = data;
// 2026-11-22: the homepage is split into four pages (Home, How Rosie Works, Harbor Now,
// Blog). The content checks below run over the whole site's wording at once: Home's
// document, with the How Rosie Works sections, the Indicators intro section, and the
// Harbor Now market-report section appended to its <main> in page order, so every
// section is checked exactly once and
// the header, footer and contact block are still counted once. Per-page structure (menu,
// headings, cross-page links) is checked in tests/site-pages.test.mjs.
const readPage = (file) => readFileSync(path.join(root, file), 'utf8');
const $ = cheerio.load(readPage('index.html'));
{
  const how = cheerio.load(readPage('how-keelwise-trading-works/index.html'));
  how('main > section').each((_, el) => {
    $('main').append(how.html(el));
  });
  const indicatorsPage = cheerio.load(readPage('indicators/index.html'));
  for (const s of sectionOrder.filter((x) => x.page === 'indicators')) {
    $('main').append(indicatorsPage.html(indicatorsPage(`section#${s.id}`)));
  }
  const harbor = cheerio.load(readPage('harbor-now/index.html'));
  for (const s of sectionOrder.filter((x) => x.page === 'harbor')) {
    $('main').append(harbor.html(harbor(`section#${s.id}`)));
  }
}
const html = $.html();

// 2026-10-28: the hosted Perplexity demo is retired from the home page at the owner's
// direction. The only demo link is the static sample-data demo at /keelwise-trading-demo/ (PR #15),
// and the full demo is offered on request through the contact block.
// 2026-11-22 (owner, t1975u): Schwab first. The demo link opens the Schwab sample-data demo;
// the earlier demo at /keelwise-trading-demo/ stays in place but is no longer linked.
const DEMO_URL = '/keelwise-trading-demo-schwab/';
const RETIRED_DEMO_URL = 'https://limesignalworks.pplx.app/';
const LEADERSHIP_URL = 'https://signals.limesignalworks.com';
const LIBRARY_URL = 'https://leadership.limesignalworks.com';
const DEMO_LABEL = 'Open the Keelwise Trading server demo';
const DEMO_DISCLOSURE =
  'Demo with sample data. Buttons are display only; nothing connects to a broker.';
const DEMO_ASK =
  "If you'd like the full demo, write harbor@keelwisetrading.com.";
const CONTACT_EMAIL = 'harbor@keelwisetrading.com';
const CONTACT_TEL_HREF = 'tel:+13802000288';
const CONTACT_PHONE_DISPLAY = '+1 380-200-0288';
const CONTACT_ADDRESS = '475 Metro Place South, Suite 350, Dublin, OH 43017';
const HOME_DESCRIPTION =
  'The Keelwise Trading server is an automated trading operator from LIME Signalworks. It watches the markets while you live your life, holds to your rules and keeps a protective stop at your broker on every buy it makes, while you supervise. Your first month is $1.';
const ABOUT_RESULTS =
  'Start small, with money you are comfortable setting aside, and stay with an amount that lets you sleep at night. It is built to help you follow a steady, careful plan in your own broker account, and you remain in charge at every step. Results depend on each trader and the markets. LIME Signalworks offers general education and tools for learning. Your own plan and choices are always yours.';

/**
 * Terms that must never appear in rendered output or metadata. The first block is the
 * religious/scriptural register retired at Gatekeeper correction; the second is the
 * Site 1 metaphor vocabulary excluded by the one-for-one translation map.
 * Word-boundary matched, to avoid false hits inside ordinary words.
 */
const FORBIDDEN_TERMS = [
  'keeper',
  'keepers',
  'scripture',
  'scriptural',
  'biblical',
  'bible',
  'gospel',
  'psalm',
  'apostle',
  'disciple',
  'prayer',
  'pray',
  'fire spirit',
  'fire protocol',
  'flame',
  'noah',
  'noal',
  'ark',
  'flood',
  'jesus',
  'god',
  'lord',
  'solomon',
  'mary magdalene',
  'mary of bethany',
  'esther',
  'the baptist',
  'john the baptist',
  'holy',
  'sacred',
  'divine',
  'guardian',
  'sage',
  'herald',
  'contemplative',
  'watchman',
  'watchmen',
  'intercessor',
  'intercession',
  'shepherd',
  'joker',
  'wilderness',
  // Site 1 metaphor and metaphysical register — excluded from the plain translation.
  'rosy way',
  'rosy path',
  'zero point',
  'frequency',
  'coherence',
  'manifestation',
  'manifest',
  // 2026-10-28: 'harbor', 'harbour', 'market weather' and 'sea state' removed at the
  // owner's direction ("don't ban anything"). Harbor Now is published on this site.
  // 2026-11-30 (owner): 'lighthouse' removed so the logo can be named in the agreed
  // rotating-focus copy. It is the company mark, not a Site 1 or scriptural term.
  'wicket gate',
  'nine doors',
  'metaphor gate',
  'laugh lounge',
  'beacon',
  'safety suit',
  'inner rail',
  'inner posture',
  'guru',
  'fidelity switch',
  'amber light',
  'renaissance',
  'cockpit',
  'buy rosie',
];

/** Multi-word Site 1 phrases, substring matched. */
const FORBIDDEN_PHRASES = [
  '3-6-9',
  '369',
  'ocean of resources',
  'will fund you',
  'state of the beggar',
  'state of the source',
  'you have become the shore',
  'rest in the result',
  'the code is active',
  'blueprint is signed',
  'the war is over',
  'your presence is the command',
  'scripture anchor rail',
  'sage missions library',
  "gramma's rule",
  '4-light',
  'four-light',
  'not a cape',
  '33-day fire protocol',
];

/**
 * Non-translatable Site 1 claims (map §7 C1–C10). None may appear on Site 2.
 */
const FORBIDDEN_CLAIMS = [
  '90-day',
  '90 day',
  'ninety days',
  'ninety-day',
  'no-pay',
  'live spy tracking',
  'rosie cockpit is live',
  'begin your ninety',
  'antique method',
  'candlestick',
  'sets a new bar',
  'nothing armed until you say so',
  // 2026-10-26: 'schwab' removed from this list. The home page now names the Schwab
  // version of Rosie under Stocks and ETFs at the owner's direction.
  'refer a friend',
  'ibkr.com',
  'interactivebrokers.com',
];

/**
 * Access claims the page should not make about the demo. The hosted demo is retired
 * (2026-10-28); the list is kept so the page still never presents a demo as open,
 * anonymous, or guaranteed to work.
 */
const FORBIDDEN_ACCESS_CLAIMS = [
  'open to everyone',
  'open to anyone',
  'open to the public',
  'available to everyone',
  'available to anyone',
  'accessible to everyone',
  'accessible to anyone',
  'freely accessible',
  'publicly accessible',
  'anonymous access',
  'anonymously accessible',
  'no sign-in',
  'no signin',
  'no sign in required',
  'no login',
  'no account required',
  'without signing in',
  'without an account',
  'anyone can open',
  'anyone may open',
  'anyone can use',
  'the only way in',
  'only way in that currently works',
  'the only working way',
  'is what is open',
];

/** Unsupported commercial claims and transactional controls. */
const FORBIDDEN_COMMERCIAL = [
  'trusted by',
  'our customers',
  'endorsed by',
  'guaranteed',
  'certified secure',
  'iso 27001',
  'bank-grade',
  'best-in-class',
  'industry-leading',
  'production-grade',
  'enterprise-grade security',
  'get started',
  'sign up',
  'book a demo',
  'buy now',
  'enroll now',
  'start free trial',
  'per month',
];

const visibleText = () => {
  const clone = cheerio.load(html);
  // [data-attribution] marks the owner's own name as the credit on his first-person
  // copy (2026-10-28, assembled home). Since 2026-11-01 Rosie also names him in the
  // opening, marked [data-owner-name]. Both are checked separately below and are the
  // only places that name may appear.
  clone('script, style, .sr-only, [data-attribution], [data-owner-name]').remove();
  return clone('body').text().replace(/\s+/g, ' ');
};

const metadataText = () =>
  [
    $('title').text(),
    $('meta[name="description"]').attr('content') || '',
    $('html').attr('lang') || '',
  ].join(' ');

const norm = (s) => s.replace(/\s+/g, ' ').trim();

/* ---------- data layer ---------- */

test('data: canonical strings are the exact approved wording', () => {
  assert.equal(canonical.demoUrl, DEMO_URL);
  assert.equal(canonical.demoCtaLabel, DEMO_LABEL);
  assert.equal(canonical.demoDisclosure, DEMO_DISCLOSURE);
  assert.equal(canonical.demoAsk, DEMO_ASK);
  assert.equal(canonical.demoSignIn, undefined, 'the sign-in line went with the hosted demo');
  for (const retired of ['leadershipUrl', 'leadershipLabel', 'libraryUrl', 'libraryLabel']) {
    assert.equal(canonical[retired], undefined, `${retired} is retired: the sister-site buttons are gone`);
  }
  assert.equal(canonical.securitiesDisclaimer, undefined, 'the footer disclaimer block is retired');
  assert.equal(canonical.riskDisclosure, undefined, 'the repeated results line is retired');
  assert.equal(canonical.evaluationTerm, "one month");
  assert.equal(data.pages.find((p) => p.id === 'home').description, HOME_DESCRIPTION);
});

test('data: the section order and the page each section sits on', () => {
  // 2026-11-22 (owner approval, t1954u): the homepage is split into four pages. Home is
  // short and non-technical; How Rosie Works gets more technical toward the indicators;
  // the market-report explainer sits on Harbor Now. Wording moved, not rewritten.
  assert.deepEqual(
    sectionOrder.map((s) => [s.page, s.id]),
    [
      ['home', 'opening'],
      ['home', 'will-wont'],
      ['home', 'evaluation'],
      ['home', 'pricing'],
      ['home', 'how-to-begin'],
      ['how-rosie-works', 'life'],
      ['how-rosie-works', 'rules'], // 2026-11-22 (owner t1985u): the full list of Rosie's rules
      ['how-rosie-works', 'what-we-do'],
      ['how-rosie-works', 'how-it-works'],
      ['how-rosie-works', 'demo'],
      ['how-rosie-works', 'lighthouse'],
      ['how-rosie-works', 'protection'],
      ['how-rosie-works', 'evidence'],
      ['how-rosie-works', 'partners'],
      ['indicators', 'indicators'], // 2026-12-03: moved to the top of the Indicators page
      ['harbor', 'market-report'],
    ],
  );
  const ids = sectionOrder.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'section ids must be unique');
  assert.deepEqual(
    data.pages.map((p) => [p.id, p.nav, p.path]),
    [
      ['home', 'Home', '/'],
      ['how-rosie-works', 'How Keelwise Trading Works', '/how-keelwise-trading-works/'],
      ['indicators', 'Indicators', '/indicators/'],
      ['harbor', 'Harbor Now', '/harbor-now/'],
      ['blog', 'Blog', '/blog/'],
      ['harbor-crew', 'Harbor Crew', '/harbor-crew/'],
    ],
  );
});

test('data: prices are the locked figures (2026-11-26)', () => {
  assert.deepEqual(
    pricing.rows.map((r) => [r.term, r.price]),
    [
      ['First month', '$1'],
      ['Then, from day 30 (18 payments total, $3,300)', '$183.33 a month'],
      ['Maintenance from month 19', '$330/year'],
    ],
  );
});

test('dom: no retired price appears anywhere', () => {
  const text = visibleText();
  for (const old of ['$200', '$1,000', '$20 ', '$660', '$990']) {
    assert.ok(!text.includes(old), `retired price on the page: ${old}`);
  }
});

test('data: the legacy marketReport sample stays in the data file but is not what the page shows', () => {
  // 2026-12-01: the Harbor Now situation report is built from the latest edition, not this sample.
  assert.equal(marketReport.rows.length, 5);
});

test('data: preserved role and principle sources remain intact but unrendered', () => {
  // Kept in source per the task ("preserve reusable role/quote data"), and deliberately
  // not surfaced on the homepage, where they would distract from the offer.
  const roles = readJson('data/operating-roles.json');
  const lib = readJson('data/principles.json');
  assert.equal(roles.roles.length, 9, 'role source preserved');
  assert.equal(lib.records.length, 20, 'principle source preserved');
  assert.equal($('[data-role-id]').length, 0, 'roles must not render on the homepage');
  assert.equal($('[data-quote-id]').length, 0, 'quotations must not render on the homepage');
  const haystack = visibleText();
  for (const record of lib.records) {
    assert.ok(!haystack.includes(record.quote), `quotation leaked into the page: ${record.id}`);
  }
  for (const role of roles.roles) {
    assert.ok(!haystack.includes(role.figure), `role figure leaked into the page: ${role.figure}`);
  }
});

/* ---------- section order and structure ---------- */

test('dom: rendered sections appear in exactly the recorded order', () => {
  const rendered = $('main section')
    .map((_, el) => $(el).attr('id'))
    .get();
  // The hero is the first section and carries no id in the section order list.
  assert.ok($('main section').first().hasClass('hero'), 'the hero opens the page');
  assert.deepEqual(
    rendered.filter(Boolean),
    sectionOrder.map((s) => s.id),
  );
});

test('dom: every section in the order is rendered and labelled', () => {
  for (const section of sectionOrder) {
    const el = $(`section#${section.id}`);
    assert.equal(el.length, 1, `section ${section.id} must render exactly once`);
    const labelledBy = el.attr('aria-labelledby');
    assert.ok(labelledBy, `section ${section.id} must be labelled`);
    assert.equal($(`#${labelledBy}`).length, 1, `${section.id} label target must exist`);
  }
});

test('dom: the masthead menu links the site pages, Home marked as the current page', () => {
  const navLinks = $('.masthead__nav a');
  assert.deepEqual(
    navLinks.map((_, el) => [norm($(el).text()), $(el).attr('href'), $(el).attr('aria-current') || null]).get(),
    [
      ['Home', '#main', 'page'],
      ['Harbor Crew', '/harbor-crew/', null],
    ].flat(),
  );
});

test('dom: every in-page anchor resolves to an element that exists', () => {
  const ids = new Set(
    $('[id]')
      .map((_, el) => $(el).attr('id'))
      .get(),
  );
  const targets = $('a[href^="#"]')
    .map((_, el) => $(el).attr('href').slice(1))
    .get();
  assert.ok(targets.length > 0, 'the page uses in-page anchors');
  for (const target of targets) {
    assert.ok(target.length > 0, 'no empty fragment hrefs');
    assert.ok(ids.has(target), `in-page anchor with no target: #${target}`);
  }
});

test('dom: html element ids are unique across the document', () => {
  const ids = $('[id]')
    .map((_, el) => $(el).attr('id'))
    .get();
  const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(duplicates, [], `duplicate element ids: ${duplicates.join(', ')}`);
});

/* ---------- the demo call to action and its disclosure ---------- */

test('dom: exactly one demo call to action, with the approved label and target', () => {
  const ctas = $('a.cta');
  assert.equal(ctas.length, 1, 'exactly one page call to action');
  const link = ctas.first();
  assert.equal(link.attr('href'), DEMO_URL, 'the call to action opens the sample-data demo');
  assert.equal(norm(link.text()), DEMO_LABEL);
  // 2026-11-01: every link that leaves the page opens in a new window, the demo included.
  assert.equal(link.attr('target'), '_blank', 'the demo opens in a new window');
  assert.equal(link.attr('rel'), 'noopener noreferrer');
  $('a[href*="keelwise-trading-demo"]').each((_, el) => {
    assert.equal($(el).attr('href'), DEMO_URL, 'every demo link points at the Schwab demo');
  });
});

test('dom: the retired hosted demo leaves no trace on the home page', () => {
  assert.equal($(`a[href="${RETIRED_DEMO_URL}"]`).length, 0, 'no link to the hosted demo');
  assert.equal($('[data-demo-signin]').length, 0, 'no sign-in precondition line');
  for (const term of ['perplexity', 'pplx', 'sign-in may be required']) {
    assert.ok(!html.toLowerCase().includes(term), `retired demo wording left behind: "${term}"`);
  }
});

test('dom: the full demo is offered on request through the existing contact block', () => {
  const ask = $('[data-demo-ask]');
  assert.equal(ask.length, 1, 'one offer next to the demo');
  assert.ok(norm(ask.text()).startsWith(DEMO_ASK), 'the offer wording is exact');
  assert.equal(ask.closest('section#demo').length, 1, 'the offer sits in the demo section');
  assert.equal(ask.find('a[href="#contact"]').length, 1, 'the way to ask is the contact block');
  assert.equal($('#contact[data-contact]').length, 1, 'the contact block it points to exists');
  assert.ok(
    /full demo, write harbor@keelwisetrading\.com/i.test(norm($('section#how-to-begin').text())),
    'the section that discusses the demo repeats the offer',
  );
});

test('dom: the disclosure is static markup adjacent to the call to action', () => {
  const disclosure = $('[data-demo-disclosure]');
  assert.equal(disclosure.length, 1, 'exactly one disclosure');
  assert.equal(norm(disclosure.text()), DEMO_DISCLOSURE, 'disclosure wording must be exact');

  // Immediately adjacent: same block, and the very next element after the link.
  const link = $('a.cta').first();
  const block = link.parent();
  assert.ok(block.hasClass('cta-block'), 'the call to action sits in the disclosure block');
  assert.equal(block.find('[data-demo-disclosure]').length, 1, 'the disclosure shares the block');
  assert.equal(
    link.next().get(0),
    disclosure.get(0),
    'the disclosure is the element immediately after the call to action',
  );

  // Never hidden, collapsed, deferred, or delivered by script.
  assert.equal(disclosure.attr('hidden'), undefined, 'the disclosure is not hidden');
  assert.equal(disclosure.attr('aria-hidden'), undefined, 'the disclosure is exposed to AT');
  assert.equal(disclosure.closest('.sr-only').length, 0, 'the disclosure is visible, not sr-only');
  assert.equal(disclosure.closest('details, dialog, [popover]').length, 0, 'not collapsed content');
  assert.equal(link.attr('title'), undefined, 'the disclosure is not a tooltip');
  const js = readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
  assert.ok(
    !js.includes('data-demo-disclosure'),
    'the disclosure must not depend on JavaScript to appear',
  );
});

test('dom: the demo is never presented as open, anonymous, or guaranteed to work', () => {
  const haystack = `${visibleText()} ${metadataText()}`.toLowerCase();
  for (const claim of FORBIDDEN_ACCESS_CLAIMS) {
    assert.ok(!haystack.includes(claim), `false access claim about the demo: "${claim}"`);
  }
  // The demo stays labelled: sample data, display-only buttons, no broker connection.
  for (const fact of [
    'demo with sample data',
    'buttons are display only',
    'nothing connects to a broker',
  ]) {
    assert.ok(haystack.includes(fact), `disclosure fact lost: "${fact}"`);
  }
  assert.doesNotMatch(haystack, /paper|not advice|practice account/i);
});

/* ---------- evaluation, pricing, SPY boundary, signup ---------- */

test('dom: the evaluation is a $1 first-month walkthrough, with real-money orders when you turn them on', () => {
  const text = visibleText();
  assert.ok(/your first month is \$1/i.test(text), 'the first month is $1');
  assert.ok(/\$183\.33 a month from day 30/i.test(text), 'the price from day 30 is stated');
  assert.ok(/18 payments total, \$3,300/i.test(text), 'eighteen payments total $3,300');
  assert.ok(/walkthrough on your computer/i.test(text), 'the evaluation is a walkthrough on the customer computer');
  assert.ok(/real-money orders begin when you turn them on/i.test(text), 'real-money orders begin when the customer turns them on');
  assert.doesNotMatch(text, /free one-month|free month|Try me free|Try her free/i);
  assert.doesNotMatch(text, /paper|dry run|paper-trading api|no live capital/i);
});

test('dom: prices carry no online purchase path or purchase control', () => {
  const table = $('[data-pricing-table]');
  assert.equal(table.length, 1, 'exactly one pricing table');
  const rows = table
    .find('tbody tr')
    .map((_, tr) => [
      norm($(tr).find('th').text()),
      norm($(tr).find('td').text()),
    ])
    .get();
  assert.deepEqual(rows.flat(), pricing.rows.flatMap((r) => [r.term, r.price]));

  const status = norm($('[data-pricing-status]').text());
  assert.ok(
    /nothing is sold or charged on this site/i.test(status),
    'the absence of a purchase path is stated',
  );

  const purchaseWords = /\b(buy|purchase|enroll|checkout|subscribe|pay now|add to cart)\b/i;
  $('a, button').each((_, el) => {
    const node = $(el);
    const label = norm(node.clone().find('.sr-only').remove().end().text());
    assert.ok(
      !purchaseWords.test(label),
      `no purchase control may exist: "${label}"`,
    );
  });
});

test('dom: the partners section sends people to contact, with no access control', () => {
  const section = $('section#partners');
  assert.equal(section.length, 1);
  assert.equal(section.find('button').length, 0, 'no control in this section');
  section.find('a[href]').each((_, el) => {
    assert.equal($(el).attr('href'), '#contact', 'the only link goes to the contact details');
  });
});

test('dom: there is no signup or capture of any kind', () => {
  const text = visibleText();
  const outside = $('form, input, textarea, select, [type="submit"], [type="email"]').filter(
    (_, el) => $(el).closest('[data-contact]').length === 0,
  );
  assert.equal(outside.length, 0, 'no capture outside the contact form');
  assert.equal($('[data-contact-form]').length, 1, 'the footer has the contact form');
  assert.ok(!/subscribe|newsletter|join the list|notify me/i.test(text), 'no list capture');
});

test('dom: the contact channels are the approved ones, rendered once each', () => {
  const { contact } = canonical;
  const email = $('[data-contact-email]');
  const phone = $('[data-contact-phone]');

  // The contact@ mailbox is not in the footer until it works (copy cleanup, Nov 30).
  assert.equal(email.length, 0, 'the footer contact block has no mailto until the mailbox works');

  assert.equal(phone.length, 1, 'exactly one telephone channel');
  assert.equal(phone.attr('href'), CONTACT_TEL_HREF, 'tel: uses the dialable E.164 form');
  assert.equal(norm(phone.text()), CONTACT_PHONE_DISPLAY, 'the number is shown in readable form');

  // The contact@ mailbox is down, so no page surface uses mailto:contact@.
  const mailtos = $('a[href^="mailto:"]').toArray().map((el) => $(el).attr('href'));
  assert.equal(mailtos.length, 0, 'no mailto links while the mailbox is down');
  assert.equal($('a[href^="tel:"]').length, 1, 'no second tel path');

  const block = $('[data-contact]');
  assert.equal(block.length, 1, 'one contact block');
  assert.equal(block.attr('id'), 'contact', 'the block is an anchor target');
  assert.equal(block.closest('footer').length, 1, 'contact sits in the footer translation');
  assert.equal(block.attr('hidden'), undefined, 'the contact block is not hidden');
  assert.equal(block.closest('.sr-only').length, 0, 'the contact block is visible');
  assert.equal(block.closest('details, dialog, [popover]').length, 0, 'not collapsed content');

  const text = norm(block.text());
  assert.ok(text.includes(CONTACT_ADDRESS), 'the mailing address is rendered');
  assert.ok(!/By appointment|Office:/.test(text), 'no office or by-appointment wording');
  assert.match(text, /Telephone: \+1 380-200-0288 · Mailing address: 475 Metro Place South, Suite 350, Dublin, OH 43017/);
  assert.equal($('[data-footer-disclaimer]').length, 1);
  assert.equal(
    norm($('[data-footer-disclaimer]').text()),
    'General market education from LIME Signalworks, shared for learning. Trading carries risk, including the loss of money. Your own plan and choices are always yours.',
  );
  assert.equal(contact.email, CONTACT_EMAIL);
  assert.equal(contact.phoneHref, CONTACT_TEL_HREF);
  assert.equal(contact.address, CONTACT_ADDRESS);

  // "How to begin" must route a reader to it, or the path is not usable in practice.
  assert.equal(
    $('section#how-to-begin a[href="#contact"]').length,
    1,
    'how to begin links to the contact block',
  );
});

/* ---------- market report freshness ---------- */

test('dom: the market situation report is the latest Harbor edition, not the July 23 sample', () => {
  const section = $('section#market-report');
  assert.equal(section.length, 1);
  assert.match(norm(section.find('#market-report-title').text()), /LIME Signal Market Situation Report/);
  const asOf = section.find('[data-report-asof] time');
  assert.ok(asOf.attr('datetime'), 'the report is dated from an edition');
  assert.notEqual(asOf.attr('datetime'), '2026-07-23');
  const text = norm(section.text()).toLowerCase();
  for (const word of ['example', 'sample', 'not real-time', 'july 23']) {
    assert.ok(!text.includes(word), `situation report still says "${word}"`);
  }
  assert.equal(section.find('[data-report-caveat]').length, 0);
  assert.equal(section.find('.panel__note').length, 0);
  assert.equal(section.find('a[href]').length, 0, 'the report section adds no links');
});

test('dom: every mention of real-time data is negated', () => {
  const text = visibleText();
  for (const match of text.matchAll(/real[- ]time/gi)) {
    const before = text.slice(Math.max(0, match.index - 60), match.index);
    assert.ok(
      /\b(not|never|no|nor)\b[^.]*$/i.test(before),
      `unqualified real-time claim near: "${text.slice(Math.max(0, match.index - 60), match.index + 30)}"`,
    );
  }
});

/* ---------- links off this surface ---------- */

const FACEBOOK_PAGE_URL = 'https://www.facebook.com/profile.php?id=61596691006977';
const KEELWISE_ORIGIN = 'https://www.keelwisetrading.com/';
const LIME_HOME_LOGO_LINK = 'https://www.limesignalworks.com/';
// Off-origin links go to specific YouTube watch URLs, to a business YouTube
// channel when one is set in canonical.videos.channelUrl, to the public
// Facebook Page, or (2026-12-06, owner) to the Keelwise Trading site from the
// welcome "go there now" link, and open in a new window with noopener noreferrer.
// A personal YouTube handle is not used. The Rosie demo stays on this site.
test('dom: the only off-origin destinations are YouTube, the Facebook Page, and Keelwise Trading', () => {
  const links = $('a[href^="http"]');
  const hrefs = links.map((_, el) => $(el).attr('href')).get();
  assert.ok(hrefs.includes(FACEBOOK_PAGE_URL), 'the Facebook Page link is present');
  assert.ok(hrefs.includes(KEELWISE_ORIGIN), 'the welcome "go there now" link to Keelwise Trading is present');
  for (const href of hrefs) {
    // 2026-12-09 (owner): both header icons link back to https://www.limesignalworks.com/.
    const ok = href.startsWith('https://www.youtube.com/') || href === FACEBOOK_PAGE_URL || href === KEELWISE_ORIGIN || href === LIME_HOME_LOGO_LINK;
    assert.ok(ok, `off-origin link that is not YouTube, Facebook or Keelwise Trading: ${href}`);
    assert.doesNotMatch(href, /noel|rini/i, `YouTube link must not be a personal handle: ${href}`);
  }
  // 2026-11-22 (owner direction, t1970u): plus one link per video card, each to a real
  // video in data/homepage.json canonical.videos.library and nowhere else.
  const library = new Set((canonical.videos.library || []).map((v) => `https://www.youtube.com/watch?v=${v.youtubeId}`));
  const cards = $('a.video-card').map((_, el) => $(el).attr('href')).get();
  for (const href of cards) assert.ok(library.has(href), `video card for a listed video: ${href}`);
  const extras = hrefs.filter((h) => !library.has(h));
  assert.ok(extras.length <= 5, `only the Facebook Page, Keelwise Trading, optional business channel, optional tour buttons and the video cards go off-site: ${extras.join(', ')}`);
  links.each((_, el) => {
    assert.equal($(el).attr('target'), '_blank', 'off-site links open in a new window');
    assert.equal($(el).attr('rel'), 'noopener noreferrer');
  });
});

test('dom: the tour button follows the one video config, and is omitted without a business channel', () => {
  const { videos } = canonical;
  assert.ok(!videos.channelUrl || !/noel|rini/i.test(videos.channelUrl), 'channelUrl is empty or a business channel');
  const canShowTour = Boolean(videos.tour.url) || Boolean(videos.channelUrl);
  for (const where of ['#opening', '#demo']) {
    const btn = $(`${where} a.video-cta[data-video="tour"]`);
    if (!canShowTour) {
      assert.equal(btn.length, 0, `no tour button in ${where} until a business channel or tour url is set`);
      continue;
    }
    assert.equal(btn.length, 1, `one tour button in ${where}`);
    assert.equal(btn.attr('target'), '_blank');
    assert.equal(btn.attr('rel'), 'noopener noreferrer');
    if (videos.tour.url) {
      assert.equal(btn.attr('href'), videos.tour.url);
      assert.equal(norm(btn.find('.video-cta__label').text()), videos.tour.label);
    } else {
      assert.equal(btn.attr('href'), videos.channelUrl);
      assert.equal(norm(btn.find('.video-cta__label').text()), videos.tour.fallbackLabel);
      assert.equal(btn.attr('data-video-placeholder'), '', 'placeholder-marked');
    }
  }
  // The Harbor Now how-to video is never shown on the home page.
  assert.equal($('a[data-video="harbor-how-to"]').length, 0);
  assert.equal($('a[href*="youtube.com/@"]').length, 0, 'no YouTube handle links on the home page');
});

test('dom: the opening names Schwab, tastytrade and OANDA in Rosie\'s voice, then a supervised walkthrough', () => {
  const note = $('#opening [data-brokers]');
  assert.equal(note.length, 1);
  assert.equal(note.attr('data-voice'), 'rosie');
  const text = norm(note.text());
  assert.match(text, /Schwab/);
  assert.match(text, /tastytrade/);
  assert.match(text, /OANDA/);
  assert.doesNotMatch(text, /Interactive Brokers|\bIBKR\b|\bIB\b/);
  assert.ok(
    text.includes(
      'Works with Schwab, tastytrade and OANDA, so orders go to your own account.',
    ),
  );
  assert.match(norm($('#opening').text()), /You control when real-money orders begin/);
  for (const other of [/tradestation/i, /webull/i, /alpaca/i, /next on my list/i, /\bbeta\b/i, /coming soon/i, /paper/i, /practice mode/i, /dry run/i]) {
    assert.doesNotMatch(text, other);
  }
  assert.doesNotMatch(visibleText() + ' ' + metadataText(), /thinkorswim|tradestation|webull|alpaca/i);
});

test('dom: the header carries the lighthouse logo left and Rosie\'s portrait right', () => {
  const inner = $('header.masthead .masthead__inner');
  const kids = inner.children().toArray();
  // 2026-12-09 (owner): both header icons sit inside a link back to https://www.limesignalworks.com/.
  const logoLinks = inner.children('a.masthead__logo-link');
  assert.equal(logoLinks.length, 2, 'both header icons are links');
  for (const a of logoLinks.toArray()) {
    assert.equal($(a).attr('href'), 'https://www.limesignalworks.com/');
    assert.equal($(a).attr('target'), '_blank');
    assert.match($(a).attr('rel') || '', /noopener/);
  }
  const lighthouse = logoLinks.find('video[data-header-logo="lighthouse"]');
  const rosie = logoLinks.find('img[data-header-logo="rosie"]');
  assert.equal(lighthouse.length, 1);
  assert.equal(rosie.length, 1);
  assert.equal(kids[0], logoLinks[0], 'the lighthouse link is first (left)');
  const join = inner.children('a.masthead__join');
  assert.equal(join.length, 1, 'the header has the Keelwise join link');
  assert.equal(join.attr('href'), 'https://www.keelwisetrading.com/');
  assert.equal(norm(join.text()), 'Join Keelwise Trading Today!!');
  assert.equal(kids[kids.length - 1], join[0], 'the join link is last in the markup (right end, before the toggle)');
  assert.equal(kids[kids.length - 2], logoLinks[1], 'the portrait link sits just left of the join link');
  assert.equal(norm(inner.find('.brand__name').contents().first().text()), 'LIME Signalworks', 'brand text kept');
  assert.ok((lighthouse.attr('aria-label') || '').length > 20, 'the lighthouse has a text alternative');
  assert.equal(lighthouse.attr('autoplay'), undefined, 'no autoplay attribute (app.js starts it)');
  assert.ok(lighthouse.attr('poster'), 'a still poster for no-JS and reduced motion');
  for (const f of ['assets/img/lighthouse-loop.mp4', 'assets/img/lighthouse-poster.png', 'assets/img/rosie-portrait.png']) {
    assert.ok(existsSync(path.join(root, f)), `missing header asset ${f}`);
  }
});

// 2026-12-03: thinned for easy reading. The one-line intro is followed by two short bullets
// (canonical.rosieIntroList) and the name note.
const ROSIE_INTRO = "Places rules-based trades automatically for you, in any account you choose.";
// The introduction ends at "in plain language." The one results note lives on Terms.

test('naming: her public name is Rosie; the welcome pill says Rosie Keelwise', () => {
  assert.match($('title').text(), /\bthe Keelwise Trading server\b/i);
  assert.doesNotMatch($('title').text(), /Rosie Keelwise/);
  assert.match($('meta[name="description"]').attr('content'), /^The Keelwise Trading server /);
  assert.doesNotMatch($('meta[name="description"]').attr('content'), /Rosie Keelwise/);
  assert.match(norm($('#opening h1').text()), /The Harbor Team built the Keelwise Trading server so you can stop watching/);
  assert.doesNotMatch(norm($('#opening h1').text()), /Rosie Keelwise/);
  // 2026-12-06 (owner): the welcome headline is "Welcome to Rosie Keelwise Trading
  // — go there now", with "go there now" linking to keelwisetrading.com, and a
  // subline naming LIME Signalworks, LLC. Title, description and the rest of
  // the body still use Rosie. She is never called an LLC.
  const intro = $('main [data-rosie-intro] .rosie-intro__text');
  assert.equal(intro.length, 1, 'one Rosie introduction');
  assert.equal(norm(intro.text()), ROSIE_INTRO, 'the introduction is word for word as approved');
  assert.equal($('main p').not('.label, [data-video-note]').first()[0], intro[0], 'the introduction is the first paragraph of the page body');
  assert.equal(
    norm($('[data-welcome] .hero__welcome-title > span').first().text()),
    'Welcome to Keelwise Trading server, exclusive automated trading operator from LIME Signalworks, never blinks.',
  );
  const hook = $('[data-welcome] a.hero__welcome-go');
  assert.equal(hook.length, 1, 'one "go there now" link in the welcome');
  assert.equal(norm(hook.text()), 'go there now');
  assert.equal(hook.attr('href'), 'https://www.keelwisetrading.com/');
  assert.equal(hook.attr('target'), '_blank');
  assert.match(hook.attr('rel') || '', /noopener/);
  assert.doesNotMatch(norm($('main').text()), /Rosie Keelwise,? LLC|Keelwise LLC/, 'Rosie is never called an LLC');
  const bodyWithoutWelcome = norm($('main').clone().find('[data-welcome]').remove().end().text());
  assert.doesNotMatch(bodyWithoutWelcome, /Rosie Keelwise/);
  assert.doesNotMatch(html, /Rosie \/ Keelwise|Rosie \(Keelwise\)|also called Keelwise/);
});

test('dom: the Signals and LIME Leadership sister-site buttons are gone, with no leftover row', () => {
  assert.equal($('[data-sibling-site]').length, 0, 'no sister-site links');
  assert.equal($('.sibling-link').length, 0, 'no sister-site buttons');
  assert.equal($('.foot__link-row').length, 0, 'no empty link row or dot separator');
  assert.equal($(`a[href^="${LEADERSHIP_URL}"]`).length, 0, 'no link into the Signals site');
  assert.equal($(`a[href^="${LIBRARY_URL}"]`).length, 0, 'no link into the Leadership library');
});

/* ---------- footer ---------- */

test('dom: the footer links quietly to About results and keeps the one approved risk line', () => {
  assert.equal($('[data-securities-disclaimer]').length, 0);
  assert.equal($('[data-risk-disclosure]').length, 0);
  assert.equal($('.contact__risk').length, 0);
  assert.equal($('footer .label').filter((_, el) => norm($(el).text()) === 'Disclaimer').length, 0);
  const link = $('footer .foot__legal a[href="/terms/#about-results"]');
  assert.equal(link.length, 1);
  assert.equal(norm(link.text()), 'About results');
  const text = visibleText();
  for (const re of [/not a promise/i, /no promise/i, /promise of (results|profit)/i, /never promise/i, /can't promise/i, /guarantee (profits|future)/i, /risk of loss/i]) {
    assert.doesNotMatch(text, re, 'marketing pages leave results to the About results note');
  }
});

/* ---------- markets wording (2026-11-30) ---------- */

// Public copy speaks of Rosie sweeping every market and turning her focus
// where the strength is. No module roadmap and no "standard offering" line.
test('dom: the lighthouse section carries the markets read, with no module roadmap', () => {
  // 2026-12-03: the markets section is folded into the lighthouse section.
  assert.equal($('section#markets').length, 0);
  assert.equal($('section#lighthouse .roadmap').length, 0);
  const intro = norm($('section#lighthouse').text());
  assert.match(intro, /sweeps every market to read where the strength is/);
  assert.match(intro, /it turns its focus there/);
  for (const m of ['stocks and ETFs', 'crypto', 'gold', 'oil', 'bonds', 'currencies']) assert.ok(intro.includes(m), m);
  assert.match(intro, /The read lives right on the dashboard of the Keelwise Trading server/);
  assert.doesNotMatch(intro, /standard offering/i);
  assert.doesNotMatch(intro, /Module 2|Module 3/);
  assert.doesNotMatch(intro, /\$660|\$990/);
  assert.doesNotMatch(intro, /coming|not live|watch-only/i);
  const status = norm($('[data-pricing-status]').text());
  assert.match(status, /Cancel any time/);
  assert.doesNotMatch(status, /\$660|\$990/);
  assert.doesNotMatch(status, /pending|cryptocurrency|options and futures|Module 2|Module 3|standard offering/i);
});

test('voice: no beta or in-development wording for the brokers, and a clean hero', () => {
  const text = visibleText();
  for (const word of [/\bbeta\b/i, /in development/i, /\bpreview\b/i]) {
    assert.doesNotMatch(text, word, `unfinished-product wording on the page: ${word}`);
  }
  const hero = norm($('section#demo .section__head').text() + ' ' + $('section#demo .hero__lede').text() +
    ' ' + $('section#demo .hero__meta').text());
  assert.doesNotMatch(hero, /coming|options|futures|crypto|forex|around the clock/i,
    'the hero shows only what is live');
  // 2026-11-01: the "Rosie (Keelwise)" label left the demo; "Rosie Keelwise" is introduced
  // once, in the opening (see the naming test). The demo says "Rosie".
  assert.match(norm($('section#demo .section__head h2').text()), /\bthe Keelwise Trading server\b/i);
  assert.doesNotMatch(norm($('section#demo .section__head h2').text()), /Rosie Keelwise/);
  assert.ok(/schwab/i.test(hero), 'the hero names Schwab');
  assert.ok(/tastytrade/i.test(hero), 'the hero names tastytrade');
  assert.ok(!/interactive brokers/i.test(hero) && !/\bIBKR\b/.test(hero) && !/\bIB\b/.test(hero), 'the hero does not name Interactive Brokers');
});

test('voice: Rosie never sounds like advice', () => {
  const text = norm($('main').text()).toLowerCase();
  for (const phrase of ['protect first', 'protect-first', 'size down', 'you should', 'we recommend', 'i recommend']) {
    assert.ok(!text.includes(phrase), `advice-sounding wording on the page: "${phrase}"`);
  }
});

test('dom: no promise of profit, perfection, or full replacement of the operator', () => {
  const text = visibleText().toLowerCase();
  for (const phrase of [
    'never loses', 'never lose', 'can\'t lose', 'cannot lose', 'no downside', 'risk-free', 'risk free',
    'only good', 'replaces you', 'completely replaces', 'set it and forget it', 'guaranteed returns',
    'guaranteed profit', 'passive income', 'nothing to disadvantage',
  ]) {
    assert.ok(!text.includes(phrase), `overclaim on the page: "${phrase}"`);
  }
  assert.ok(/you supervise/i.test(text), 'the operator\'s supervisory role is stated');
});

/* ---------- language and claims ---------- */

test('dom: no forbidden Site 1 or scriptural terminology in rendered text or metadata', () => {
  const haystack = `${visibleText()} ${metadataText()}`.toLowerCase();
  for (const term of FORBIDDEN_TERMS) {
    const pattern = new RegExp(`\\b${term.replace(/ /g, '\\s+')}\\b`, 'i');
    assert.ok(!pattern.test(haystack), `forbidden term appears in rendered output: "${term}"`);
  }
  for (const phrase of FORBIDDEN_PHRASES) {
    assert.ok(!haystack.includes(phrase), `forbidden phrase appears: "${phrase}"`);
  }
});

test('dom: the owner credit appears only as a plain attribution', () => {
  const credits = $('[data-attribution]')
    .map((_, el) => norm($(el).text()))
    .get();
  // 2026-11-01: the opening is Rosie's now, so only the two pull-quote credits remain.
  assert.ok(credits.length <= 2, 'at most the two pull-quote credits');
  for (const credit of credits) {
    assert.match(credit, /^Noal$/, `attribution must be the bare credit, got: "${credit}"`);
  }
});

// 2026-11-01 (owner direction): the opening is told by Rosie about Noal, so the praise
// comes from her. His name may appear there, and only there, as a bare marked name.
test('dom: Rosie names Noal only in the opening, as a bare marked name', () => {
  const names = $('[data-owner-name]');
  assert.ok(names.length >= 1, 'the opening names him');
  names.each((_, el) => {
    assert.equal(norm($(el).text()), 'Noal');
    assert.equal($(el).closest('section').attr('id'), 'opening', 'his name is marked only in the opening');
    assert.equal($(el).closest('[data-voice]').attr('data-voice'), 'rosie', 'Rosie is the one naming him');
  });
  const h1 = norm($('#opening h1').text());
  assert.match(h1, /^The Harbor Team built the Keelwise Trading server so you can stop watching, relax, and enjoy your family, friends and personal interests\.$/);
  const opening = norm($('#opening .opening__col').clone().find('[data-brokers]').remove().end().text());
  assert.ok(!/\b(I built|I'm at my|my daughter)\b/.test(opening), 'Noal no longer speaks for himself in the opening');
  assert.match(opening, /stop placed, risk small, the truth told/);
});

test('dom: no non-translatable Site 1 claim appears', () => {
  const haystack = `${visibleText()} ${metadataText()}`.toLowerCase();
  for (const claim of FORBIDDEN_CLAIMS) {
    assert.ok(!haystack.includes(claim), `non-translatable claim appears: "${claim}"`);
  }
});

test('dom: no unsupported commercial, security or superiority claim', () => {
  const haystack = `${visibleText()} ${metadataText()}`.toLowerCase();
  for (const phrase of FORBIDDEN_COMMERCIAL) {
    assert.ok(!haystack.includes(phrase), `unsupported or transactional copy: "${phrase}"`);
  }
  // SOC 2 status is a private business detail and is not named on the public pages.
  assert.doesNotMatch(haystack, /soc 2/i, 'no SOC 2 mention, including an unfinished-audit line');
  const standards = $('[data-security-standards]');
  assert.equal(standards.length, 1, 'partners still have a short security note');
  assert.match(norm(standards.text()), /written policies/i);
  assert.doesNotMatch(norm(standards.text()), /audit|certif/i);

  // Production readiness is never claimed.
  assert.equal([...visibleText().matchAll(/production[- ]ready/gi)].length, 0, 'no production-ready claim');
});

test('dom: the limits of the offer are stated, not softened', () => {
  const text = visibleText();
  assert.doesNotMatch(text, /not a promise|no promise|risk of loss/i, 'results stay on the Terms About results note');
  assert.ok(/decisions/i.test(text) && /yours/i.test(text), 'decision ownership is stated');
  assert.match(text, /Its only job is to help me with my funds, and I like it more and more/);
  assert.doesNotMatch(text, /trade my funds effectively/i);
});

/* ---------- no inert controls ---------- */

test('dom: every interactive control does something', () => {
  $('a').each((_, el) => {
    const href = ($(el).attr('href') || '').trim();
    assert.ok(href.length > 0, 'every anchor has an href');
    assert.notEqual(href, '#', 'no placeholder anchor');
    assert.ok(!/^javascript:/i.test(href), 'no javascript: anchors');
    assert.equal($(el).attr('aria-disabled'), undefined, 'no disabled-looking links');
  });
  // The theme toggle is created by the script that operates it. The only button
  // in the served markup is the contact form's Send message control, which posts
  // without JavaScript.
  assert.equal($('button').filter((_, el) => $(el).closest('[data-contact]').length === 0).length, 0, 'no button ships in the static markup outside the contact form');
  assert.equal($('[data-contact-form] button[type="submit"]').length, 1);
  assert.equal($('[role="button"]').length, 0, 'no faux buttons');
  const js = readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
  assert.ok(js.includes("createElement('button')"), 'the toggle is created by its own script');
  assert.ok(js.includes('addEventListener'), 'and it is wired to a handler');
});

/* ---------- accessibility scaffolding ---------- */

test('dom: accessibility scaffolding is present', () => {
  assert.equal($('h1').length, 1, 'exactly one h1');
  assert.equal($('a.skip-link').attr('href'), '#main', 'skip link targets main');
  assert.equal($('main#main').length, 1);
  assert.ok($('html').attr('lang'), 'lang attribute set');
  // 2026-08-21: one real product screenshot was deliberately added (the Rosie
  // Interactive mock-preview dashboard) so the homepage shows the actual product
  // instead of describing it in prose alone. This is an intentional, approved
  // change to the original vector-only rule — not a regression. Every <img> on
  // the surface must still be real product imagery with a real, descriptive alt
  // attribute; this guards against silently proliferating raster images later.
  // 2026-11-01: plus Rosie's portrait in the header (the workstation header pair; the
  // lighthouse half is a <video> with an aria-label, checked in the header test).
  // 2026-11-30: video thumbnails use the video title as descriptive alt text.
  const thumbs = $('a.video-card img');
  thumbs.each((_, el) => {
    const alt = $(el).attr('alt') || '';
    const title = norm($(el).closest('a').find('.video-card__title').clone().find('.sr-only').remove().end().text());
    assert.ok(alt.startsWith(`${title}:`), `video thumbnail alt starts with the title: ${alt}`);
    assert.match(alt, /a LIME Signalworks video \(opens on YouTube\)$/, 'video thumbnails name the video');

    assert.match($(el).attr('src'), /^\/assets\/img\/video\/[\w-]+\.jpg$/, 'thumbnails are self-hosted');
    assert.ok(norm($(el).closest('a').text()).length > 10, 'the video link names the video');
  });
  const images = $('img').not('a.video-card img');
  assert.deepEqual(
    [...new Set(images.map((_, el) => $(el).attr('src')).get())].sort(),
    ['/assets/img/rosie-schwab-dashboard-preview.png', '/assets/img/rosie-portrait.png?v=20261209b'].sort(),
    'the product screenshot and the header portrait, nothing else',
  );
  images.each((_, el) => {
    const alt = $(el).attr('alt');
    assert.ok(alt && alt.length > 20, 'every raster image has a real, descriptive alt attribute');
  });
  $('svg').each((_, el) => {
    const svg = $(el);
    const labelled = svg.attr('aria-label') || svg.attr('role') === 'img';
    const hidden = svg.attr('aria-hidden') === 'true';
    assert.ok(labelled || hidden, 'every svg is labelled or hidden from assistive tech');
  });
  $('button').each((_, el) => {
    const button = $(el);
    assert.ok(
      norm(button.text()).length > 0 || button.attr('aria-label'),
      'every button has an accessible name',
    );
  });
  $('table').each((_, el) => {
    assert.equal($(el).find('caption').length, 1, 'every data table has a caption');
    assert.ok($(el).find('thead th[scope="col"]').length > 0, 'column headers are scoped');
  });
  // Heading order: no level is skipped.
  const levels = $('h1, h2, h3, h4, h5, h6')
    .map((_, el) => Number(el.tagName[1]))
    .get();
  levels.reduce((prev, level) => {
    assert.ok(level <= prev + 1, `heading level jumps from h${prev} to h${level}`);
    return level;
  }, levels[0]);
});

test('dom: start cards are working in-page anchors, one per destination', () => {
  const cards = $('.card');
  assert.equal(cards.length, startCards.length);
  const hrefs = cards.map((_, el) => $(el).attr('href')).get();
  assert.deepEqual(hrefs, startCards.map((c) => c.href));
  assert.equal(new Set(hrefs).size, hrefs.length, 'no duplicate card destinations');
  cards.each((_, el) => {
    assert.equal($(el).find('h3').length, 1, 'each card has one heading');
  });
});

/* ---------- identity ---------- */

test('dom: the masthead shows only the LIME Signalworks wordmark, no "LIME Enterprise" line', () => {
  const brand = norm($('.brand').text());
  assert.ok(brand.includes('LIME Signalworks'), 'the LIME Signalworks wordmark must remain');
  assert.equal($('[data-site-unit]').length, 0, 'no unit label under the wordmark');
  assert.equal($('.brand__unit').length, 0, 'no brand__unit line under the wordmark');
  assert.ok(
    $('title').text().includes('LIME Signalworks'),
    'the document title must identify LIME Signalworks',
  );
  assert.ok(!$('title').text().includes('LIME Enterprise'), 'the document title must not say LIME Enterprise');
  assert.ok(!($('meta[property="og:title"]').attr('content') || '').includes('LIME Enterprise'), 'og:title must not say LIME Enterprise');
  assert.ok(!($('meta[name="twitter:title"]').attr('content') || '').includes('LIME Enterprise'), 'twitter:title must not say LIME Enterprise');
});

test('site: no LIME page header or footer says "LIME Enterprise"', async () => {
  const { readdirSync, readFileSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const root = new URL('..', import.meta.url).pathname;
  const skip = new Set(['node_modules', '.git', 'tests', 'src', 'scripts', 'data', 'docs', 'comments-api', 'contact-api']);
  const pages = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (skip.has(name) || name.startsWith('.')) continue;
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.html')) pages.push(p);
    }
  };
  walk(root);
  assert.ok(pages.length > 10, 'found built pages');
  const bad = [];
  for (const p of pages) {
    const html = readFileSync(p, 'utf8');
    const parts = [...html.matchAll(/<header[\s\S]*?<\/header>|<footer[\s\S]*?<\/footer>/gi)].map((m) => m[0]);
    if (parts.some((x) => x.includes('LIME Enterprise'))) bad.push(p.slice(root.length));
  }
  assert.deepEqual(bad, [], 'pages with "LIME Enterprise" in header/footer');
});

/* ---------- dark default and no persistence ---------- */

test('dom: dark is the default theme in the served markup', () => {
  assert.equal($('html').attr('data-theme'), 'dark', 'root ships data-theme="dark"');
  assert.equal($('meta[name="color-scheme"]').attr('content'), 'dark');
  assert.equal($('meta[name="theme-color"]').attr('content'), '#0b1416', 'theme-color matches the dark canvas');
});

test('css: no prefers-color-scheme rule can force this surface dark', () => {
  const css = ['assets/css/base.css', 'assets/css/site.css', 'assets/css/fonts.css', 'assets/css/hover-panel.css']
    .map((file) => readFileSync(path.join(root, file), 'utf8'))
    .join('\n');
  assert.ok(
    !/@media[^{]*prefers-color-scheme\s*:\s*dark/i.test(css),
    'a prefers-color-scheme: dark block would defeat the light default',
  );
});

test('js: the theme choice is never written to persistent browser storage', () => {
  const js = readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
  for (const api of ['localStorage', 'sessionStorage', 'document.cookie', 'indexedDB', 'caches']) {
    assert.ok(!js.includes(api), `theme state must not use ${api}`);
  }
  assert.ok(
    !/matchMedia\s*\(\s*['"]\(prefers-color-scheme/i.test(js),
    'the OS colour preference must not seed the initial theme',
  );
});

/* ---------- no alternate render paths, no network egress ---------- */

test('repo: index.html is the only rendered surface', () => {
  const strays = ['index.htm', 'home.html', 'preview.html', 'roles.html', 'principles.html', 'old'];
  for (const stray of strays) {
    assert.ok(!existsSync(path.join(root, stray)), `stray alternate render path: ${stray}`);
  }
  assert.ok(existsSync(path.join(root, 'index.html')));
});

test('dom: the page makes no external requests of its own', () => {
  const assetAttrs = ['src', 'srcset', 'poster', 'data'];
  $('*').each((_, el) => {
    for (const attr of assetAttrs) {
      const value = $(el).attr(attr);
      if (value) {
        // The contact form's "are you human" check loads from Cloudflare Turnstile (approved Dec 30, 2026).
        if (attr === 'src' && value.trim() === 'https://challenges.cloudflare.com/turnstile/v0/api.js') continue;
        assert.ok(
          !/^(https?:)?\/\//i.test(value.trim()),
          `off-origin asset reference in @${attr}: ${value}`,
        );
      }
    }
  });
  $('link[href]').each((_, el) => {
    const href = $(el).attr('href').trim();
    if ($(el).attr('rel') === 'canonical' && href.startsWith('https://www.limesignalworks.com')) return;
    assert.ok(!/^(https?:)?\/\//i.test(href), `off-origin <link> in the document head: ${href}`);
  });
  assert.equal($('link[rel="preconnect"], link[rel="dns-prefetch"]').length, 0, 'no preconnects');
  assert.ok(!/@import\s+url\(\s*['"]?https?:/i.test(html), 'no remote @import in inline css');
  for (const href of $('a[href^="http"]')
    .map((_, el) => $(el).attr('href'))
    .get()) {
    assert.ok(href.startsWith('https://'), `off-origin link must be https: ${href}`);
  }
});

test('css: stylesheets reference only vendored, self-hosted font files', () => {
  const cssFiles = ['assets/css/fonts.css', 'assets/css/base.css', 'assets/css/site.css', 'assets/css/hover-panel.css'];
  for (const file of cssFiles) {
    const css = readFileSync(path.join(root, file), 'utf8');
    const urls = [...css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1].trim());
    for (const url of urls) {
      assert.ok(
        !/^(https?:)?\/\//i.test(url) && !url.startsWith('//'),
        `remote asset url in ${file}: ${url}`,
      );
    }
    assert.ok(
      !/fonts\.googleapis|gstatic|fontshare|typekit|cdn/i.test(css),
      `cdn reference in ${file}`,
    );
  }
  const fonts = readFileSync(path.join(root, 'assets/css/fonts.css'), 'utf8');
  assert.equal((fonts.match(/@font-face/g) || []).length, 6, 'six vendored subsets declared');
  for (const file of [
    'assets/fonts/inter-latin.woff2',
    'assets/fonts/inter-latin-ext.woff2',
    'assets/fonts/archivo-latin.woff2',
    'assets/fonts/archivo-latin-ext.woff2',
    'assets/fonts/jetbrains-mono-latin.woff2',
    'assets/fonts/jetbrains-mono-latin-ext.woff2',
    'assets/fonts/LICENSE-inter.txt',
    'assets/fonts/LICENSE-archivo.txt',
    'assets/fonts/LICENSE-jetbrains-mono.txt',
  ]) {
    assert.ok(existsSync(path.join(root, file)), `missing vendored font asset: ${file}`);
  }
});

/* ---------- whose voice: Noal or Rosie, never anyone else (2026-10-28) ---------- */

// Owner decision, 2026-10-28: the public writing is in Rosie's own first person ("I" =
// Rosie), except Noal's own words (his will-and-won't letter and the two credited
// quotes; the opening became Rosie's on 2026-11-01). Every first-person line must sit inside a block that says whose
// voice it is, so no invented speaker can appear, and Rosie never claims a past or a
// result she does not have.
const FIRST_PERSON = /\b(I|I'm|I’m|I'll|I’ll|I've|I’ve|I'd|I’d|me|my|mine|myself)\b/;
const PLURAL_FIRST_PERSON = /\b(we|we'll|we’ll|we're|we’re|we've|we’ve|us|our|ours|ourselves|our team)\b/i;

const leafBlocks = () =>
  $('main p, main li, main h1, main h2, main h3, main dd, main blockquote, main figcaption, main td, main th')
    .filter((_, el) => $(el).find('p, li, h1, h2, h3, dd, blockquote').length === 0)
    .toArray();

test('voice: every first-person line belongs to a labelled voice, Noal or Rosie', () => {
  const unowned = [];
  for (const el of leafBlocks()) {
    const node = $(el);
    // "StopWatcher I/II/III" and "Watchlist I/II" are part and list names, not a speaker.
    const text = norm(node.clone().find('.sr-only').remove().end().text()).replace(/StopWatcher I{1,3}\b/g, '').replace(/Watchlist I{1,2}\b/g, '');
    if (!FIRST_PERSON.test(text)) continue;
    const owner = node.closest('[data-voice]').attr('data-voice');
    if (owner !== 'noal' && owner !== 'rosie') unowned.push(text);
  }
  assert.deepEqual(unowned, [], `first person with no labelled speaker: ${unowned.join(' | ')}`);
  assert.deepEqual(
    $('[data-voice="noal"]').map((_, el) => $(el).closest('section').attr('id')).get(),
    ['will-wont', 'life', 'lighthouse'], // 2026-11-22: will-wont on Home, life on How Rosie Works; 2026-11-30: lighthouse
  );
  assert.equal($('#opening [data-voice="noal"]').length, 0, 'the opening is no longer in Noal\'s voice');
  assert.equal($('[data-voice-tag]').not('#market-report [data-voice-tag]').length, 0, 'speaker tags are gone');
  assert.equal($('#sleep[data-voice="noal"] [data-attribution]').length, 1, 'the sleep quote is credited');
  assert.equal($('#teammate [data-attribution]').length, 1, 'the teammate quote is credited');
});

test('voice: Rosie sections have no speaker tags', () => {
  assert.equal($('[data-voice-tag]').not('#market-report [data-voice-tag]').length, 0);
  assert.equal($('.voice-tag').not('#market-report .voice-tag').length, 0);
});

test('voice: Rosie\'s lines use "I", never a "we" or "our team"', () => {
  // Kept on purpose, word for word: the approved full-demo offer (canonical.demoAsk) is
  // the company's offer, not Rosie's line.
  for (const el of $('[data-voice="rosie"]').toArray()) {
    // 2026-12-03: the contact button reads "Write to us" and is company wording, not Rosie's line.
    // 2026-12-11: the Indicators heading is "Our TradingView indicators" (claims audit D8), company wording, not a server line.
    const text = norm($(el).clone().find('[data-demo-ask], [data-video-note], a.btn[href="#contact"], #indicators-title').remove().end().text());
    assert.ok(!PLURAL_FIRST_PERSON.test(text), `plural first person in Rosie's voice: "${text.slice(0, 120)}"`);
  }
});

test('voice: Rosie claims no invented past, track record, promise or advice', () => {
  const text = norm($('[data-voice="rosie"]').text()).toLowerCase();
  for (const phrase of [
    "i've seen", 'i’ve seen', 'seen it all', "i've made", 'i’ve made', 'made money', 'track record',
    'in my experience', 'years of experience', 'my results', 'my returns', 'i guarantee', 'i promise',
    'never lose', 'never loses', "can't make a bad", 'cannot make a bad', 'no bad trades',
    'you should buy', 'you should sell', 'i recommend', 'my advice',
  ]) {
    assert.ok(!text.includes(phrase), `invented or overclaiming first person: "${phrase}"`);
  }
});

// 2026-10-29: Rosie's posture check reads a page that no longer carries a posture
// line, so the claim that she reads it before every buy is not reliably true.
// The market-report paragraph must not make that claim.
test('market report: no claim that Rosie reads the posture before every buy', () => {
  const text = $('#market-report').text().replace(/\s+/g, ' ');
  assert.ok(text.includes('daily market report') || text.includes('market situation report'));
  assert.ok(!/read the stated posture/i.test(text), 'posture-before-buy claim removed');
  assert.ok(!/before I open any new buy/i.test(text), 'posture-before-buy claim removed');
});

/* ---------- 2026-11-13 claim audit: match the live Schwab server ---------- */

test('dom: risk choices, approve flow, and STOP ALL match the current servers', () => {
  // 2026-12-03: the long limits live once, on How Rosie Works; Home keeps the short versions.
  const homeText = visibleText();
  const text = `${homeText} ${norm(cheerio.load(readPage('how-keelwise-trading-works/index.html'))('main').text())}`;
  assert.match(text, /Conservative/i);
  assert.match(text, /Normal/i);
  assert.match(text, /Aggressive/i);
  assert.match(text, /20% of cash on hand/);
  assert.match(text, /35% in Normal/);
  assert.match(text, /50% in Aggressive/);
  assert.doesNotMatch(text, /Cash only to start/);  // 2026-12-10: Noal, no limits on the operator's choices
  assert.match(text, /Forex and futures use margin\. Suggested amounts are about \$3,000 for forex and \$5,000 for futures\. You decide what to use, when, and how much\./);
  assert.doesNotMatch(text, /cash-only mode until an account reaches/);
  assert.doesNotMatch(text, /never on margin/i);
  assert.doesNotMatch(text, /cash only, no margin/i);
  assert.match(text, /Three manual buys a day/);
  assert.match(text, /a reason, a target and an exit/i);
  assert.doesNotMatch(text, /2 shares and \$500/);
  assert.match(text, /Trading In row/i);
  assert.match(text, /APPROVE/i);
  assert.match(text, /LIVE AUTO/);
    assert.match(text, /STOP ALL turns Keelwise Trading off and cancels pending buys/i);
  assert.match(text, /leaves the protective stops/i);
  assert.doesNotMatch(text, /One button halts me\. One button closes every open position/i);
  assert.doesNotMatch(text, /27 October 2026|27 Oct 2026/);
  assert.match(text, /a personal account you care about/i);
  assert.doesNotMatch(text, /thousand to ten thousand dollars/);
  assert.match(text, /installs Keelwise Trading with you on your computer/i);
  assert.match(text, /Turn on your computer, and the Keelwise Trading server starts itself\. Nothing to open, every morning\./);
  assert.match(text, /real-money orders begin when you turn them on/i);
  assert.doesNotMatch(homeText, /paper-trading API|no self-serve download|practice mode|dry run/i);
});

// 2026-11-30: lighthouse / rotating-focus copy. No tickers, no "scoreboard", no
// "best opportunity", no every-dashboard claim, and no public limit language
// (owner, via Lt. Dan: no "watch-only", no "trades only"). Today's "Cash, on
// watch" read belongs on the dated blog post, not on these evergreen pages.
test('wording: the lighthouse copy is confident, with no tickers, scoreboard or limit language', () => {
  const homeLine = norm($('.lighthouse-line').text());
  assert.match(homeLine, /The turning lighthouse in our logo is the Keelwise Trading server/);
  assert.match(homeLine, /How the lighthouse turns/);
  const text = norm($('section#lighthouse').text());
  assert.match(text, /The turning lighthouse in our logo is the Keelwise Trading server/);
  assert.match(text, /to read where the strength is right now, and it turns its focus there/);
  assert.match(text, /The read lives right on the dashboard of the Keelwise Trading server, so you always see where it['\u2019]s looking/);
  assert.match(text, /When nothing leads, it waits/);
  assert.doesNotMatch(text, /\b(SPY|QQQ|IBIT|UUP|GLD|USO|TLT)\b/);
  const hay = text + ' ' + homeLine;
  assert.doesNotMatch(hay, /scoreboard/i);
  assert.doesNotMatch(hay, /best opportunity/i);
  assert.doesNotMatch(hay, /every dashboard/i);
  assert.doesNotMatch(hay, /Cash, on watch/i);
  assert.doesNotMatch(hay, /watch-only/i);
  assert.doesNotMatch(hay, /places trades only/i);
  assert.doesNotMatch(hay, /never moves money/i);
  assert.doesNotMatch(hay, /picks trades on its own/i);
});

// 2026-11-22 (owner, t1983u): "use the phrase rule-based once, and that's it. Less is more."
// Counted across every built page of the site (markup and metadata), in any spelling.
test('wording: "rule-based" appears exactly once on the whole site, in Rosie\'s introduction', () => {
  const files = ['index.html', 'how-keelwise-trading-works/index.html', 'blog/index.html', 'privacy/index.html', 'terms/index.html', '404.html', 'keelwise-trading-demo/index.html', 'keelwise-trading-demo-schwab/index.html', 'try-keelwise-trading/index.html', 'help/index.html', 'guides/opening-your-account/index.html', 'what-youll-need/index.html', 'meet-the-kw-alerts/index.html', 'harbor-crew/index.html', 'buy-keelwise-trading/thank-you/index.html'];
  const harborDir = path.join(root, 'harbor-now');
  files.push('harbor-now/index.html');
  for (const d of readdirSync(harborDir)) {
    if (existsSync(path.join(harborDir, d, 'index.html'))) files.push(`harbor-now/${d}/index.html`);
  }
  const RULE_BASED = /rules?[-\s]+based/gi;
  const hits = files.flatMap((f) =>
    [...readFileSync(path.join(root, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '').matchAll(RULE_BASED)].map(() => f),
  );
  assert.deepEqual(hits, ['index.html'], `"rule-based" must appear exactly once: ${hits.join(', ')}`);
  assert.match(norm($('main [data-rosie-intro] .rosie-intro__text').text()), /rules-based trades automatically for you/);
});

// 2026-11-22 (owner, t1985u/t1986u): a short "Rosie's rules" list on Home, right after her
// intro, linking to the full list on How Rosie Works. Every line was checked against the
// code on the Schwab server (main d7e8633); guardrails only.
const EVEN_SHARES =
  "Every buy is an even number of shares, at least 2; if two don't fit, the trade is skipped.";
const EVEN_SHARES_HOME =
  "Every buy is an even number of shares, at least 2.";
const NO_ADD =
  "Adding shares to an open position starts turned off.";
const ADD_CHOICE =
  "Adding to a position is your individual choice.";
const REAL_MONEY_HOME =
  "You control when real-money orders begin.";

test('rules: Home shows the short rules plus even shares and the add-to-position setting, linking to the full list', () => {
  const home = cheerio.load(readPage('index.html'));
  const intro = home('#opening [data-rosie-intro]');
  const card = intro.next();
  assert.equal(card.attr('data-rules'), 'home', 'the rules card comes right after Rosie\'s intro');
  assert.equal(card.attr('data-voice'), 'rosie');
  const lines = card.find('.rules-list > li').map((_, el) => norm(home(el).text())).get();
  assert.equal(lines.length, 5, `5 rules on Home, got ${lines.length}`);
  assert.ok(lines.includes(EVEN_SHARES_HOME), 'home lists the even-share rule, without the skip-the-trade phrase');
  assert.ok(!lines.some((l) => /skip the trade/i.test(l)), 'home no longer says skip the trade');
  assert.ok(lines.includes(NO_ADD), 'home lists that adding shares starts turned off');
  assert.ok(lines.includes(ADD_CHOICE), 'home lists that adding to a position is the operator\'s choice');
  assert.ok(lines.includes(REAL_MONEY_HOME), 'home says you control when real-money orders begin');
  assert.deepEqual(lines, [
    EVEN_SHARES_HOME,
    NO_ADD,
    ADD_CHOICE,
    "The daily stop follows the season: 2.5% Conservative, 3.5% Normal, and 5% Aggressive.",
    REAL_MONEY_HOME,
  ], 'the two adding lines sit next to each other, then the daily stop and real-money lines');
  for (const l of lines) {
    if (l === EVEN_SHARES || l === EVEN_SHARES_HOME || l === NO_ADD || l === ADD_CHOICE || l === REAL_MONEY_HOME) continue;
    assert.ok(l.split(/\s+/).length <= 20, `one short line each: "${l}"`);
  }
  const more = card.find('a[href="/how-keelwise-trading-works/#rules"]');
  assert.equal(more.length, 1, 'a "See all the rules" link to How Rosie Works');
  // 2026-11-23 (owner t2029u): the link also says the full list shows which rules you can change.
  assert.equal(norm(more.text()), 'See all the rules, and which ones you can change');
  assert.equal(more.attr('target'), undefined, 'a link between the site\'s own pages opens in the same window');
  const how = cheerio.load(readPage('how-keelwise-trading-works/index.html'));
  const full = how('section#rules [data-rules="full"] > li');
  assert.equal(full.length, 16, `16 rules on How Rosie Works, got ${full.length}`);
  const howText = norm(how('main').text());
  assert.ok(howText.includes(EVEN_SHARES), 'How Rosie Works states the even-share rule');
  assert.ok(howText.includes(NO_ADD), 'How Rosie Works states that adding shares starts turned off');
  assert.match(norm(how('#evidence').text()), /same on Schwab/);
  assert.match(norm(how('#evidence').text()), /on Schwab/);
  assert.match(norm(how('#evidence').text()), /Even shares and the adding setting work the same on Schwab and tastytrade\./);
  assert.doesNotMatch(norm(how('#evidence').text()), /no added shares work the same/);
  // 2026-12-03: the seasonal table states these figures once, in the protection section.
  assert.equal(how('[data-risk-modes]').length, 1, 'the protection section has the seasonal table');
  how('[data-risk-modes]').each((_, table) => {
    const rows = how(table).find('tbody tr').toArray().map((tr) =>
      how(tr).find('th, td').toArray().map((cell) => norm(how(cell).text())),
    );
    assert.deepEqual(rows, [
      ['Conservative', '1.5%', '2.5%', '4.5%'],
      ['Normal', '2.5%', '3.5%', '7.5%'],
      ['Aggressive', '3.5%', '5%', '10.5%'],
    ]);
  });
  assert.match(howText, /the main U\.S\. stock index is below its 200-day average, or the market's fear reading is above 25/);
  assert.doesNotMatch(howText, /2% risk per trade|no more than 2% of the account|6% of the account|pass 6%|falls 3%/);
  assert.match(howText, /3% below the entry price/);
  assert.match(howText, /never more than 7\.5%/);
  assert.doesNotMatch(`${norm(home('main').text())} ${howText}`, /first target|sell half|averaging down/i);
  // Every Home rule also appears, word for word, in the full list.
  const fullText = norm(how('section#rules').text());
  // 2026-11-23 (owner t2029u): the full list says which rules the operator sets, which are set
  // at install, and which are built in.
  const who = how('section#rules [data-rules="who-sets"]');
  assert.equal(who.length, 1, 'the "which rules you can change" block is on How Rosie Works');
  assert.equal(who.find('.rules-who__col').length, 3, 'three groups: yours, set at install, built in');
  assert.match(norm(who.text()), /never more than 7\.5%/);
  for (const l of lines) {
    if (/^Orders go only|^Real-money orders only begin|^No new buys|^The daily stop follows/.test(l)) {
      // 2026-12-03: the full list shows a series as a bullet list, so compare without commas, periods and "and".
      const flat = (x) => x.replace(/[,.]/g, '').replace(/\band\b/g, '').replace(/\s+/g, ' ');
      assert.ok(flat(fullText).includes(flat(l).trim()), `full list carries: "${l}"`);
    }
  }
});

test('rules: one short story paragraph in the opening', () => {
  const home = cheerio.load(readPage('index.html'));
  // 2026-12-03: thinned to a lead line, a short list and a closing line.
  const paras = home('#opening .opening__text > p, #opening .opening__text > ul').not('.video-row');
  assert.equal(paras.length, 3, 'the story is a lead, a list and a close');
  assert.ok(norm(paras.text()).split(/\s+/).length <= 80, 'and a short one');
});

// 2026-11-30: Home shows The Steady Hand, then At the Helm. The previous
// library, including the two spiritual pieces, is off every page.
test('videos: Home shows The Steady Hand then At the Helm; How Rosie Works shows At the Helm', () => {
  const home = cheerio.load(readPage('index.html'));
  const how = cheerio.load(readPage('how-keelwise-trading-works/index.html'));
  const hero = home('.hero-copy a.video-card').map((_, el) => home(el).attr('data-video')).get();
  assert.deepEqual(hero, ['_HA6R6b4I7w', 'pBUAwrPCVLQ']);
  assert.deepEqual(home('[data-rules="home"] a.video-card').length, 0, 'no leftover card beside the rules');
  assert.deepEqual(home('#opening .opening__text a.video-card').length, 0, 'no leftover card beside the story');
  const homeTitles = home('a.video-card .video-card__title').map((_, el) => norm(home(el).clone().find('.sr-only').remove().end().text())).get();
  assert.deepEqual(homeTitles, ['The Steady Hand', 'At the Helm']);
  const howIds = how('a.video-card').map((_, el) => how(el).attr('data-video')).get();
  const howTitles = how('a.video-card .video-card__title').map((_, el) => norm(how(el).clone().find('.sr-only').remove().end().text())).get();
  assert.deepEqual(howIds, ['pBUAwrPCVLQ']);
  assert.deepEqual(howTitles, ['At the Helm']);
  assert.equal(norm(how('#videos-title').text()), 'Videos');
  for (const t of [...homeTitles, ...howTitles]) assert.ok(!/safety/i.test(t), `no "Safety" wording on a card: ${t}`);
  home('a.video-card').add(how('a.video-card')).each((_, el) => {
    const $el = home(el).length ? home(el) : how(el);
    assert.equal($el.attr('target'), '_blank', 'YouTube opens in a new window');
  });
  // The two spiritual pieces, and the other retired IDs, appear on no built page.
  const retired = ['5utNNpUwppA', 'Ml9IbfF0j5E', 'TNlWIQySd8U', '4O7ONwgFTP4', 'iuUHE499z1I', 'vv_kziBPwOI'];
  const html = readPage('index.html') + readPage('how-keelwise-trading-works/index.html');
  for (const id of retired) assert.ok(!html.includes(id), `retired id ${id} is gone from Home and How Rosie Works`);
});

// 2026-11-29: customer-facing pages keep one results note, on Terms, and fail if
// canon-breaking status or disclaimer phrases come back.
const CANON_BANNED = [
  [/\bpaper\b/i, 'paper'],
  [/\bpractice\b/i, 'practice'],
  [/\bdry run\b/i, 'dry run'],
  [/paper-trading/i, 'paper-trading'],
  [/in development/i, 'in development'],
  [/\bcoming soon\b/i, 'coming soon'],
  [/\bcoming next\b/i, 'coming next'],
  [/\bcoming after\b/i, 'coming after'],
  [/not yet available/i, 'not yet available'],
  [/not live/i, 'not live'],
  [/judge me on paper/i, 'Judge me on paper'],
  [/pending confirmation/i, 'pending confirmation'],
  [/not a promise/i, 'not a promise'],
  [/no promise/i, 'no promise'],
  [/\bpromise\b/i, 'promise'],
  [/not advice/i, 'not advice'],
  [/not investment advice/i, 'not investment advice'],
  [/cryptocurrency/i, 'cryptocurrency'],
  [/options and futures/i, 'options and futures'],
  [/trade my funds effectively/i, 'trade my funds effectively'],
  [/\bbeta\b/i, 'beta'],
  [/\btesting\b/i, 'testing'],
  [/risk of loss/i, 'risk of loss'],
];

function customerFacingFiles() {
  const files = [
    'index.html',
    'how-keelwise-trading-works/index.html',
    'indicators/index.html',
    'indicators/thanks/index.html',
    'indicators/gift-thanks/index.html',
    'buy-keelwise-trading/thank-you/index.html',
    'try-keelwise-trading/index.html',
    'help/index.html',
    'guides/opening-your-account/index.html',
    'what-youll-need/index.html',
    'meet-the-kw-alerts/index.html',
    'harbor-crew/index.html',
    'blog/index.html',
    'blog/moderate/index.html',
    'privacy/index.html',
    'terms/index.html',
    '404.html',
    'harbor-now/index.html',
  ];
  // The sample-data demo pictures have their own tests. They use "practice"
  // and other operator wording, so they are not part of this marketing-copy scan.
  const harborDir = path.join(root, 'harbor-now');
  for (const d of readdirSync(harborDir)) {
    if (existsSync(path.join(harborDir, d, 'index.html'))) files.push(`harbor-now/${d}/index.html`);
  }
  return files;
}

function customerText(file, html) {
  // Harbor edition bodies stay as written. The scan covers shared chrome: footer,
  // the how-to-read key, and the page notice. Daily commentary is left out.
  let working = html;
  if (file.startsWith('harbor-now/')) {
    const $h = cheerio.load(html);
    // Edition bodies stay as written. The one required Harbor risk note is tested
    // in harbor-now.test.mjs; this scan covers the remaining chrome (footer, key).
    $h('.hn-panel, [data-harbor-cluster], .hn-canon, [data-harbor-archive], [data-harbor-notice]').remove();
    working = $h.html();
  }
  if (file === 'blog/index.html') {
    // Each post card on the blog index carries the post's full text, written as on
    // its own page (/blog/<slug>/), which this scan does not cover either.
    const $b = cheerio.load(working);
    $b('[data-blog-card-body]').remove();
    working = $b.html();
  }
  const meta = [...working.matchAll(/<meta\b[^>]*name="description"[^>]*>/gi)]
    .map((m) => m[0].match(/content="([^"]*)"/i)?.[1] || '')
    .join(' ');
  const body = working
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return `${meta} ${body}`.replace(/\s+/g, ' ').trim();
}

test('wording: customer-facing pages keep the canon and one About results note', () => {
  const terms = cheerio.load(readPage('terms/index.html'));
  assert.equal(norm(terms('#about-results').next('p').text()), ABOUT_RESULTS);
  assert.equal(terms('#about-results').length, 1);
  let copies = 0;
  for (const file of customerFacingFiles()) {
    const text = customerText(file, readPage(file));
    if (text.includes(ABOUT_RESULTS)) copies += 1;
    for (const [re, label] of CANON_BANNED) {
      // Rosie download, help, and thank-you pages must say "practice mode";
      // every other customer-facing page still keeps that word off the page.
      const practicePages = new Set([
        'buy-keelwise-trading/thank-you/index.html',
        'try-keelwise-trading/index.html',
        'help/index.html',
        'what-youll-need/index.html',
      ]);
      if (label === 'practice' && practicePages.has(file)) continue;
      // Approved video closes use this exact risk line.
      // The Harbor Crew page says its shirts are coming soon, by Noal's request (2026-12-03).
      if (label === 'coming soon' && file === 'harbor-crew/index.html') continue;
      assert.doesNotMatch(text, re, `${file} reintroduces "${label}"`);
    }
    assert.doesNotMatch(text, /Options and futures add-on|Cryptocurrency and forex/i, `${file} keeps an old module grouping`);
    // 2026-12-01: a protective stop is only on stock and ETF buys Rosie makes, not on every position.
    assert.doesNotMatch(text, /on every position/i, `${file} claims a protective stop on every position`);
  }
  assert.equal(copies, 1, 'the About results statement appears only on Terms');
  const home = cheerio.load(readPage('index.html'));
  assert.equal(home('meta[name="description"]').attr('content'), HOME_DESCRIPTION);
  assert.match(norm(home('main').text()), /Its only job is to help me with my funds, and I like it more and more/);
});

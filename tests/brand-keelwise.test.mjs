import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, mkdtempSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as cheerio from 'cheerio';

const OWNED = 'Keelwise Trading is a subsidiary of LIME Signalworks LLC.';
const COPYRIGHT = '© 2026 LIME Signalworks LLC.';
const FLAGSHIP_TRADING = 'The Keelwise Trading server is the flagship product of LIME Signalworks, LLC.';
// 2026-12-08 (Noal, 2:34 PM): in the KW footer flagship line, "LIME Signalworks, LLC" links to https://limesignalworks.com.
const FLAGSHIP_LINKED = 'The Keelwise Trading server is the flagship product of <a href="https://limesignalworks.com" target="_blank" rel="noopener noreferrer">LIME Signalworks, LLC</a>.';
const WELCOME_BACK = 'Welcome to <strong>Keelwise Trading server</strong>, exclusive automated trading operator, with attitude, from LIME Signalworks.';
const LOGO_LINK = '<a class="masthead__logo-link" href="https://www.limesignalworks.com/" target="_blank" rel="noopener noreferrer">';
const HOW_INSTALLS = 'LIME Signalworks installs Keelwise Trading with you on your computer.';
const EDU_LINE = 'LIME Signalworks is an education service. We teach written trading rules in plain words, and the Keelwise Trading server is one of the tools our students use to put those lessons to work.';
// 2026-12-14 (Gump, #291 review): the KW Home Organization sameAs keeps the literal LIME link.
const HOME_SAMEAS_LIME = '61596691006977","https://www.limesignalworks.com/"';
// Dec 14 starts-small post: the approved draft's closing line keeps its LIME Signalworks link (brands protect list).
const STARTS_SMALL_LIME_LINK = 'Learn more about LIME Signalworks: https://www.limesignalworks.com/';
const PROTECT = ['Keelwise Trading, a product of LIME Signalworks Enterprise', 'LIME Signalworks may earn a reward when you sign up through some of these links.', 'harbor@keelwisetrading.com', FLAGSHIP_LINKED, FLAGSHIP_TRADING, WELCOME_BACK, LOGO_LINK, HOME_SAMEAS_LIME, HOW_INSTALLS, EDU_LINE, STARTS_SMALL_LIME_LINK];
const out = mkdtempSync(path.join(os.tmpdir(), 'kw-brand-'));
execFileSync('node', ['scripts/build-brand.mjs', 'keelwise', out], { stdio: 'pipe' });

function* walk(d) {
  for (const n of readdirSync(d)) {
    const p = path.join(d, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}
const textFiles = [...walk(out)].filter((f) => /\.(html|xml|txt|json|js|php|css)$|\.htaccess$/.test(f) && !f.includes(`${path.sep}shots${path.sep}`));

test('keelwise build: every remaining LIME Signalworks mention is the subsidiary line or a kept legal sentence', () => {
  const legalOk = [
    'LIME Signalworks LLC makes the Keelwise Trading server, trading software that runs on your own Windows PC, and this website, keelwisetrading.com.',
    'These terms cover this website and the Keelwise Trading server, trading software from LIME Signalworks LLC that runs on your own Windows PC.',
  ];
  for (const f of textFiles) {
    let t = readFileSync(f, 'utf8').split(OWNED).join('');
    t = t.split(COPYRIGHT).join('');
    for (const s of legalOk) t = t.split(s).join('');
    for (const s of PROTECT) t = t.split(s).join('');
    assert.doesNotMatch(t, /lime ?signal ?works/i, `${f} still names LIME Signalworks`);
  }
});

test('keelwise build: the twin-site same-pages sentence is gone', () => {
  for (const f of textFiles) {
    const html = readFileSync(f, 'utf8');
    assert.doesNotMatch(html, /in the right place/i, `${f} still has the twin-site line`);
    assert.doesNotMatch(html, /carry the same pages/i, `${f} still has the twin-site line`);
  }
});

test('keelwise build: subsidiary line is in the footer and on privacy and terms', () => {
  for (const rel of ['index.html', 'harbor-now/index.html', 'indicators/index.html', 'privacy/index.html', 'terms/index.html']) {
    assert.ok(readFileSync(path.join(out, rel), 'utf8').includes(`<p class="foot__twin">${OWNED}</p>`), `${rel} footer`);
  }
  for (const rel of ['privacy/index.html', 'terms/index.html']) {
    assert.ok(readFileSync(path.join(out, rel), 'utf8').includes(`<p>${OWNED}</p>`), `${rel} body`);
  }
});

test('keelwise build: the welcome is one sentence and has no go-there-now button', () => {
  const html = readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.ok(html.includes(WELCOME_BACK), 'welcome sentence is kept verbatim');
  assert.doesNotMatch(html, /hero__welcome-back/);
  assert.doesNotMatch(html, /Hook up with Rosie Keelwise Trading now/);
  assert.doesNotMatch(html, /go there now/);
});

test('keelwise build: flagship line keeps the exact LIME Signalworks wording', () => {
  const indicatorsAndHarbor =
    'Keelwise Trading also offers the <a href="/indicators/">Keelwise Trading indicators</a> for TradingView. The daily market report,';
  for (const rel of ['index.html', 'indicators/index.html', 'harbor-crew/index.html', 'privacy/index.html']) {
    const html = readFileSync(path.join(out, rel), 'utf8');
    const note = html.match(/<p class="foot__note">([\s\S]*?)<\/p>/);
    assert.ok(note, `${rel} has a footer note`);
    const text = note[1].replace(/\s+/g, ' ').trim();
    assert.ok(text.startsWith(FLAGSHIP_LINKED), `${rel} must start with the exact flagship sentence, with LIME Signalworks, LLC linked; got: ${text}`);
    assert.match(text, /Keelwise Trading also offers the <a href="\/indicators\/">Keelwise Trading indicators<\/a> for TradingView/);
    assert.match(text, /The daily market report, <a class="anchor-link" href="\/harbor-now\/" data-harbor-link>Harbor Now<\/a>, is published on this site/);
    assert.doesNotMatch(html, /flagship product of Keelwise Trading/, `${rel} must not rewrite the flagship owner`);
  }
  const harbor = readFileSync(path.join(out, 'harbor-now/index.html'), 'utf8');
  const note = harbor.match(/<p class="foot__note">([\s\S]*?)<\/p>/);
  assert.ok(note, 'harbor-now has a footer note');
  const text = note[1].replace(/\s+/g, ' ').trim();
  assert.ok(text.startsWith(FLAGSHIP_LINKED), `harbor-now must start with the exact flagship sentence, with LIME Signalworks, LLC linked; got: ${text}`);
  assert.match(text, /Keelwise Trading also offers the <a href="\/indicators\/">Keelwise Trading indicators<\/a> for TradingView/);
  assert.match(text, /The daily market report, Harbor Now, is published on this site/);
  assert.ok(harbor.includes(`<p class="foot__twin">${OWNED}</p>`), 'subsidiary line stays');
});

test('keelwise build: copyright line is © 2026 LIME Signalworks LLC.', () => {
  for (const rel of ['index.html', 'harbor-now/index.html', 'indicators/index.html', 'privacy/index.html', 'terms/index.html']) {
    const html = readFileSync(path.join(out, rel), 'utf8');
    assert.ok(html.includes(`<p class="foot__copyright">${COPYRIGHT}</p>`), `${rel} copyright`);
    assert.doesNotMatch(html, /© 2026 Keelwise Trading/);
  }
});

test('keelwise build: brand, domain and no never-words in public copy', () => {
  const home = readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(home, /<title>Keelwise Trading \| /);
  assert.match(home, /og:site_name" content="Keelwise Trading"/);
  assert.match(home, /rel="canonical" href="https:\/\/www\.keelwisetrading\.com\/"/);
  for (const f of textFiles) {
    let t = readFileSync(f, 'utf8');
    assert.doesNotMatch(t, /\b(IBKR?|Interactive Brokers|Vercel|Redis|Cartel|Discord|Rechtman)\b/, f);
    assert.doesNotMatch(t, /Tastytrade|TastyTrade/, f);
    for (const s of PROTECT) t = t.split(s).join('');
    assert.doesNotMatch(t, /limesignalworks/i, f);
    assert.doesNotMatch(t, /harborcrew@keelwisetrading\.com/i, f);
  }
});

test('keelwise build: installer zip name has no _ib', () => {
  const NEW_ZIP = 'Rosie-Setup-sc-2c72a3d-d2d9f10-protected.zip';
  let seen = 0;
  for (const f of textFiles) {
    const t = readFileSync(f, 'utf8');
    assert.ok(!t.includes('_ib-'), `${path.relative(out, f)} still has _ib-`);
    if (t.includes(NEW_ZIP)) seen += 1;
  }
  assert.ok(seen >= 3, `new installer filename should appear on try-keelwise-trading, help, and thank-you (saw ${seen})`);
});

test('keelwise build: Harbor Now heading uses the full Keelwise Trading name', () => {
  const html = readFileSync(path.join(out, 'harbor-now/index.html'), 'utf8');
  assert.match(html, /Keelwise Trading Market Situation Report/);
  assert.doesNotMatch(html, /Keelwise Market Situation Report/);
});

test('keelwise build: brand artwork overrides the lighthouse and At the Helm thumbnail', () => {
  const paths = [
    'assets/img/lighthouse-poster.png',
    'assets/img/lighthouse-loop.mp4',
    'assets/img/video/pBUAwrPCVLQ.jpg',
    'keelwise-trading-demo/static/lighthouse-loop.mp4',
    'keelwise-trading-demo-schwab/static/lighthouse-loop.mp4',
  ];
  for (const rel of paths) {
    const built = readFileSync(path.join(out, rel));
    const lime = readFileSync(path.join(process.cwd(), rel));
    assert.ok(!built.equals(lime), `${rel} should not be the LIME original`);
  }
  const poster = readFileSync(path.join(out, 'assets/img/lighthouse-poster.png'));
  const brandPoster = readFileSync(path.join(process.cwd(), 'brands/keelwise/assets/img/lighthouse-poster.png'));
  assert.ok(poster.equals(brandPoster), 'poster matches the Keelwise override');
  const home = readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.doesNotMatch(home, /masthead__wordmark/);
  assert.match(home, /src="\/assets\/img\/lighthouse-loop\.mp4"/);
});

test('keelwise build: crew page keeps harbor@keelwisetrading.com', () => {
  const html = readFileSync(path.join(out, 'crew/index.html'), 'utf8');
  assert.match(html, /Meet the crew behind Keelwise Trading/);
  assert.match(html, /Keelwise Trading is Noal and a stunning crew of AI assistants that work 24\/7\./);
  assert.equal((html.match(/mailto:harbor@keelwisetrading\.com/g) || []).length, 2);
  assert.match(html, /Write to <a href="mailto:harbor@keelwisetrading\.com">harbor@keelwisetrading\.com<\/a>/);
  assert.doesNotMatch(html, /contact@limesignalworks\.com/);
  assert.doesNotMatch(html, /harborcrew@keelwisetrading\.com/);
  assert.doesNotMatch(html, /Shrimp/);
});

test('keelwise build: What you\'ll need page uses Keelwise Trading and keeps the LIME inbox', () => {
  const html = readFileSync(path.join(out, 'what-youll-need/index.html'), 'utf8');
  assert.match(html, /<title>What you’ll need \| Keelwise Trading/);
  assert.match(html, /<p class="label rule-after">Keelwise Trading<\/p>/);
  assert.match(html, /canonical" href="https:\/\/www\.keelwisetrading\.com\/what-youll-need\//);
  assert.equal((html.match(/mailto:harbor@keelwisetrading\.com/g) || []).length, 1);
  assert.match(html, /<p class="foot__twin">Keelwise Trading is a subsidiary of LIME Signalworks LLC\.<\/p>/);
  assert.doesNotMatch(html, /harborcrew@keelwisetrading\.com/);
  assert.match(html, /src="\/assets\/video\/what-youll-need\.mp4"/);
});

test('keelwise build: Meet the KW alerts page uses Keelwise Trading™ and keeps the LIME inbox', () => {
  const html = readFileSync(path.join(out, 'meet-the-kw-alerts/index.html'), 'utf8');
  assert.match(html, /<title>Meet the KW alerts \| Keelwise Trading/);
  assert.match(html, /<p class="label rule-after" data-kw-alerts-eyebrow>Keelwise Trading™<\/p>/);
  assert.match(html, /canonical" href="https:\/\/www\.keelwisetrading\.com\/meet-the-kw-alerts\//);
  assert.equal((html.match(/mailto:harbor@keelwisetrading\.com/g) || []).length, 0);
  assert.match(html, /harbor@keelwisetrading\.com/);
  assert.match(html, /href="#contact">Write to us/);
  // 2026-12-03 (thin copy, pass 2): the page body no longer repeats the "right place" line; the footer keeps the owner line below.
  assert.match(html, /<p class="foot__twin">Keelwise Trading is a subsidiary of LIME Signalworks LLC\.<\/p>/);
  const body = html.replace(/<footer[\s\S]*?<\/footer>/, '');
  assert.doesNotMatch(body, /Keelwise Trading is a subsidiary of LIME Signalworks LLC/);
  assert.doesNotMatch(html, /harborcrew@keelwisetrading\.com/);
  assert.match(html, /src="\/assets\/video\/meet-the-kw-alerts\.mp4"/);
});


test('keelwise build: Meet Harbor Now video stays on the Harbor Now page', () => {
  const html = readFileSync(path.join(out, 'harbor-now/index.html'), 'utf8');
  assert.match(html, /Read market updates three times a day: the open, midday, and after the close../);
  assert.match(html, /data-meet-harbor-now/);
  assert.match(html, /thumbnailUrl":"https:\/\/www\.keelwisetrading\.com\/harbor-now\/meet-harbor-now-poster\.png"/);
  assert.match(html, /<h2 class="hn-h">Meet Harbor Now \(1:23\)<\/h2>/);
  assert.match(html, /src="\/harbor-now\/meet-harbor-now\.mp4"/);
  assert.match(html, /poster="\/harbor-now\/meet-harbor-now-poster\.png"/);
  assert.match(html, /A short look at Harbor Now, the Keelwise Trading daily market report\./);
  assert.match(html, /contentUrl":"https:\/\/www\.keelwisetrading\.com\/harbor-now\/meet-harbor-now\.mp4"/);
  assert.doesNotMatch(html, /LIME Signalworks daily market report/);
  assert.ok(existsSync(path.join(out, 'harbor-now/meet-harbor-now.mp4')));
  assert.ok(existsSync(path.join(out, 'harbor-now/meet-harbor-now-poster.png')));
});

test('keelwise build: the home sentence reads plainly and no site page has Keelwise standing alone', () => {
  const home = readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.ok(home.includes('<li>Keelwise Trading installs on your computer and sets your rules.</li>'));
  assert.doesNotMatch(home, /Keelwise Trading installs Keelwise Trading/);
  // Noal, 2026-12-07 (change 20): Keelwise never stands alone. Web addresses (keelwisetrading.com) are exempt;
  // the Products page belongs to the Products owner and is checked separately.
  const bad = [];
  for (const f of textFiles.filter((x) => x.endsWith('.html') && !x.includes(path.sep + 'products' + path.sep))) {
    const $ = cheerio.load(readFileSync(f, 'utf8'));
    $('script,style').remove();
    const text = $.root().text().replace(/\s+/g, ' ');
    const attrs = ['og:description', 'description', 'og:title', 'twitter:title', 'twitter:description'].map((n) => $('meta[name="' + n + '"], meta[property="' + n + '"]').attr('content') || '').join(' ');
    if (/Keelwise(?!\s+Trading|trading\.com)/i.test(text + ' ' + attrs)) bad.push(path.relative(out, f));
  }
  assert.deepEqual(bad, []);
});

test('keelwise build: the "He built" story line reads plainly (Jenny, 2026-12-07)', () => {
  const home = readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.ok(home.includes('He built Keelwise Trading for himself, and now you can have it too.'));
  assert.doesNotMatch(home, /he built Keelwise Trading so you can have Keelwise Trading too/);
});

test('keelwise build: home "rules in plain words" card and "Rosie pricing" block are hover panels, collapsed by default', () => {
  const $ = cheerio.load(readFileSync(path.join(out, 'index.html'), 'utf8'));
  for (const sel of ['[data-rules="home"]', '[data-pricing-panel]']) {
    const panel = $(sel);
    assert.equal(panel.length, 1, sel);
    assert.ok(panel.hasClass('hover-panel'), sel + ' is a hover panel');
    assert.equal(panel.find('> .hover-panel__heading').length, 1, sel + ' heading');
    assert.ok(panel.find('> .hover-panel__body').text().trim().length > 0, sel + ' body');
  }
  assert.equal($('[data-rules="home"] > .hover-panel__heading #rules-card-title').text().trim(), 'The rules of the Keelwise Trading server, in plain words');
  assert.equal($('[data-pricing-panel] > .hover-panel__heading .label').text().trim(), 'Pricing for the Keelwise Trading server');
  assert.equal($('[data-pricing-panel] > .hover-panel__body [data-pricing-table]').length, 1, 'the price table is inside the panel body');
});

test('keelwise build: indicators FAQ and the four plan cards are hover panels, and each Stripe button stays visible', () => {
  const $ = cheerio.load(readFileSync(path.join(out, 'indicators/index.html'), 'utf8'));
  const faq = $('.faq__item');
  assert.equal(faq.length, 1);
  assert.ok(faq.hasClass('hover-panel'));
  const plans = $('[data-plan-panel]');
  assert.equal(plans.length, 4);
  plans.each((_, el) => {
    const p = $(el);
    assert.ok(p.hasClass('hover-panel'));
    assert.ok(p.find('> .hover-panel__heading .price-hero__amount').text().trim().length > 0, 'price stays visible');
    assert.equal(p.find('.hover-panel__body a[data-checkout]').length, 0, 'the buy button is not hidden in the folding note');
    const btn = p.find('> p.btn-row > a[data-checkout]');
    assert.equal(btn.length, 1, 'the Stripe buy button is a direct child of the card, always visible');
    assert.equal(btn.length, 1);
    assert.ok(btn.attr('href').startsWith('https://buy.stripe.com/'));
  });
});

// 2026-12-08 (Noal): the word Rosie, and she/her for the server, are not on the website anywhere. This checks the
// BUILT Keelwise site (the one visitors get): title, words-carrying attributes, JSON-LD and page text, every page.
test('keelwise build: no visible "Rosie" and no she/her/hers/herself for the server, anywhere, zero exceptions', () => {
  // Waiting on Bubba's open PR #196, which renames the ROSIE switch label on the two demo dashboards to SERVER.
  // Those lines (and only those) are tolerated until then; the PR deletes this list.
  const DEMO_LABELS = [/ROSIE: (ON|OFF)/g, /POWER, ROSIE and (ROUTE|the route)/g, /POWER \/ ROSIE \/ ROUTE/g, /Power → Rosie → Arm/g, /POWER on, ROSIE on/g, /^ROSIE$/g];
  const squash = (x) => x.replace(/\s+/g, ' ').trim();
  const rosie = [];
  const pron = [];
  for (const f of walk(out)) {
    if (!f.endsWith('.html')) continue;
    const rel = path.relative(out, f).split(path.sep).join('/');
    const $ = cheerio.load(readFileSync(f, 'utf8'));
    const strings = [squash($('title').first().text())];
    for (const attr of ['alt', 'title', 'content', 'aria-label', 'placeholder']) {
      $('[' + attr + ']').each((_, el) => { const v = squash($(el).attr(attr) || ''); if (v && !/^https?:\/\//i.test(v)) strings.push(v); });
    }
    $('script[type="application/ld+json"]').each((_, el) => {
      for (const m of ($(el).html() || '').matchAll(/"((?:[^"\\]|\\.)*)"/g)) { const v = squash(m[1]); if (v && !/^https?:\/\//i.test(v)) strings.push(v); }
    });
    $('script, style, noscript').remove();
    for (const chunk of ($.root().html() || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '\n').split('\n')) { const v = squash(chunk); if (v) strings.push(v); }
    for (let v of strings) {
      v = cheerio.load('<p>' + v + '</p>').text();
      if (/rosie/i.test(v)) {
        if (/^keelwise-trading-demo/.test(rel)) for (const re of DEMO_LABELS) v = v.replace(re, ' ');
        if (/rosie/i.test(v)) rosie.push(rel + ': ' + v.slice(0, 160));
      }
      // "Ms. Chocolate" is a real teammate on the crew page, and "Hims & Hers" is a company name: neither is the server.
      const w = v.replace(/Hims & Hers/g, ' ').replace('She checks the charts through the day and answers the technical questions.', ' ');
      if (/\b(she|her|hers|herself)\b/i.test(w)) pron.push(rel + ': ' + v.slice(0, 160));
    }
  }
  assert.deepEqual(rosie, [], 'visible Rosie in the built Keelwise site:\n' + rosie.join('\n'));
  assert.deepEqual(pron, [], 'she/her in the built Keelwise site:\n' + pron.join('\n'));
});

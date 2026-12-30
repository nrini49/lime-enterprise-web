/**
 * Harbor Now: the daily market report pages under /harbor-now/.
 * Validates the build of data/harbor/*.data.json into harbor-now/ (run after `npm run build`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, mkdtempSync, mkdirSync, cpSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import {
  HARBOR_NOTICE,
  DROPPED_FIELDS,
  buildHarbor,
  prettyDate,
  longDate,
  publicClusterLine,
  publicEdition,
  scrub,
  looksDirective,
  adviceHits,
  HarborVoiceError,
  VOICE_DIR,
  CANON_REWRITTEN,
  APPROVED_WORDING,
  canonLines,
  pluralVoice,
  crewWording,
  tickerWords,
} from '../src/harbor.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'data', 'harbor');
const dates = readdirSync(dataDir)
  .filter((f) => /^\d{4}-\d{2}-\d{2}\.data\.json$/.test(f))
  .map((f) => f.slice(0, 10))
  .sort();
const raw = (d) => JSON.parse(readFileSync(path.join(dataDir, `${d}.data.json`), 'utf8'));
const voiceDir = path.join(root, VOICE_DIR);
const voice = (d) => {
  const f = path.join(voiceDir, `${d}.json`);
  if (!existsSync(f)) return { rewrites: {}, descriptive: [] };
  const v = JSON.parse(readFileSync(f, 'utf8'));
  return { rewrites: v.rewrites || {}, descriptive: v.descriptive || [] };
};
/** The edition as it renders: allowlisted and in the site's voice. */
const voiced = (d) => publicEdition(d, raw(d), voice(d));
const load = (rel) => cheerio.load(readFileSync(path.join(root, rel), 'utf8'));
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const pages = ['harbor-now/index.html', ...dates.map((d) => `harbor-now/${d}/index.html`)];
const homepage = cheerio.load(readFileSync(path.join(root, 'index.html'), 'utf8'));

/** Visible text: what a reader sees, without scripts or screen-reader-only copy. */
const visible = ($) => {
  const c = cheerio.load($.html());
  c('script, style').remove();
  return norm(c('body').text());
};

// After PR #106 (2026-12-03) new close editions use the three funds in data/harbor-config.json.
// Editions published before that date still carry DIA. The table renderer already skips a missing fund;
// these helpers keep the tests in step with that rule instead of assuming every page still has four rows.
const harborConfig = JSON.parse(readFileSync(path.join(root, 'data/harbor-config.json'), 'utf8'));
const LIVE_INDEX_FUNDS = harborConfig.index_funds.map((f) => f.symbol);
const DIA_DROPPED_ON = '2026-12-03';
const expectedMarketSymbols = (d) => (d >= DIA_DROPPED_ON ? LIVE_INDEX_FUNDS : ['SPY', 'QQQ', 'DIA', 'IWM']);

// The index leads with a News-to-Sectors brief only when that brief is dated after the latest close edition
// (src/harbor.mjs). Once a later close lands, the brief stays on its dated page.
const briefDates = readdirSync(dataDir)
  .filter((f) => /^\d{4}-\d{2}-\d{2}\.brief\.json$/.test(f))
  .map((f) => f.slice(0, 10))
  .sort();
const latestClose = dates.at(-1);
const briefsOnIndex = briefDates.filter((d) => d > latestClose);

const assertDec2Brief = (brief, label) => {
  assert.equal(brief.length, 1, `${label} has one brief`);
  const text = norm(brief.text());
  assert.match(text, /News to Sectors, Wed, Dec 2/);
  assert.match(text, /Typically up: Energy has typically gone up about 2% that day, about 9 out of 10 times/);
  assert.match(text, /Most other sectors and the S&P 500 have typically finished a little higher, about 6 out of 10 times, with Real Estate and airlines about a coin flip/);
  assert.match(text, /Airlines finished higher about 5 out of 10 times/);
  assert.doesNotMatch(text, /Real Estate and airlines were about a coin flip/);
  assert.doesNotMatch(text, /on big oil-up days/);
  assert.doesNotMatch(text, /Typically down: Airlines/);
  assert.match(text, /Typically up: Health Care has typically finished a little higher on Fed hike days, about 6 out of 10 times/);
  assert.match(text, /On days the Fed has raised rates, the S&P 500 has typically finished a little lower, going up about 4 out of 10 times/);
  assert.match(text, /The day before the announcement, it has typically drifted a little higher, about 6 out of 10 times/);
  assert.match(text, /That pattern is for the announcement day itself, December 9, and for the day before it, not for today/);
  assert.match(text, /On monthly jobs-report days, the S&P 500 has typically been only a little changed, finishing higher about 6 out of 10 times/);
  assert.match(text, /There is no measured count yet for this kind of headline/);
  assert.doesNotMatch(text, /Typically down: Information Technology has typically gone down/);
  assert.match(text, /Bottom line: Energy typically up, about 9 out of 10 times; most other sectors and the S&P 500 typically a little higher, with Real Estate and airlines about a coin flip/);
  assert.doesNotMatch(text, /general education note/);
  assert.doesNotMatch(text, /History, not advice/);
  assert.equal(brief.find('.hn-brief__bottom').length, 1, `${label} has a bottom line`);
  assert.doesNotMatch(text, /\b(XLE|XLI|XLY|XLF|XLK|XLU|XLRE|SPY|QQQ)\b/);
  assert.doesNotMatch(text, /\b(helps|weighs on|often helps)\b/i);
};

test('harbor: the copied lime-web-public archive is 47 editions; anything newer comes from the daily publisher', () => {
  const legacy = dates.filter((d) => !raw(d).schema);
  assert.equal(legacy.length, 47);
  assert.equal(legacy[0], '2026-07-13');
  assert.equal(legacy.at(-1), '2026-09-29');
  for (const d of dates.filter((x) => raw(x).schema)) {
    assert.equal(raw(d).schema, 'rosie-daily-v1', `${d}: unknown schema`);
    assert.ok(d > '2026-09-29', `${d}: a generated edition must be newer than the archive`);
  }
});

test('harbor: the index and every archive date have a built page', () => {
  assert.ok(existsSync(path.join(root, 'harbor-now/index.html')), 'harbor-now/index.html is built');
  for (const d of dates) {
    assert.ok(existsSync(path.join(root, `harbor-now/${d}/index.html`)), `missing page for ${d}`);
  }
  const built = readdirSync(path.join(root, 'harbor-now')).filter((f) => /^\d{4}-/.test(f)).sort();
  for (const d of dates) {
    assert.ok(built.includes(d), `no page without a close edition: ${d}`);
  }
  const sidecarDates = readdirSync(dataDir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.(midday|brief)\.json$/.test(f))
    .map((f) => f.slice(0, 10));
  const inHarborPageDates = existsSync(path.join(root, 'data', 'today-in-the-harbor'))
    ? readdirSync(path.join(root, 'data', 'today-in-the-harbor'))
        .filter((f) => /^\d{4}-\d{2}-\d{2}-(overnight|midday|rollup)\.md$/.test(f))
        .map((f) => f.slice(0, 10))
    : [];
  for (const d of built) {
    assert.ok(
      dates.includes(d) || sidecarDates.includes(d) || inHarborPageDates.includes(d),
      `page without a data, sidecar or in-harbor file: ${d}`,
    );
  }
});

test('harbor: a News-to-Sectors brief renders on the index and its dated page, with no tickers', () => {
  const $index = load('harbor-now/index.html');
  const $page = load('harbor-now/2026-12-02/index.html');
  assertDec2Brief($page('[data-harbor-brief]'), 'dated page');
  assert.ok(existsSync(path.join(root, 'harbor-now/2026-12-02/index.html')));

  // The index shows a brief only while that brief is newer than the latest close edition.
  if (briefsOnIndex.includes('2026-12-02')) {
    assertDec2Brief($index('[data-harbor-brief]'), 'index');
    assert.equal($index('[data-harbor-brief]').attr('id'), 'news-to-sectors');
  } else {
    assert.equal($index('[data-harbor-brief]').length, 0, 'index has no brief once a later close edition exists');
  }
  assert.equal($index('[data-harbor-brief]').length, briefsOnIndex.length, 'index brief count matches briefs dated after the latest close');
});

test('harbor: the index lists every edition, newest first, each linking to its page', () => {
  const $ = load('harbor-now/index.html');
  const hrefs = $('[data-harbor-archive] a[data-harbor-edition]')
    .map((_, el) => $(el).attr('href'))
    .get();
  const inHarborDates = existsSync(path.join(root, 'data', 'today-in-the-harbor'))
    ? readdirSync(path.join(root, 'data', 'today-in-the-harbor'))
        .filter((f) => /^\d{4}-\d{2}-\d{2}-(overnight|midday|rollup)\.md$/.test(f))
        .map((f) => f.slice(0, 10))
    : [];
  const sidecarDates = readdirSync(dataDir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.(midday|brief)\.json$/.test(f))
    .map((f) => f.slice(0, 10));
  const archiveDates = [...new Set([...dates, ...sidecarDates, ...inHarborDates])].sort();
  assert.deepEqual(hrefs, [...archiveDates].reverse().map((d) => `/harbor-now/${d}/`));
});

test('harbor: the latest edition is featured with its date shown clearly', () => {
  const $ = load('harbor-now/index.html');
  const latest = dates.at(-1);
  const stamp = $('[data-harbor-date] time');
  assert.equal(stamp.attr('datetime'), latest);
  assert.equal(norm(stamp.text()), longDate(latest));
  assert.equal(norm($('[data-harbor-latest] .hn-title').first().text()), voiced(latest).title);
});

test('harbor: every page carries the exact notice once, visible at the top of the main content', () => {
  for (const rel of pages) {
    const $ = load(rel);
    const n = $('[data-harbor-notice]');
    assert.equal(n.length, 1, `${rel}: exactly one notice block`);
    assert.equal(n.is('details'), false, `${rel}: notice is visible, not a folded panel`);
    assert.equal(norm(n.text()), HARBOR_NOTICE, `${rel}: notice wording`);
    assert.equal(n.closest('main').length, 1, `${rel}: notice sits in the main content`);
    // It comes before the report content.
    const order = $('main').find('[data-harbor-notice], [data-harbor-table]').map((_, el) => $(el).is('[data-harbor-notice]')).get();
    assert.equal(order[0], true, `${rel}: notice precedes the report`);
  }
});

test('harbor: the risk note appears only once per page, in the top notice', () => {
  const riskRe = /history,\s*not advice|trading has risk|shared for learning|general education note|not a recommendation to take any position/gi;
  for (const rel of pages) {
    const $ = load(rel);
    const notice = $('[data-harbor-notice]');
    assert.equal(norm(notice.text()), HARBOR_NOTICE, `${rel}: top notice wording`);
    const noticeHits = (notice.html() || '').match(riskRe) || [];
    assert.equal(noticeHits.length, 1, `${rel}: the top notice carries the one risk line (${noticeHits.join(' | ')})`);
    const rest = cheerio.load($.html());
    rest('[data-harbor-notice]').remove();
    assert.doesNotMatch(rest.html() || '', riskRe, `${rel}: no risk closer outside the top notice`);
  }
});

test('harbor: pages are indexable, and only because the notice is present', () => {
  for (const rel of pages) {
    const $ = load(rel);
    assert.equal($('meta[name="robots"]').attr('content'), 'index, follow', rel);
    assert.equal($('[data-harbor-notice]').length, 1, `${rel}: indexable page without the notice`);
  }
});

test('harbor: each edition page shows its own date and its market table', () => {
  for (const d of dates) {
    const $ = load(`harbor-now/${d}/index.html`);
    const stamp = $('[data-harbor-date] time');
    assert.equal(stamp.attr('datetime'), d);
    assert.equal(norm(stamp.text()), longDate(d));
    assert.ok($('title').text().includes(prettyDate(d)), `${d}: title names the date`);
    assert.equal($('h1').length, 1, `${d}: one h1`);
    const syms = $('[data-harbor-table] tbody th .sym').map((_, el) => $(el).attr('data-symbol') || $(el).text()).get();
    assert.deepEqual(syms, expectedMarketSymbols(d), `${d}: market table`);
    const r = raw(d);
    const text = visible($);
    // Legacy editions carry prices; daily editions in words mode carry none.
    for (const k of ['spy', 'qqq', 'dia', 'iwm']) {
      if (r.weather[k]?.price) assert.ok(text.includes(r.weather[k].price), `${d}: ${k} price`);
    }
    assert.ok(text.includes('Surface Noise'), `${d}: surface noise`);
    assert.ok(!/crowd's mood|the pros are/i.test(text), `${d}: no crowd or public/pros line`);
    assert.ok(!$.html().includes('<dt>Sentiment</dt>'), `${d}: no Sentiment row`);
    const ed = voiced(d);
    assert.ok(text.includes(ed.volatility), `${d}: VIX line`);
    assert.ok(text.includes(ed.tone), `${d}: tone`);
  }
});

test('harbor: account, broker, mission, checklist and closing-line fields never render', () => {
  for (const d of dates) {
    const r = raw(d);
    const $ = load(`harbor-now/${d}/index.html`);
    const html = $.html();
    const text = visible($);
    for (const field of ['account', 'checklist']) {
      for (const line of r[field] || []) {
        assert.ok(!text.includes(line), `${d}: ${field} line rendered: ${line}`);
      }
    }
    if (r.body_muted) assert.ok(!text.includes(r.body_muted), `${d}: body_muted rendered`);
    if (r._sources) assert.ok(!text.includes(String(r._sources).slice(0, 40)), `${d}: _sources rendered`);
    for (const word of [
      /broker status/i, /schwab/i, /\bIB\b/, /interactive brokers/i, /mission for today/i,
      /account &(amp;)? behavior stance/i, /operations checklist/i, /behavior rule/i,
      /overnight positions/i, /rosie is the pilot/i, /admiral/i,
    ]) {
      assert.ok(!word.test(text), `${d}: dropped material on the page: ${word}`);
    }
    assert.ok(!/\bD?U\d{5,}\b|\b\d{7,}\b/.test(html.replace(/\?v=[^"'\s>]*/g, '')), `${d}: account-number shape in the page`);
  }
});

test('harbor: the drop list documents exactly the non-public fields', () => {
  assert.deepEqual(
    Object.keys(DROPPED_FIELDS).sort(),
    ['_sources', 'account', 'body_muted', 'checklist', 'cluster clauses', 'cluster["Behavior rule: …"]'].sort(),
  );
});

test('harbor: cluster lines keep the description and lose directives', () => {
  assert.equal(publicClusterLine('Behavior rule: do not chase a range, wait for the break'), null);
  assert.equal(
    publicClusterLine('Secondary catalyst: Lennar (LEN) is scheduled to report tomorrow; review the event, do not chase it'),
    'Secondary catalyst: Lennar (LEN) is scheduled to report tomorrow',
  );
  assert.equal(
    publicClusterLine('Leadership lane: QQQ rose 0.20%, the only tracked fund higher; SPY, DIA, and IWM declined'),
    'Leadership lane: QQQ rose 0.20%, the only tracked fund higher; SPY, DIA, and IWM declined',
  );
  assert.equal(scrub('Account U1234567 and DU7654321'), 'Account [redacted] and [redacted]');
});

test('harbor: pages never show a late, overdue, or resume note, and fresh.js is not built', async () => {
  const { canonical, pages: sitePages } = JSON.parse(readFileSync(path.join(root, 'data/homepage.json'), 'utf8'));
  const tmp = mkdtempSync(path.join(tmpdir(), 'harbor-'));
  mkdirSync(path.join(tmp, 'data'), { recursive: true });
  cpSync(path.join(root, 'data', 'market-calendar.json'), path.join(tmp, 'data', 'market-calendar.json'));
  cpSync(dataDir, path.join(tmp, 'data', 'harbor'), { recursive: true });
  cpSync(voiceDir, path.join(tmp, VOICE_DIR), { recursive: true });
  const check = (rels) => {
    for (const rel of rels) {
      const html = readFileSync(path.join(tmp, rel), 'utf8');
      const $ = cheerio.load(html);
      assert.equal($('[data-harbor-resume]').length, 0, `${rel}: no resume line`);
      assert.equal($('[data-harbor-fresh]').length, 0, `${rel}: no freshness slot`);
      assert.equal($('script[src="/harbor-now/fresh.js"]').length, 0, `${rel}: no freshness script`);
      assert.equal($('[data-harbor-stale]').length, 0, `${rel}: no stale note`);
      assert.equal($('[data-harbor-notice]').length, 1);
      assert.doesNotMatch(html, /running late|Harbor Now is behind|resume soon|data-harbor-fresh/i, rel);
    }
  };
  const res1 = await buildHarbor(tmp, canonical, { pages: sitePages });
  assert.equal(res1.resume, !dates.some((d) => raw(d).schema));
  assert.equal(existsSync(path.join(tmp, 'harbor-now', 'fresh.js')), false, 'fresh.js is not generated');
  const sample = JSON.parse(readFileSync(path.join(root, 'tests', 'fixtures', 'harbor-daily-2026-11-24.words.json'), 'utf8'));
  writeFileSync(path.join(tmp, 'data', 'harbor', '2026-11-24.data.json'), JSON.stringify(sample));
  const res2 = await buildHarbor(tmp, canonical, { pages: sitePages });
  const expectLatest = [...dates, '2026-11-24'].sort().at(-1);
  assert.equal(res2.resume, false);
  assert.equal(res2.latest, expectLatest);
  const legacyLatest = dates.filter((d) => !raw(d).schema).at(-1);
  check(['harbor-now/index.html', 'harbor-now/2026-11-24/index.html', `harbor-now/${legacyLatest}/index.html`]);
  assert.equal(existsSync(path.join(tmp, 'harbor-now', 'fresh.js')), false);
});

test('harbor: no signup, form, capture or alerts promise on any page', () => {
  for (const rel of pages) {
    const $ = load(rel);
    assert.equal(
      $('form, input, textarea, select, button').filter((_, el) => $(el).closest('[data-contact]').length === 0).length,
      0,
      `${rel}: no form controls outside the contact block`,
    );
    const text = visible($).toLowerCase();
    for (const phrase of ['subscribe', 'sign up', 'newsletter', 'notify me', 'get alerts', 'daily alerts', 'alert me', 'join the list']) {
      assert.ok(!text.includes(phrase), `${rel}: "${phrase}"`);
    }
    assert.ok(!/will (resume|return) on|back on [a-z]+ \d/i.test(text), `${rel}: no promised restart date`);
  }
});

test('harbor: every link and asset on the pages resolves to a built file', () => {
  const resolve = (href) => {
    const clean = href.split('#')[0].split('?')[0];
    const rel = clean.endsWith('/') ? `${clean}index.html` : clean;
    return path.join(root, rel.replace(/^\//, ''));
  };
  for (const rel of pages) {
    const $ = load(rel);
    const ids = new Set($('[id]').map((_, el) => $(el).attr('id')).get());
    $('a[href], link[href], script[src], img[src]').each((_, el) => {
      const ref = $(el).attr('href') || $(el).attr('src');
      if (/^data:/.test(ref)) return;
      if (el.tagName === 'link' && $(el).attr('rel') === 'canonical') {
        assert.match(ref, /^https:\/\/www\.limesignalworks\.com\/harbor-now\//, `${rel}: harbor canonical is a www URL`);
        return;
      }
      // 2026-12-07 (Noal): the masthead carries his right-justified "Join Keelwise Trading Today!!" link.
      if ($(el).hasClass('masthead__join')) {
        assert.equal(ref, 'https://www.keelwisetrading.com/', `${rel}: join link target`);
        assert.equal($(el).text(), 'Join Keelwise Trading Today!!');
        return;
      }
      // 2026-12-09 (owner): both header icons link back to https://www.limesignalworks.com/.
      if ($(el).hasClass('masthead__logo-link')) {
        assert.equal(ref, 'https://www.limesignalworks.com/', `${rel}: header icon link target`);
        return;
      }
      // 2026-12-09 (owner order): the Color Weather note in "How to read Harbor Now" links its TradingView script.
      if ($(el).closest('[data-color-weather]').length) {
        assert.equal(ref, 'https://www.tradingview.com/script/gLb4aN8w-KW-Color-Weather/', `${rel}: Color Weather link target`);
        assert.equal($(el).attr('target'), '_blank', `${rel}: Color Weather link opens in a new tab`);
        return;
      }
      assert.ok(!/^(https?:)?\/\//.test(ref), `${rel}: off-origin reference ${ref}`);
      if (ref.startsWith('#')) {
        assert.ok(ids.has(ref.slice(1)), `${rel}: anchor ${ref} has no target`);
        return;
      }
      assert.ok(ref.startsWith('/'), `${rel}: root-relative reference expected, got ${ref}`);
      assert.ok(existsSync(resolve(ref)), `${rel}: broken reference ${ref}`);
      const frag = ref.split('#')[1];
      if (frag) {
        const target = cheerio.load(readFileSync(resolve(ref), 'utf8'));
        assert.equal(target(`#${frag}`).length, 1, `${rel}: ${ref} fragment has no target`);
      }
    });
    const ids2 = $('[id]').map((_, el) => $(el).attr('id')).get();
    assert.equal(new Set(ids2).size, ids2.length, `${rel}: duplicate ids`);
  }
});

test('harbor: heading levels never skip on any page', () => {
  for (const rel of pages) {
    const $ = load(rel);
    const levels = $('h1, h2, h3, h4, h5, h6').map((_, el) => Number(el.tagName[1])).get();
    assert.equal(levels[0], 1, `${rel}: starts with h1`);
    levels.reduce((p, l) => {
      assert.ok(l <= p + 1, `${rel}: heading jumps h${p} to h${l}`);
      return l;
    }, 1);
  }
});

test('home: the footer links to the daily market report', () => {
  const link = homepage('[data-harbor-link]');
  assert.equal(link.length, 1);
  assert.equal(link.attr('href'), '/harbor-now/');
  assert.equal(norm(link.text()), 'Harbor Now');
  assert.equal(link.closest('footer').length, 1);
  const contact = homepage('#contact');
  assert.equal(norm(contact.find('.contact__title').first().text()), 'Contact the Harbor Team Today!');
});

test('redirects: /harbor-now is served here, /daily-alerts still redirects, raw data is not served', () => {
  const v = JSON.parse(readFileSync(path.join(root, 'scripts/redirects.json'), 'utf8'));
  const sources = v.redirects.map((r) => r.source);
  assert.ok(!sources.some((s) => s.startsWith('/harbor-now')), 'no /harbor-now redirect');
  const short = v.redirects.find((r) => r.source === '/harbor');
  assert.deepEqual(
    short && { destination: short.destination, permanent: short.permanent },
    { destination: '/harbor-now/', permanent: true },
    '/harbor and /harbor/ redirect to Harbor Now',
  );
  assert.ok(sources.includes('/daily-alerts'), '/daily-alerts behaviour unchanged');
  const data = v.redirects.find((r) => r.source === '/data/harbor/:path*');
  assert.ok(data, 'the unfiltered source JSON is not served from this site');
});

/* ---------- voice: descriptive, never advice ---------- */

/** Every source string that can reach a page, with the text it renders as. */
const renderedStrings = (d) => {
  const r = raw(d);
  const wx = r.weather || {};
  const v = voice(d);
  const out = [];
  const add = (field, src, project = (x) => x) => {
    if (src == null) return;
    const rendered = Object.hasOwn(v.rewrites, src) ? v.rewrites[src] : project(src);
    if (rendered != null) out.push({ field, src, rendered });
  };
  add('title', r.title);
  add('tag', r.tag);
  add('tone', wx.tone);
  add('volatility', wx.volatility);
  add('sentiment label', wx.sentiment?.label);
  add('sentiment', wx.sentiment?.qualifier);
  for (const k of ['spy', 'qqq', 'dia', 'iwm']) if (wx[k]) add(`${k} read`, wx[k].read);
  for (const c of r.cluster || []) add('cluster', c, publicClusterLine);
  return out;
};

/** Reader-facing Harbor text: the edition, the canon, the page copy. Legal disclaimers excluded. */
const harborText = ($) => {
  const c = cheerio.load($.html());
  c('script, style, [data-harbor-notice], .foot__disclaimer, .foot__twin, .blog-strip, [data-blog-strip-posts]').remove();
  // Human-written in-harbor editions and the Harbor feature have their own copy
  // checks (no dollars, no fund symbols, word-for-word feature text). They are
  // not Rosie templates, so the advice / "we" gates do not scan them.
  c('[data-harbor-in-harbor], [data-harbor-feature]').remove();
  return norm(c('body').text());
};

// Noal's examples, checked literally in addition to ADVICE_BANNED.
const NOAL_EXAMPLES = [
  /protect first/i, /protect-first/i, /size down/i, /\bwait\b/i, /review the event/i, /do not chase/i,
  /not a chase/i, /no chase/i, /stay disciplined/i, /\bact\/reduce\b/i, /you should/i, /a day to/i,
  /discipline first/i, /hold discipline/i, /argues (for|against)/i, /forcing a trade/i,
];

test('voice: no advice wording appears on any rendered Harbor page', () => {
  for (const rel of pages) {
    let text = harborText(load(rel));
    for (const ok of APPROVED_WORDING) text = text.split(ok).join(' ');
    const hits = adviceHits(text);
    assert.deepEqual(hits, [], `${rel}: advice wording ${hits.join(', ')}`);
    for (const re of NOAL_EXAMPLES) assert.ok(!re.test(text), `${rel}: ${re}`);
  }
});

test('voice: every directive-looking source string has a rewrite or a reviewed "descriptive" entry', () => {
  let rewritten = 0;
  const distinct = new Set();
  for (const d of dates) {
    const v = voice(d);
    const descriptive = new Set(v.descriptive);
    for (const { field, src, rendered } of renderedStrings(d)) {
      if (Object.hasOwn(v.rewrites, src)) {
        rewritten++;
        distinct.add(src);
        assert.notEqual(rendered, src, `${d} ${field}: rewrite is identical to the source`);
        assert.deepEqual(adviceHits(rendered), [], `${d} ${field}: rewrite still reads as advice: ${rendered}`);
      } else if (looksDirective(rendered)) {
        assert.ok(descriptive.has(rendered), `${d} ${field}: no rewrite for "${rendered}"`);
      }
    }
  }
  // 62 rewrites across editions (59 distinct source strings) as of the 2026-09-29 archive.
  assert.ok(rewritten >= 62, `expected at least 62 rewrites, found ${rewritten}`);
  assert.ok(distinct.size >= 59, `expected at least 59 distinct rewritten strings, found ${distinct.size}`);
});

test('voice: every voice file entry matches text in its edition (no stale rewrites)', () => {
  for (const f of readdirSync(voiceDir)) {
    const d = f.slice(0, 10);
    assert.ok(dates.includes(d), `${f}: no edition for this voice file`);
    const strings = renderedStrings(d);
    const v = voice(d);
    for (const k of Object.keys(v.rewrites)) assert.ok(strings.some((s) => s.src === k), `${f}: rewrite key not in edition: ${k}`);
    for (const k of v.descriptive) assert.ok(strings.some((s) => s.rendered === k), `${f}: descriptive entry not in edition: ${k}`);
  }
});

test('voice: rewritten text is what renders, and the stance originals do not', () => {
  for (const d of dates) {
    const text = visible(load(`harbor-now/${d}/index.html`));
    const hidden = new Set([raw(d).weather?.sentiment?.label, raw(d).weather?.sentiment?.qualifier].filter(Boolean));
    for (const [src, out] of Object.entries(voice(d).rewrites)) {
      if (hidden.has(src)) continue;
      const rendered = tickerWords(crewWording(out)).replace(/\s+—\s+/g, ', ').replace(/—/g, ', ');
      assert.ok(text.includes(rendered), `${d}: rewrite not rendered: ${rendered}`);
      assert.ok(!text.includes(src), `${d}: original still rendered: ${src}`);
    }
  }
  const text = visible(load(`harbor-now/${dates.at(-1)}/index.html`));
  for (const [orig, now] of Object.entries(CANON_REWRITTEN)) {
    assert.ok(!text.includes(orig), `canon original rendered: ${orig}`);
    assert.ok(text.includes(now), `canon rewrite missing: ${now}`);
  }
  for (const line of canonLines().filter((l) => !APPROVED_WORDING.includes(l))) assert.deepEqual(adviceHits(line), [], `canon: ${line}`);
});

/** Build a copy of the archive with one edition's source edited, and return the error. */
const buildWith = async (edit, editVoice) => {
  const { canonical, pages: sitePages } = JSON.parse(readFileSync(path.join(root, 'data/homepage.json'), 'utf8'));
  const tmp = mkdtempSync(path.join(tmpdir(), 'harbor-voice-'));
  mkdirSync(path.join(tmp, 'data'), { recursive: true });
  cpSync(dataDir, path.join(tmp, 'data', 'harbor'), { recursive: true });
  cpSync(voiceDir, path.join(tmp, VOICE_DIR), { recursive: true });
  const d = dates.at(-1);
  const r = raw(d);
  edit(r);
  writeFileSync(path.join(tmp, 'data', 'harbor', `${d}.data.json`), JSON.stringify(r));
  if (editVoice) {
    const v = voice(d);
    editVoice(v);
    writeFileSync(path.join(tmp, VOICE_DIR, `${d}.json`), JSON.stringify(v));
  }
  try {
    await buildHarbor(tmp, canonical, { pages: sitePages });
    return null;
  } catch (e) {
    return e;
  }
};

test('voice: the build fails loudly on a new directive string, naming it and the voice file', async () => {
  const phrase = 'Protect first, trim into strength and add on dips';
  const err = await buildWith((r) => { r.weather.tone = phrase; });
  assert.ok(err instanceof HarborVoiceError, 'build should fail');
  assert.match(err.message, /directive-looking text with no rewrite/);
  assert.ok(err.message.includes(`tone: "${phrase}"`), err.message);
  assert.ok(err.message.includes(`${VOICE_DIR}/${dates.at(-1)}.json`), err.message);

  const cluster = 'Rotation note: hold winners and sell weakness into the close';
  const err2 = await buildWith((r) => { r.cluster.push(cluster); });
  assert.ok(err2 instanceof HarborVoiceError);
  assert.ok(err2.message.includes(cluster), err2.message);

  for (const verb of ['protect', 'size', 'wait', 'avoid', 'reduce', 'review', 'chase', 'stay', 'hold', 'trim', 'buy', 'sell', 'add']) {
    assert.ok(looksDirective(`Today: ${verb} the lane`), `vocabulary misses "${verb}"`);
  }
});

test('voice: a reviewed "descriptive" entry cannot let advice wording through, and stale keys fail', async () => {
  const phrase = 'A day to wait — stay disciplined';
  const err = await buildWith((r) => { r.weather.tone = phrase; }, (v) => v.descriptive.push(phrase));
  assert.ok(err instanceof HarborVoiceError, 'build should fail');
  assert.match(err.message, /advice wording would render/);

  const err2 = await buildWith(() => {}, (v) => { v.rewrites['Text that is not in this edition'] = 'x'; });
  assert.ok(err2 instanceof HarborVoiceError, 'stale rewrite should fail');
  assert.match(err2.message, /names text this edition does not render/);

  assert.equal(await buildWith(() => {}), null, 'the unedited archive builds');
});

/* ---------- voice: no first person, no "From Rosie" (2026-12-07) ---------- */

// Owner decision: Rosie does not speak in first person on Harbor Now. Source rewrites
// may still say "I"/"my"; crewWording recasts them for the public pages.
// The shared notice is one gentle education line, the same on every Harbor page.
test('voice: the Harbor notice is the shared education line', () => {
  assert.equal(
    HARBOR_NOTICE,
    'Everything on this page is history and education. Trading has risk, including the loss of money.',
  );
});

test('voice: no "we" or "us" renders on Harbor pages, and first-person source lines are recast', () => {
  for (const rel of pages) {
    const c = load(rel);
    c('.hn-canon').remove(); // the canon reference is third-person rules text
    const text = harborText(c);
    assert.ok(!pluralVoice(text), `${rel}: plural first person: ${text.match(/.{0,60}\b(we|our|us)\b.{0,40}/i)?.[0]}`);
  }
  for (const d of dates) {
    for (const out of Object.values(voice(d).rewrites)) {
      assert.ok(!pluralVoice(out), `${d}: rewrite still says we/our/us: ${out}`);
      assert.ok(!/\bRosie\b/.test(out), `${d}: rewrite narrates Rosie in the third person: ${out}`);
    }
  }
  const eg = "A cautious tape today; I'm keeping a close eye while it settles.";
  assert.ok(Object.values(voice('2026-08-20').rewrites).includes(eg));
  assert.equal(crewWording(eg), 'A cautious tape today; keeping a close eye while it settles.');
  assert.equal(crewWording('This is the line-up my rules look for'), "This is the line-up the Keelwise Trading server's rules look for");
});

const ROSIE_FIRST_PERSON = /\b(I|I'm|I’m|I'll|I’ll|I've|I’ve|I'd|I’d|me|my|myself)\b/;

function publicHarborText(rel) {
  const c = load(rel);
  const text = harborText(c).replace(/Watchlist I\b/g, 'Watchlist_ONE').replace(/\bmine strikes\b/g, 'naval strikes');
  return text;
}

test('voice: Harbor pages have no "From Rosie" label and no leftover I/me/my', () => {
  for (const rel of pages) {
    const html = readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(html, /From Rosie/);
    assert.equal(load(rel)('[data-voice-tag]').length, 0, `${rel}: no voice tag`);
    const text = publicHarborText(rel);
    assert.ok(!ROSIE_FIRST_PERSON.test(text), `${rel}: first person remains: ${text.match(/.{0,50}${ROSIE_FIRST_PERSON.source}.{0,40}/i)?.[0]}`);
  }
  assert.ok(
    norm(load('harbor-now/index.html')('.hn-head > p:not(.label)').first().text()) === 'Read market updates three times a day: the open, midday, and after the close.',
  );
});

test('voice: crewWording keeps Watchlist II intact when recasting first person', () => {
  assert.equal(
    crewWording("the crew's read of how many names on the operator's Watchlist I and Watchlist II sit above rising trend lines, not a survey or a forecast"),
    "The crew's read of how many names on the operator's Watchlist I and Watchlist II sit above rising trend lines, not a survey or a forecast",
  );
  assert.equal(
    crewWording('Watchlist II, the candidates I am still measuring: only a few sit above rising trend lines'),
    'Watchlist II, the candidates still being measured: only a few sit above rising trend lines',
  );
  assert.equal(crewWording('my Watchlist II'), "The operator's Watchlist II");
});

test('voice: Harbor pages keep Watchlist II, and do not recast it to Watchlist I', () => {
  for (const rel of pages) {
    const html = readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(html, /Watchlist I and Watchlist I[^I]/, `${rel}: typo Watchlist I and Watchlist I`);
    assert.doesNotMatch(html, /Watchlist I, the candidates/, `${rel}: Watchlist II line recast to Watchlist I`);
  }
});

test('voice: Rosie claims no invented past, track record or promise on Harbor pages', () => {
  for (const rel of pages) {
    const text = harborText(load(rel)).toLowerCase();
    for (const phrase of ["i've seen", 'seen it all', "i've made", 'made money', 'track record', 'in my experience', 'i guarantee', 'i promise', 'never lose', 'i recommend']) {
      assert.ok(!text.includes(phrase), `${rel}: "${phrase}"`);
    }
  }
});

test('voice: the build fails on a rewrite that slips back into "we"', async () => {
  const d = dates.at(-1);
  const err = await buildWith((r) => { r.weather.tone = 'Quiet close'; }, (v) => { v.rewrites['Quiet close'] = 'A quiet close from our seat'; });
  assert.ok(err instanceof HarborVoiceError, 'build should fail');
  assert.match(err.message, /we\/our\/us" would render/);
  assert.ok(err.message.includes(`${VOICE_DIR}/${d}.json`), err.message);
});

/* ---------- "How to use Harbor Now well" (2026-11-01) ---------- */

test('harbor guide: the index carries the reading guide, six habits, no advice, no video until one exists', async () => {
  const { HARBOR_GUIDE, guideText } = await import('../src/harbor.mjs');
  const $ = load('harbor-now/index.html');
  const guide = $('[data-harbor-guide]');
  assert.equal(guide.length, 1, 'one guide on the index');
  assert.equal(norm(guide.find('h2').text()), 'How to use Harbor Now well');
  assert.equal(guide.find('ol > li').length, HARBOR_GUIDE.habits.length);
  assert.ok(HARBOR_GUIDE.habits.length >= 5 && HARBOR_GUIDE.habits.length <= 6);
  assert.deepEqual(adviceHits(guideText()), []);
  assert.match(guideText(), /sits beside the written rules/);
  assert.doesNotMatch(guideText(), /never a signal to trade/);
  const home = JSON.parse(readFileSync(path.join(root, 'data', 'homepage.json'), 'utf8'));
  const how = home.canonical.videos.harborHowTo;
  assert.equal(guide.find('a[data-video="harbor-how-to"]').length, how.url ? 1 : 0, 'video link only with a real URL');
  const teaser = norm(guide.find('.hn-fold__teaser').text());
  const body = norm(guide.find('.hn-fold__inner').text());
  assert.equal(teaser, 'It describes conditions.');
  assert.match(body, /It is a lighthouse, not a steering wheel/);
  // The teaser lives in the body so the collapsed panel shows only its heading.
  assert.match(body, /It describes conditions/);
  for (const d of dates) {
    assert.equal(load(`harbor-now/${d}/index.html`)('[data-harbor-guide]').length, 0, `${d}: guide only on the index`);
  }
});

/* ---------- folded panels and crew voice (2026-12-01) ---------- */

test('harbor: index text-heavy panels use hover-panel, show a heading, and the redundant edition button is gone', () => {
  const $ = load('harbor-now/index.html');
  assert.equal($('a.btn--primary').filter((_, el) => /Open the .+ edition/i.test($(el).text())).length, 0);
  const folds = [
    ['[data-harbor-latest]', 'Latest edition'],
    ['[data-harbor-key]', 'How to read Harbor Now'],
    ['[data-harbor-guide]', 'How to use Harbor Now well'],
    ['[data-harbor-archive-panel]', 'Archive'],
    ['#market-report .hn-fold', 'LIME Signal Market Situation Report'],
  ];
  for (const [sel, heading] of folds) {
    const el = $(sel).first();
    assert.equal(el.length, 1, `${sel} is present`);
    assert.ok(el.hasClass('hover-panel') && el.hasClass('hn-fold'), `${sel} is a hover-panel`);
    assert.equal(el.find('summary, details').length, 0, `${sel} has no caret details/summary`);
    const re = new RegExp(heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    assert.match(norm(el.find('.hover-panel__heading').text()), re, `${sel} heading`);
    assert.equal(el.find('> .hover-panel__body').length, 1, `${sel} has a body`);
    assert.ok(norm(el.find('.hn-fold__teaser').text()).length > 8, `${sel} has a teaser in the body`);
  }
  const extra = ['[data-harbor-brief]', '[data-harbor-in-harbor]', '[data-harbor-feature]'];
  for (const sel of extra) {
    if ($(sel).length === 0) continue;
    assert.ok($(sel).first().hasClass('hover-panel'), `${sel} is a hover-panel`);
    assert.equal($(sel).find('> .hover-panel__heading').length, 1, `${sel} heading`);
    assert.equal($(sel).find('> .hover-panel__body').length, 1, `${sel} body`);
  }
  assert.equal($('link[href="/assets/css/hover-panel.css"]').length, 1);
  assert.equal($('script[src="/assets/js/hover-panel.js"]').length, 1);
});

test('harbor: dated edition bodies and other report panels open on rollover, with no details carets', () => {
  for (const d of dates) {
    const $ = load(`harbor-now/${d}/index.html`);
    const edition = $('[data-harbor-edition-panel]');
    assert.equal(edition.length, 1, `${d}: one edition panel`);
    assert.ok(edition.hasClass('hover-panel') && edition.hasClass('hn-panel'), `${d}: edition is a hover-panel`);
    assert.equal(edition.find('> .hover-panel__heading').length, 1, `${d}: edition heading`);
    assert.equal(edition.find('> .hover-panel__body').length, 1, `${d}: edition body`);
    assert.equal($('details, summary').length, 0, `${d}: no details/summary carets`);
    $('[data-harbor-wrapup], [data-harbor-midday], [data-harbor-brief], [data-harbor-in-harbor], [data-harbor-key]').each((_, el) => {
      assert.ok($(el).hasClass('hover-panel'), `${d}: ${$(el).attr('data-harbor-wrapup') !== undefined ? 'wrapup' : el.attribs && Object.keys(el.attribs)} is a hover-panel`);
    });
  }
  const index = load('harbor-now/index.html');
  assert.equal(index('details, summary').length, 0, 'index: no details/summary carets');
  assert.equal(index('[data-harbor-edition-panel]').length, 0, 'index latest edition stays nested, not a second hover layer');
});

test('harbor: the situation report uses the latest edition, with no example or stale date', async () => {
  const { SITUATION_HEADING, SITUATION_TEASER, longDate } = await import('../src/harbor.mjs');
  const $ = load('harbor-now/index.html');
  const section = $('#market-report');
  assert.equal(norm(section.find('#market-report-title').text()), SITUATION_HEADING);
  const latest = dates.at(-1);
  assert.equal(section.find('[data-report-asof] time').attr('datetime'), latest);
  assert.equal(norm(section.find('[data-report-asof] time').text()), longDate(latest));
  assert.equal(norm(section.find('.hn-fold__teaser').text()), SITUATION_TEASER);
  const text = norm(section.text()).toLowerCase();
  for (const word of ['example', 'sample', 'not real-time', 'july 23']) {
    assert.ok(!text.includes(word), `situation report still says "${word}"`);
  }
  const tableSyms = section.find('[data-harbor-table] .sym').map((_, el) => $(el).attr('data-symbol')).get();
  assert.deepEqual(tableSyms, expectedMarketSymbols(latest));
});

test('harbor: framing has no first-person "my" and no ticker symbols', () => {
  const $ = load('harbor-now/index.html');
  const frame = norm([
    $('.hn-head').text(),
    $('[data-harbor-notice]').text(),
    $('[data-harbor-key]').text(),
    $('[data-harbor-guide]').text(),
    $('#market-report .hn-fold__teaser, #market-report #market-report-title, #market-report [data-report-asof]').text(),
  ].join(' '));
  assert.doesNotMatch(frame, /\bmy\b/i);
  assert.doesNotMatch(frame, /\b(SPY|QQQ|DIA|IWM|VIX)\b/);
  assert.equal(norm($('.hn-head > p:not(.label)').first().text()), 'Read market updates three times a day: the open, midday, and after the close.');
  assert.match(norm($('[data-harbor-guide] .hn-fold__inner').text() || $('[data-harbor-guide]').text()), /Harbor Now sits beside the written rules/);
  assert.doesNotMatch(norm($('[data-harbor-guide]').text()), /Harbor Now is the after-the-close read of the market/);
});

/* ---------- Harbor page graphics (2026-12-01) ---------- */

test('harbor graphics: weather, range meter and week strip sit in their sections, with sizes, lazy-load and copied files', async () => {
  const { HARBOR_GRAPHICS, graphicsText, checkGraphics } = await import('../src/harbor.mjs');
  assert.deepEqual(adviceHits(graphicsText()), []);
  assert.doesNotThrow(() => checkGraphics());
  assert.doesNotMatch(graphicsText(), /sample|demo|\bbeta\b|tastytrade|futures|\bIB\b|Vercel|Redis/i);

  const expected = {
    weather: { page: 'key', anchor: 'harbor-weather', file: 'harbor-weather', width: '1080', height: '720' },
    range: { page: 'guide', anchor: 'range-meter', file: 'range-meter', width: '1080', height: '860' },
    week: { page: 'guide', anchor: 'week-strip', file: 'week-strip', width: '1080', height: '680' },
  };
  assert.deepEqual(Object.keys(HARBOR_GRAPHICS).sort(), Object.keys(expected).sort());

  const $index = load('harbor-now/index.html');
  assert.equal($index('link[href="/harbor-now/harbor-graphics.css"]').length, 1, 'index loads the graphics stylesheet');

  for (const [id, want] of Object.entries(expected)) {
    const g = HARBOR_GRAPHICS[id];
    assert.equal(g.anchor, want.anchor);
    assert.equal(g.file, want.file);
    const fig = $index(`#${want.anchor}`);
    assert.equal(fig.length, 1, `index has #${want.anchor}`);
    assert.equal(fig.is('figure'), true);
    const img = fig.find('img');
    assert.equal(img.attr('src'), `/harbor-now/graphics/${want.file}.png`);
    assert.equal(img.attr('width'), want.width);
    assert.equal(img.attr('height'), want.height);
    assert.equal(img.attr('loading'), 'lazy');
    assert.equal(img.attr('decoding'), 'async');
    assert.ok((img.attr('alt') || '').length > 40, `${id} has a descriptive alt`);
    assert.doesNotMatch(img.attr('alt'), /sample|demo|\bbeta\b/i);
    assert.equal(fig.find('source[type="image/webp"]').attr('srcset'), `/harbor-now/graphics/${want.file}.webp`);
    assert.match(norm(fig.find('figcaption').text()), /example/i);
    const parent = want.page === 'key' ? fig.closest('[data-harbor-key]') : fig.closest('[data-harbor-guide]');
    assert.equal(parent.length, 1, `${id} sits in the ${want.page} section`);
    for (const ext of ['png', 'webp']) {
      const built = path.join(root, 'harbor-now', 'graphics', `${want.file}.${ext}`);
      const src = path.join(root, 'assets', 'img', 'harbor', `${want.file}.${ext}`);
      assert.ok(existsSync(src), `missing source ${src}`);
      assert.ok(existsSync(built), `missing built ${built}`);
    }
  }

  assert.ok(existsSync(path.join(root, 'harbor-now', 'harbor-graphics.css')));
  assert.ok(existsSync(path.join(root, 'assets', 'css', 'harbor-graphics.css')));

  // Weather belongs on every Harbor page (the reading key). Range and week
  // belong only on the index (the "how to use" guide).
  for (const d of dates) {
    const $ = load(`harbor-now/${d}/index.html`);
    assert.equal($('#harbor-weather').length, 1, `${d} has the weather graphic`);
    assert.equal($('#range-meter').length, 0, `${d} has no range meter`);
    assert.equal($('#week-strip').length, 0, `${d} has no week strip`);
    assert.equal($('link[href="/harbor-now/harbor-graphics.css"]').length, 1, `${d} loads the graphics stylesheet`);
  }
});

/* ---------- Today in the harbor (overnight, midday, 4:30 roll-up) ---------- */

test('harbor: Today in the harbor sits under today\'s brief, with only filled slots, and archives keep each day\'s editions', async () => {
  const { IN_HARBOR_SLOTS, loadInHarbor, latestInHarborDate, checkInHarborCopy, InHarborCopyError, publicMarkdown, renderMarkdown } = await import('../src/harbor-in-harbor.mjs');

  const md = publicMarkdown(readFileSync(path.join(root, 'data/today-in-the-harbor/2026-12-02-rollup.md'), 'utf8'));
  assert.match(md, /A quiet, careful market/);
  assert.doesNotMatch(md, /SAMPLE|internal|Gump writes/);
  assert.match(renderMarkdown(md), /<strong>The winds:<\/strong>/);
  assert.doesNotThrow(() => checkInHarborCopy(md, '2026-12-02-rollup.md'));
  assert.throws(() => checkInHarborCopy('Gold rose and SPY fell.', 'x.md'), InHarborCopyError);
  assert.throws(() => checkInHarborCopy('The account is $500 higher.', 'x.md'), InHarborCopyError);
  assert.throws(() => checkInHarborCopy('She ran it on paper first.', 'x.md'), InHarborCopyError);

  const byDate = await loadInHarbor(root);
  const latestHarbor = latestInHarborDate(byDate);
  assert.ok(latestHarbor, 'at least one Today in the harbor day is present');
  assert.ok(latestHarbor >= '2026-12-03', 'the panel has moved on from the first days of copy');
  assert.deepEqual(Object.keys(byDate['2026-12-02'].slots), ['rollup']);
  assert.deepEqual(Object.keys(byDate['2026-12-03'].slots).sort(), ['midday', 'overnight', 'rollup']);

  const $index = load('harbor-now/index.html');
  const $page = load('harbor-now/2026-12-02/index.html');

  const indexPanel = $index('[data-harbor-in-harbor]');
  assert.equal(indexPanel.length, 1, 'index has the Today in the harbor panel');
  assert.equal(indexPanel.attr('id'), 'today-in-the-harbor');
  assert.equal(indexPanel.attr('data-date'), latestHarbor);
  assert.match(norm(indexPanel.find('.panel__head .hn-title').first().text()), /Today in the harbor/);
  for (const slot of ['overnight', 'midday', 'rollup']) {
    assert.equal(
      indexPanel.find(`[data-harbor-slot="${slot}"]`).length,
      byDate[latestHarbor].slots[slot] ? 1 : 0,
      `index shows ${slot} only when it was written for ${latestHarbor}`,
    );
  }

  const $ = $page;
  const panel = $('[data-harbor-in-harbor]');
  assert.equal(panel.length, 1, 'dated page has the Today in the harbor panel');
  assert.equal(panel.attr('id'), 'today-in-the-harbor');
  assert.equal(panel.attr('data-date'), '2026-12-02');
  assert.match(norm(panel.find('.panel__head .hn-title').first().text()), /Today in the harbor/);
  assert.equal(panel.find('[data-harbor-slot]').length, 1, 'dated page hides empty overnight and midday slots');
  const slot = panel.find('[data-harbor-slot="rollup"]');
  assert.equal(slot.attr('id'), 'today-in-the-harbor-rollup');
  assert.equal(norm(slot.find('.hn-in-harbor__name').text()), 'Today in the harbor');
  assert.equal(norm(slot.find('.hn-in-harbor__time').text()), '4:30 PM ET');
  assert.match(norm(slot.text()), /A quiet, careful market/);
  assert.match(norm(slot.text()), /It stayed patient all day/);
  assert.doesNotMatch(norm(slot.text()), /SAMPLE|Gump writes|\$\d|\bSPY\b/);
  assert.equal(panel.find('[data-harbor-slot="overnight"]').length, 0);
  assert.equal(panel.find('[data-harbor-slot="midday"]').length, 0);

  // Index order: today's brief, then the in-harbor panel, then the latest-edition fold, with the archive after the reading guides.
  const indexOrder = $index('main').find('[data-harbor-brief], [data-harbor-in-harbor], [data-harbor-feature], [data-harbor-latest], [data-harbor-key], [data-harbor-guide], [data-harbor-archive-panel]')
    .map((_, el) => $index(el).is('[data-harbor-brief]') ? 'brief'
      : $index(el).is('[data-harbor-in-harbor]') ? 'in-harbor'
      : $index(el).is('[data-harbor-feature]') ? 'feature'
      : $index(el).is('[data-harbor-latest]') ? 'latest'
      : $index(el).is('[data-harbor-key]') ? 'key'
      : $index(el).is('[data-harbor-guide]') ? 'guide'
      : 'archive')
    .get();
  const expectedIndexOrder = [
    ...(briefsOnIndex.length ? ['brief'] : []),
    'in-harbor',
    'feature',
    'latest',
    'key',
    'guide',
    'archive',
  ];
  assert.deepEqual(indexOrder, expectedIndexOrder);

  const arch = $index('[data-harbor-archive] li').has('a[data-harbor-edition][href="/harbor-now/2026-12-02/"]');
  assert.equal(arch.length, 1, 'December 2 is in the archive');
  const slotHrefs = arch.find('a.hn-arch__slot').map((_, el) => $index(el).attr('href')).get();
  assert.deepEqual(slotHrefs, ['/harbor-now/2026-12-02/#today-in-the-harbor-rollup']);
  assert.equal(norm(arch.find('a.hn-arch__slot').text()), 'Today in the harbor');

  assert.ok(existsSync(path.join(root, 'harbor-now/today-in-the-harbor/2026-12-02-rollup.md')));
  assert.equal(
    $index('link[href="/harbor-now/harbor-graphics.css"]').length,
    1,
    'panel styles travel with the Harbor FTPS stylesheet',
  );
  assert.equal(IN_HARBOR_SLOTS.map((s) => `${s.file}|${s.time}`).join(','), 'overnight|8:30 AM ET,midday|12:30 PM ET,rollup|4:30 PM ET');
});

test('harbor: the motto sits under the Harbor Now title in eyebrow style', async () => {
  const { HARBOR_MOTTO } = await import('../src/harbor-feature.mjs');
  assert.equal(HARBOR_MOTTO, 'The sea and sky always tell the truth. They never lie.');
  const $ = load('harbor-now/index.html');
  const title = $('h1.hn-h1');
  assert.equal(norm(title.text()), 'Harbor Now');
  const motto = title.next('p.hn-motto');
  assert.equal(motto.length, 1);
  assert.equal(motto.hasClass('label'), true, 'motto uses the existing eyebrow style');
  assert.equal(norm(motto.text()), HARBOR_MOTTO);
});

test('harbor: the index has the Meet Harbor Now video under the intro, with controls and no autoplay', async () => {
  const {
    MEET_HARBOR_NOW_VIDEO_SRC,
    MEET_HARBOR_NOW_POSTER_SRC,
    MEET_HARBOR_NOW_REPO_VIDEO,
    MEET_HARBOR_NOW_REPO_POSTER,
    MEET_HARBOR_NOW_CAPTION,
    MEET_HARBOR_NOW_DURATION,
  } = await import('../src/harbor.mjs');
  const $ = load('harbor-now/index.html');
  const figure = $('[data-meet-harbor-now]');
  assert.equal(figure.length, 1, 'one Meet Harbor Now player on the index');
  assert.equal(norm(figure.find('h2').text()), MEET_HARBOR_NOW_CAPTION);
  const video = figure.find('video');
  assert.equal(video.length, 1);
  assert.equal(video.attr('src'), MEET_HARBOR_NOW_VIDEO_SRC);
  assert.equal(video.attr('poster'), MEET_HARBOR_NOW_POSTER_SRC);
  assert.ok(video.attr('controls') !== undefined, 'player has controls');
  assert.equal(video.attr('autoplay'), undefined);
  assert.equal(video.attr('muted'), undefined);
  assert.equal(video.attr('loop'), undefined);
  const fallback = figure.find('a[href="' + MEET_HARBOR_NOW_VIDEO_SRC + '"]');
  assert.equal(fallback.attr('target'), '_blank');
  assert.match(fallback.attr('rel') || '', /noopener/);
  // Under the intro, after the risk notice, before the daily report.
  const mainHtml = $('main').html();
  const introAt = mainHtml.indexOf('Read market updates three times a day: the open, midday, and after the close.');
  const noticeAt = mainHtml.indexOf('data-harbor-notice');
  const videoAt = mainHtml.indexOf('data-meet-harbor-now');
  const reportAt = mainHtml.indexOf('data-harbor-latest');
  assert.ok(introAt >= 0 && noticeAt > introAt && videoAt > noticeAt && reportAt > videoAt, 'video sits under the intro and before the latest edition');
  assert.ok(existsSync(path.join(root, MEET_HARBOR_NOW_REPO_VIDEO)));
  assert.ok(existsSync(path.join(root, MEET_HARBOR_NOW_REPO_POSTER)));
  assert.ok(existsSync(path.join(root, 'harbor-now/meet-harbor-now.mp4')));
  assert.ok(existsSync(path.join(root, 'harbor-now/meet-harbor-now-poster.png')));
  // Dated edition pages do not repeat the player.
  for (const d of dates) {
    assert.equal(load(`harbor-now/${d}/index.html`)('[data-meet-harbor-now]').length, 0, `${d}: video only on the index`);
  }
  const ld = JSON.parse($('script[type="application/ld+json"]').text());
  const obj = (ld['@graph'] || []).find((n) => n['@type'] === 'VideoObject' && n.name === 'Meet Harbor Now');
  assert.ok(obj, 'index JSON-LD includes the Meet Harbor Now VideoObject');
  assert.equal(obj.contentUrl, 'https://www.limesignalworks.com' + MEET_HARBOR_NOW_VIDEO_SRC);
  assert.equal(obj.thumbnailUrl, 'https://www.limesignalworks.com' + MEET_HARBOR_NOW_POSTER_SRC);
  assert.equal(obj.duration, MEET_HARBOR_NOW_DURATION);
});

test('harbor: Where money goes when the market falls is on the index, word for word, with no inverse or volatility funds', async () => {
  const { FEATURE_TITLE, FEATURE_CHARTS, featurePublicText } = await import('../src/harbor-feature.mjs');
  const $ = load('harbor-now/index.html');
  const feature = $('[data-harbor-feature]');
  assert.equal(feature.length, 1);
  assert.equal(feature.attr('id'), 'where-money-goes');
  assert.equal(norm(feature.find('.panel__head .label').text()), 'Harbor Now feature');
  assert.equal(norm(feature.find('.hn-title').first().text()), FEATURE_TITLE);
  assert.match(norm(feature.text()), /At LIME Signalworks we looked at every day since 2010/);
  assert.doesNotMatch(feature.text(), /Lime Signalworks/);
  assert.doesNotMatch(norm(feature.text()), /SAMPLE|Draft only|Place the chart|Gump/);

  const visibleCopy = norm(
    feature
      .clone()
      .find('figcaption, .panel__head')
      .remove()
      .end()
      .text(),
  );
  const expected = norm(featurePublicText());
  assert.equal(visibleCopy, expected, 'public copy is word for word');

  const rose = feature.find('#down-day-what-rose img');
  const yearly = feature.find('#down-day-pattern-by-year img');
  assert.equal(rose.attr('src'), '/harbor-now/graphics/down-day-what-rose.png');
  assert.equal(rose.attr('width'), String(FEATURE_CHARTS.rose.width));
  assert.equal(rose.attr('height'), String(FEATURE_CHARTS.rose.height));
  assert.equal(yearly.attr('src'), '/harbor-now/graphics/down-day-pattern-by-year.png');
  // Lead chart sits after the intro, year chart at the end of "What usually rose"
  const html = feature.html();
  const introAt = html.indexOf('473 days in all');
  const roseAt = html.indexOf('id="down-day-what-rose"');
  const usuallyAt = html.indexOf('What usually rose');
  const yearAt = html.indexOf('id="down-day-pattern-by-year"');
  const didntAt = html.indexOf("What didn't help");
  assert.ok(introAt < roseAt && roseAt < usuallyAt && usuallyAt < yearAt && yearAt < didntAt, 'charts sit in the marked spots');

  const publicHay = [norm(feature.text()), FEATURE_CHARTS.rose.alt, FEATURE_CHARTS.rose.caption, FEATURE_CHARTS.yearly.alt, FEATURE_CHARTS.yearly.caption].join(' ');
  assert.doesNotMatch(publicHay, /inverse|volatility|SQQQ|\bVXX\b|\bVIXY\b|\bSH\b/i);

  for (const file of ['down-day-what-rose', 'down-day-pattern-by-year']) {
    assert.ok(existsSync(path.join(root, 'assets/img/harbor', `${file}.png`)), `source ${file}.png`);
    assert.ok(existsSync(path.join(root, 'harbor-now/graphics', `${file}.png`)), `built ${file}.png`);
  }

  for (const d of dates) {
    assert.equal(load(`harbor-now/${d}/index.html`)('[data-harbor-feature]').length, 0, `${d}: feature only on the index`);
  }
});

test('harbor: built pages have no mood, crowd, Sentiment, pros sentiment label, or em-dash', () => {
  const pages = ['harbor-now/index.html', ...readdirSync(path.join(root, 'harbor-now'))
    .filter((name) => /^\d{4}-\d{2}-\d{2}$/.test(name))
    .map((name) => `harbor-now/${name}/index.html`)];
  const banned = [
    [/\bmood\b/i, 'mood'],
    [/\bcrowd\b/i, 'crowd'],
    [/Sentiment/, 'Sentiment'],
    [/\bsentiment\b/i, 'sentiment'],
    [/\bthe pros\b/i, 'pros sentiment label'],
    [/\bpros are\b/i, 'pros sentiment label'],
    [/—/, 'em-dash'],
  ];
  for (const rel of pages) {
    const html = readFileSync(path.join(root, rel), 'utf8');
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ');
    for (const [re, label] of banned) {
      assert.equal(re.test(text), false, `${rel}: contains ${label}`);
    }
  }
});

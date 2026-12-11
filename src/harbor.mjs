/**
 * Harbor Now: the daily market report, rendered natively on this site.
 *
 * Source: data/harbor/<date>.data.json, copied unchanged from lime-web-public
 * (harbor-now/archive/). The source files are never edited. Everything that is not
 * public market commentary is dropped HERE, in the render step, by an allowlist:
 * only the fields named in PUBLIC_FIELDS reach a page. See DROPPED_FIELDS for what is
 * left out and why.
 *
 * Output:
 *   harbor-now/index.html          latest edition + today's in-harbor panel + archive list
 *   harbor-now/<date>/index.html   one page per edition (close, plus midday, wrap-up, News-to-Sectors brief, and in-harbor editions when present)
 *   harbor-now/graphics/           weather, range meter and week-strip images (copied from assets/img/harbor/)
 *   harbor-now/harbor-graphics.css copied from assets/css/harbor-graphics.css
 *   harbor-now/meet-harbor-now.mp4 Meet Harbor Now video (copied from assets/video/)
 *   harbor-now/meet-harbor-now-poster.png  title poster (copied from assets/img/video/)
 *   harbor-now/today-in-the-harbor/ finished Overnight / Midday / Today notes, copied from data/today-in-the-harbor/
 */
import { siteNav, brandLink, blogStrip, legalNav } from './site.mjs';
import {
  loadInHarbor,
  latestInHarborDate,
  inHarborDates,
  renderInHarborPanel,
  renderInHarborArchiveLinks,
  copyInHarborFiles,
} from './harbor-in-harbor.mjs';
import { HARBOR_MOTTO, renderHarborFeature, copyHarborFeatureCharts } from './harbor-feature.mjs';
import { readFile, writeFile, readdir, mkdir, rm, cp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as harborCalendar from './harbor-calendar.mjs';
import { seoHead, pageGraph, SITE_ORIGIN } from './seo.mjs';

export const HARBOR_NOTICE =
  'General market education from LIME Signalworks, shared for learning. Your own plan and choices are always yours.';

/**
 * Fields in the source JSON that are deliberately NOT rendered on the public pages.
 * Kept as data so the build, the tests and the PR description agree.
 */
export const DROPPED_FIELDS = {
  account:
    '"Account & Behavior Stance": "Mission for today" directives, "Broker status" lines ' +
    '(Schwab pending) and event-risk posture. Personal account posture, not ' +
    'market commentary.',
  checklist:
    '"Operations Checklist": internal pre-open checks (data flow, broker connections, ' +
    'overnight positions, stop logic). Internal operations detail.',
  body_muted:
    'Closing line ("Cash is safety; let discipline come first." and similar). Personal ' +
    'posture advice.',
  _sources:
    'Internal provenance notes (which tools fetched the data, which lines were drafts ' +
    'awaiting review). Not reader content.',
  'cluster["Behavior rule: …"]':
    'Behavior directives ("do not chase…", "wait for…"). Advice, not description.',
  'cluster clauses':
    'Directive clauses after a semicolon in otherwise descriptive cluster lines ' +
    '("…; verify timing before the next session", "…; do not chase it"). The descriptive ' +
    'part of the line is kept.',
};

/** Canon reference sections dropped from the generic Rosie Canon Rules block. */
export const DROPPED_CANON_SECTIONS = {
  'Behavior Language':
    'Personal posture lines ("patience is the position", "a calm account … is a win"). Reads as advice.',
  'Alert & Control Rules': 'Describes alerts; this site makes no alerts promise.',
};

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** Account-number shapes (U/DU prefixes, long digit runs, masked numbers). */
const ACCOUNT_NUMBER = /\b(?:D?U\d{5,}|\d{7,})\b|[*xX]{2,}\d{3,}/g;
export const scrub = (s) => String(s).replace(ACCOUNT_NUMBER, '[redacted]');

const DIRECTIVE_CLAUSE =
  /^(do not|don't|verify|review|wait|avoid|keep|protect|size|let|stand aside|consider)\b|permission to chase|not a chase|supports patience/i;

/** A cluster line is kept only if descriptive; directive trailing clauses are cut. */
export function publicClusterLine(line) {
  if (/^\s*behavior rule\s*:/i.test(line)) return null;
  const [head, ...rest] = line.split(/;\s+/);
  const kept = [head, ...rest.filter((c) => !DIRECTIVE_CLAUSE.test(c.trim()))];
  return kept.join('; ');
}

/* ---------- voice: no advice-sounding language on the public pages ---------- */

/**
 * Editions were written with stance lines ("Protect first, wait for…", "no chase", "a day to
 * hold discipline"). The public pages describe the day instead: what it looked and felt like
 * from the crew's seat (2026-12-01 owner decision): no first-person "my" on the page.
 * Wording names a subject — Rosie, the Harbor rules, the operator, or the crew.
 * The shared Harbor notice is general education. Source JSON is never edited; rewrites live in
 * data/harbor-voice/<date>.json:
 *
 *   { "rewrites":    { "<exact source text>": "<rendered text>" },
 *     "descriptive": [ "<rendered text reviewed as description, kept as-is>" ] }
 *
 * Every rendered string goes through two gates:
 *   1. DIRECTIVE_VOCAB: text that *looks* directive (protect, size, wait, avoid, reduce, review,
 *      chase, stay, hold, trim, buy, sell, add, keep, let, treat, …) must have a rewrite, or be
 *      listed as reviewed "descriptive" (e.g. "SPY holds near flat"). Otherwise the build fails
 *      and names the string, so a new edition with new phrasing gets a rewrite before publishing.
 *   2. ADVICE_BANNED: advice wording that is never allowed on a page, reviewed or not.
 */
export const VOICE_DIR = path.join('data', 'harbor-voice');

/** Proper names that contain a vocabulary word ("JPMorgan Chase", "Best Buy"). */
export const PROPER_NAMES = ['JPMorgan Chase', 'Best Buy', 'On Holding', 'Group Holding'];
const neutral = (s) => PROPER_NAMES.reduce((t, n) => t.split(n).join('[name]'), String(s));

export const DIRECTIVE_VOCAB = new RegExp(
  '\\b(' +
    [
      'protect(s|ing)?', 'protective', 'size[sd]?', 'sizing', 'wait(s|ing)?', 'avoid(s|ing)?', 'reduc(e|es|ing)',
      'review(s|ing)?', 'chas(e|es|ing)', 'stay(s|ing)?', 'hold(s|ing)?', 'trim(s|ming)?', 'buy(s|ing)?',
      'sell(s|ing)?', 'add(s|ing)?', 'keep(s|ing)?', 'let', 'verify', 'treat(s|ing)?', 'consider',
      'participate', 'watch(ing)?', 'forc(e|ing)', 'disciplined?', 'patien(ce|t)', 'should', 'must',
      'needs?', 'warranted', 'matters', 'posture', 'pre-commitment', 'complacent', 'caution',
      'selective', 'selectivity', 'justify', 'reward', 'argues', 'calls for', 'free lunch(es)?',
      'a day to', 'call it', 'read [a-z ]+ as', 'stand aside', 'act',
    ].join('|') +
    ')\\b',
  'i',
);

/** Advice wording that may never render, whatever the voice file says. */
export const ADVICE_BANNED = [
  /protect[- ]first/i, /\bprotect\b/i, /\bsize\b/i, /\bsize down\b/i, /\bsizing\b/i, /\bchas(e|es|ing)\b/i,
  /\bnot a chase\b/i, /\ba day to\b/i, /\bshould\b/i, /\bmust\b/i, /\bdisciplin/i, /\bpatien(ce|t)\b/i,
  /\bwait(s|ing)?\b/i, /\bargues? (for|against)\b/i, /\bcalls for\b/i, /\bwarranted\b/i, /\bstand aside\b/i,
  /\b(do not|don't) [a-z]+/i, /\byou(r|'re)?\b/i, /\bforc(e|ing) a trade\b/i, /\bkeep an eye\b/i,
  /\bfree lunch/i, /\bcomplacent\b/i, /\badding risk\b/i, /\btrade the reaction/i, /\bpre-commitment\b/i,
  /\btreat\b/i, /\bverify\b/i, /\bselectivity\b/i, /\breview the event\b/i, /\breduce\b/i, /\btrim\b/i,
  /\bavoid/, /^Avoid\b/, /\b(buy|sell)\b/, /\blet\b/i, /\bparticipate only\b/i, /\bworth watching\b/i,
  /\bact\b/i, /\bposture favored\b/i, /\bfollow-through still matters\b/i,
];

/**
 * Edition rewrites still must not slip into "we" or "us" (lowercase "us" only, so the
 * country "US" is not caught). Framing may say "our" for the crew's read (2026-12-01).
 */
export const PLURAL_VOICE = /\b(?:[Ww]e|[Ww]e're|[Ww]e’re|[Ww]e've|[Ww]e’ve|[Ww]e'll|[Ww]e’ll|us)\b/;
export const pluralVoice = (s) => PLURAL_VOICE.test(neutral(s));

/**
 * Recast first-person "my"/"I" lines into named subjects, without editing source JSON.
 * Longer phrases first, so "my Watchlist I and Watchlist II" is not split too early.
 */
/**
 * Recast first-person "my"/"I"/"me" lines into named subjects, without editing source JSON.
 * Longer phrases first, so "my Watchlist I and Watchlist II" is not split too early.
 * Rosie does not speak in first person on Harbor Now (2026-12-07): "I place" becomes
 * "Places", and "my rules" becomes "Rosie's rules". Watchlist I and "mine strikes" stay.
 */
// Sentiment qualifiers (exact source text) whose lowercase first letter is kept.
const KEEP_LOWER_START = new Set([
  "today's note focuses on price and trend; two tracked funds gained and two declined, with QQQ leading while VIX eased",
  'all four tracked funds declined and VIX rose',
  'all four tracked funds advanced and VIX fell',
]);

export function crewWording(s) {
  if (s == null || s === '') return s;
  let t = String(s);
  const swaps = [
    [/Where my signals line up/g, "Where the Keelwise Trading server's signals line up"],
    [/all three of my lights/gi, "all three of the Keelwise Trading server's lights"],
    [/of my three lights/gi, "of the Keelwise Trading server's three lights"],
    [/of my lights/gi, "of the Keelwise Trading server's lights"],
    [/my three signals/gi, "the Keelwise Trading server's signals"],
    [/My watchlists/g, "The operator's watch lists"],
    [/My watch lists/g, "The operator's watch lists"],
    [/my watchlists/g, "the operator's watch lists"],
    [/my watch lists/g, "the operator's watch lists"],
    [/my Watchlist I and Watchlist II/g, "the operator's Watchlist I and Watchlist II"],
    [/my Watchlist II/g, "the operator's Watchlist II"],
    [/my Watchlist I/g, "the operator's Watchlist I"],
    [/name on my lists/g, "name on the operator's lists"],
    [/none on my lists/g, "none on the operator's lists"],
    [/on my lists/g, "on the operator's lists"],
    [/This is the line-up my rules look for/g, "This is the line-up the Keelwise Trading server's rules look for"],
    [/My rules look for all three together/g, "The Keelwise Trading server's rules look for all three together"],
    [/my rules allow me to trade/g, "the Keelwise Trading server's rules allow the operator to trade"],
    [/my trading rules/g, "the Keelwise Trading server's rules"],
    [/my rules/g, "the Keelwise Trading server's rules"],
    [/My rules/g, "The Keelwise Trading server's rules"],
    [/my own read/g, "the crew's read"],
    [/the candidates I am still measuring/g, "the candidates still being measured"],
    [/above my short, middle and long trend lines/g, "above the short, middle and long trend lines"],
    [/below my short, middle and long trend lines/g, "below the short, middle and long trend lines"],
    [/dipped below my short trend line/g, "dipped below the short trend line"],
    [/below my short trend line/g, "below the short trend line"],
    [/below my middle trend line/g, "below the middle trend line"],
    [/below my long trend line/g, "below the long trend line"],
    [/above my /g, "above the "],
    [/below my /g, "below the "],
    [/and my Operator Workstation/g, "and the operator's Workstation"],
    [/my Operator Workstation/g, "the operator's Workstation"],
    [/from my seat the day felt heavy, and I mostly watched it unfold/g, "the day felt heavy, and was mostly watched as it unfolded"],
    [/, and I was watching whether/g, ", watching whether"],
    [/, and the day felt quiet and even from my seat/g, ", and the day felt quiet and even"],
    [/; from my seat it was a guarded, headline-heavy day/g, "; it was a guarded, headline-heavy day"],
    [/; they were on my radar into the close/g, "; they were on the radar into the close"],
    [/; financials and cyclicals are on my radar into the open/g, "; financials and cyclicals are on the radar into the open"],
    [/ — from my desk, a slow and careful day/g, " — a slow and careful day"],
    [/; nothing lined up cleanly from where I sat/g, "; nothing lined up cleanly"],
    [/; with vol this high, I read my own signals as lower-confidence/g, "; with vol this high, the Keelwise Trading server's signals read as lower-confidence"],
    [/I'm watching, not reacting/g, "Keeping watch, not reacting"],
    [/; I noticed it, but it did not read as a stress signal/g, "; it was noticed, but it did not read as a stress signal"],
    [/, and the day felt steady from my seat/g, ", and the day felt steady"],
    [/but not fully settled to me/g, "but not fully settled"],
    [/, and the day felt thin from my seat/g, ", and the day felt thin"],
    [/stood out to me as information/g, "stood out as information"],
    [/; a strong-feeling close from my seat/g, "; a strong-feeling close"],
    [/; I'm noting the dates, not guessing at the reactions/g, "; noting the dates, not guessing at the reactions"],
    [/; I'm noting the dates, not guessing at the reaction/g, "; noting the dates, not guessing at the reaction"],
    [/; I'm noting the date, not guessing at the reaction/g, "; noting the date, not guessing at the reaction"],
    [/; the day felt uncertain from my seat/g, "; the day felt uncertain"],
    [/; to me it was one day of small-cap leadership/g, "; it was one day of small-cap leadership"],
    [/, and it felt like a guarded day from my seat/g, ", and it felt like a guarded day"],
    [/; I'm keeping a close eye while it settles/g, "; keeping a close eye while it settles"],
    [/; I'm keeping a close eye on it/g, "; keeping a close eye on it"],
    [/; a calm, even day from my seat/g, "; a calm, even day"],
    [/; to me that's leadership for the day/g, "; that's leadership for the day"],
    [/; a guarded, divided day from my seat/g, "; a guarded, divided day"],
    [/, and I'm watching whether the breadth holds up/g, ", watching whether the breadth holds up"],
    [/, and I read it as one session's evidence/g, ", and it reads as one session's evidence"],
    [/, but the day still felt unsettled from my seat/g, ", but the day still felt unsettled"],
    [/; I read one session of defense as information/g, "; one session of defense reads as information"],
    [/; I take that relative strength as information/g, "; that relative strength is information"],
    [/; I read that marginal relative strength as information/g, "; that marginal relative strength reads as information"],
    [/; a heavy-feeling day from my seat/g, "; a heavy-feeling day"],
    [/; a broad day that felt good from my seat/g, "; a broad day that felt good"],
    [/, and I'm taking it as just that/g, ", taking it as just that"],
    [/, and the day felt unsettled to me/g, ", and the day felt unsettled"],
    [/; a relief-feeling day from my seat/g, "; a relief-feeling day"],
    [/; I note the timing as event risk, not a forecast/g, "; the timing is noted as event risk, not a forecast"],
    [/so the day read cautious to me without being a full risk-off read/g, "so the day read cautious without being a full risk-off read"],
    [/from my seat/g, ""],
    [/from my desk/g, ""],
    [/\bon my radar\b/g, "on the radar"],
    [/\bto me\b/g, ""],
  ];
  for (const [re, to] of swaps) t = t.replace(re, to);
  // Tidy punctuation left by a dropped phrase, then recast any leftover "I"/"I'm"/"my"/"me"
  // except Watchlist I, Watchlist II and "mine strikes". Park Watchlist II first so
  // /Watchlist I/ cannot swallow the II and leave a first-person "I" to be stripped.
  t = t.replace(/[ \t]{2,}/g, " ");
  t = t.replace(/[ \t]+([,;:.])/g, "$1");
  t = t.replace(/\( +/g, "(").replace(/ +\)/g, ")");
  const hold = [];
  const park = (s) => {
    hold.push(s);
    return `\uE000${hold.length - 1}\uE001`;
  };
  t = t.replace(/Watchlist II/g, () => park("Watchlist II"));
  t = t.replace(/Watchlist I/g, () => park("Watchlist I"));
  t = t.replace(/\bmine strikes\b/g, (m) => park(m));
  t = t.replace(/\bI'm\b/g, "");
  t = t.replace(/\bI am\b/g, "");
  t = t.replace(/\bI\b/g, "");
  t = t.replace(/\bmy\b/g, "the");
  t = t.replace(/\bMy\b/g, "The");
  t = t.replace(/\bme\b/g, "the operator");
  t = t.replace(/[ \t]{2,}/g, " ");
  t = t.replace(/[ \t]+([,;:.])/g, "$1");
  t = t.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
  t = t.replace(/\uE000(\d+)\uE001/g, (_, i) => hold[Number(i)]);
  // A sentiment qualifier sits mid-sentence, after the "LABEL —" dash in the weather
  // list, so its first letter stays lowercase when the source is lowercase: qualifiers that
  // open with "today's note" (Sept 22), and the archived Sept 23, 24, 25 and 28 qualifiers
  // under the "PRICE AND TREND" label (2026-12-07).
  t = t.replace(/(^|[.!?]\s+)([a-z])/g, (_, p, c) =>
    p === '' && KEEP_LOWER_START.has(t) ? c : p + c.toUpperCase(),
  );
  return t;
}


/** A Harbor text-heavy panel using the shared hover-panel class (assets/css/hover-panel.css
 * and assets/js/hover-panel.js). The heading stays visible; the body opens on mouse hover
 * or keyboard focus and closes when the pointer or focus leaves. Touch toggles on tap.
 * A short teaser, when provided, lives in the body so the collapsed panel shows only its heading.
 * There is no caret or arrow.
 */
function foldPanel({ className = '', attrs = '', summary, teaser = '', body, id = '' }) {
  const idAttr = id ? ` id="${id}"` : '';
  const tease = teaser ? `<p class="hn-fold__teaser">${teaser}</p>` : '';
  return `<div class="hover-panel hn-fold${className ? ` ${className}` : ''}"${idAttr}${attrs}>
            <div class="hover-panel__heading">${summary}</div>
            <div class="hover-panel__body"><div class="hn-fold__inner">
            ${tease}
            ${body}
            </div></div>
          </div>`;
}

/** Plain-language names for the four funds and the swell, used in public framing and tables. */
export const TICKER_WORDS = [
  [/\bSPY, QQQ, DIA and IWM\b/g, 'the broad market, big tech, the industrials, and small boats'],
  [/\bSPY, QQQ and DIA\b/g, 'the broad market, big tech and the industrials'],
  [/\bQQQ, DIA and IWM\b/g, 'big tech, the industrials and small boats'],
  [/\bSPY, QQQ, DIA\b/g, 'the broad market, big tech, the industrials'],
  [/\bSPY\b/g, 'the broad market'],
  [/\bQQQ\b/g, 'big tech'],
  [/\bDIA\b/g, 'the industrials'],
  [/\bIWM\b/g, 'small boats'],
  [/\bVIX\b/g, 'the swell'],
];

export function tickerWords(s) {
  if (s == null || s === '') return s;
  let t = String(s);
  for (const [re, to] of TICKER_WORDS) t = t.replace(re, to);
  return t;
}

/** A one-line weather teaser from the latest edition, shown on a collapsed panel. */
export function weatherTeaser(ed) {
  const v = String(ed?.volatility || '').toLowerCase();
  if (/stormy/.test(v)) return "Today's weather: heavy weather";
  if (/choppy/.test(v)) return "Today's weather: steady seas, light chop";
  if (/much calmer/.test(v)) return "Today's weather: steady seas";
  if (/calmer/.test(v)) return "Today's weather: easing seas";
  if (/steady/.test(v)) return "Today's weather: steady seas, light chop";
  return "Today's weather: the weather of the day";
}

export const SITUATION_HEADING = 'LIME Signal Market Situation Report';
export const SITUATION_TEASER =
  'The LIME Signalworks market situation report is a plain-language summary of conditions, written after the close and dated.';

export const looksDirective = (s) => DIRECTIVE_VOCAB.test(neutral(s));
export const adviceHits = (s) => ADVICE_BANNED.filter((r) => r.test(neutral(s))).map(String);

export class HarborVoiceError extends Error {}

/* ---------- "How to read Harbor Now" key (2026-11-25) ----------
 * Owner: Harbor Now is a tour guide to how Rosie's rules read the day, and every metaphor
 * needs a plain meaning. The key is fixed text plus the glossary in data/harbor-glossary.json
 * (the same file the daily editions take their images from). It renders on every Harbor
 * page and passes the same advice and voice gates as the editions.
 */
export const HARBOR_KEY = {
  heading: 'How to read Harbor Now',
  intro:
    'Harbor Now is a plain-language tour of how the Harbor rules read the day. A few sea and ' +
    'weather images make the picture easier than chart terms. Each one means exactly one ' +
    'thing, listed below, and each edition explains an image in brackets the first time it appears.',
  lightsHeading: 'The three lights the Harbor rules line up',
  lights: [
    ['The tide.', 'The broad market, big tech and small boats. The tide is rising when all three close above rising trend lines.'],
    ['The hot sector.', 'The sector fund strongest against the tide over recent sessions and today, and whether it is rising with the tide.'],
    ['The strongest names inside it.', "Names in that sector, from the operator's Watchlist I first, that are rising and stronger than the tide."],
  ],
  lightsClose:
    'When all three point the same way, the lights line up. That is a description of the day, not a signal to trade.',
  glossaryHeading: 'The images in each edition, and what they mean',
};

export async function loadGlossary() {
  return JSON.parse(await readFile(new URL('../data/harbor-glossary.json', import.meta.url), 'utf8'));
}

export const keyText = (g, k = HARBOR_KEY) =>
  [k.heading, k.intro, k.lightsHeading, ...k.lights.flat(), k.lightsClose, k.glossaryHeading,
    ...g.entries.flatMap((e) => [e.image, e.inline, e.meaning, e.term])].join(' ');

/** Fails the build if the key or the glossary ever reads as advice or slips into "we". */
export function checkKey(g, k = HARBOR_KEY) {
  const seen = new Set();
  for (const e of g.entries) {
    for (const f of ['id', 'image', 'inline', 'meaning', 'term']) {
      if (!e[f] || typeof e[f] !== 'string') throw new HarborVoiceError(`glossary entry ${e.id || '?'} has no ${f}`);
    }
    if (seen.has(e.image.toLowerCase())) throw new HarborVoiceError(`glossary image "${e.image}" is used twice`);
    seen.add(e.image.toLowerCase());
  }
  const text = keyText(g, k);
  const hits = adviceHits(text);
  if (hits.length) throw new HarborVoiceError(`Harbor key reads as advice: ${hits.join(', ')}`);
  if (pluralVoice(text)) throw new HarborVoiceError('Harbor key says "we/us"');
}

/* Color Weather's seven bands (owner order, 2026-12-09): gray first, then the rising bands,
 * then the falling bands, ending in red. Colors are the 7-band layer of LIME_Color_Weather.pine.
 * Plain lines describe the momentum reading only; they never say what to do. */
export const COLOR_WEATHER_BANDS = [
  ['Neutral', '#222222', 'Calm. No clear push up or down yet.'],
  ['Weak Bull', '#003F7F', 'A gentle upward push is starting to show.'],
  ['Mid Bull', '#005F7F', 'A steadier upward push, growing stronger.'],
  ['Strong Bull', '#007F7F', 'A strong rising push. Buyers are firmly in charge.'],
  ['Weak Bear', '#5F3F00', 'A gentle downward push is starting to show.'],
  ['Mid Bear', '#7F1F00', 'A steadier downward push, growing stronger.'],
  ['Strong Bear', '#5F0000', 'A strong falling push. Sellers are firmly in charge.'],
];
export const COLOR_WEATHER_URL = 'https://www.tradingview.com/script/gLb4aN8w-KW-Color-Weather/';

function renderColorWeatherBands() {
  const items = COLOR_WEATHER_BANDS.map(([name, hex, line], i) => {
    const gap = i === 2 || i === 5 ? ' hn-cw__item--gap' : '';
    return `
                <li class="hn-cw__item${gap}"><span class="hn-cw__bar" style="background:${hex}" aria-hidden="true"></span><span class="hn-cw__text"><strong>${esc(name)}.</strong> ${esc(line)}</span></li>`;
  }).join('');
  return `
              <div class="hn-cw" data-color-weather>
              <h4 class="hn-cw__h">KW Color Weather&trade;: seven color bars, from gray to red</h4>
              <ol class="hn-cw__list">${items}
              </ol>
              <p class="hn-cw__note"><a href="${COLOR_WEATHER_URL}" target="_blank" rel="noopener noreferrer">KW Color Weather&trade;</a> is a very important indicator for TradingView.</p>
              </div>`;
}

function renderKey(g, k = HARBOR_KEY) {
  const lights = k.lights.map(([t, b]) => `
              <li><strong>${esc(t)}</strong> ${esc(b)}</li>`).join('');
  const termHtml = (e) =>
    e.id === 'harbor'
      ? `<a href="/how-keelwise-trading-works/#evidence">${esc(e.term)}</a>`
      : esc(e.term);
  const entries = g.entries.map((e) => {
    const graphic = e.id === 'weather' ? renderGraphic('weather') + renderColorWeatherBands() : '';
    return `
              <div><dt>${esc(cap1(e.image))} <span class="hn-key__term">${termHtml(e)}</span></dt><dd>${esc(e.meaning)}</dd>${graphic}</div>`;
  }).join('');
  return foldPanel({
    className: 'hn-guide hn-key',
    id: 'how-to-read',
    attrs: ' data-harbor-key',
    summary: `<h2 class="hn-h">${esc(k.heading)}</h2>`,
    teaser: 'The tide, the lights, and the weather of the day.',
    body: `<p>${esc(k.intro)}</p>
            <h3 class="hn-key__h">${esc(k.lightsHeading)}</h3>
            <ol class="hn-guide__list">${lights}
            </ol>
            <p>${esc(k.lightsClose)}</p>
            <h3 class="hn-key__h">${esc(k.glossaryHeading)}</h3>
            <dl class="hn-wx hn-key__list" data-harbor-glossary>${entries}
            </dl>`,
  });
}
const cap1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/* ---------- "How to use Harbor Now well" (2026-11-01) ---------- */

/**
 * A short reading guide on the Harbor Now index. It is about how to READ the report, never
 * about what to do in the market, and it goes through the same advice gate as the editions
 * (ADVICE_BANNED, no "we/us"): buildHarbor fails if a line slips. The stale date is not
 * written here; the page's own restart note shows it. First-person "my" is recast to a
 * named subject (2026-12-01).
 */
export const HARBOR_GUIDE = {
  heading: 'How to use Harbor Now well',
  intro:
    'It describes conditions. It is a lighthouse, not a steering wheel. These six habits make it read best.',
  habits: [
    ['The date comes first.',
      'Every edition is stamped with the close it describes. Last Tuesday\'s report is history, not ' +
      'news. Start with the newest edition at the top of the page.'],
    ['Mood before numbers.',
      'The headline gives the shape of the day in a breath: broad green, broad red, mixed, calm or ' +
      'jumpy. Take in the weather before any single figure.'],
    ['Three funds, side by side.',
      'The broad market, big tech and small boats show whether a move was broad or ' +
      'narrow. One green fund among two red ones is a narrow day.'],
    ['Volatility is the room temperature.',
      'The swell rising or easing shows how nervous the market felt. It colors the day.'],
    ['A week tells a story.',
      'One edition is a snapshot. Five in a row, from the archive, show whether calm is settling in ' +
      'or jitters are building.'],
    ['Context for the rules.',
      "Harbor Now sits beside the written rules and the operator's Workstation as background."],
  ],
  close:
    'Read that way, Harbor Now is good company: a clear, honest, dated picture of the day.',
};

export const guideText = (g = HARBOR_GUIDE) =>
  [g.heading, g.intro, ...g.habits.flat(), g.close].join(' ');

/** Fails the build if the guide ever reads as advice or slips into "we". */
export function checkGuide(g = HARBOR_GUIDE) {
  const text = guideText(g);
  const hits = adviceHits(text);
  if (hits.length) throw new HarborVoiceError(`Harbor guide reads as advice: ${hits.join(', ')}`);
  if (pluralVoice(text)) throw new HarborVoiceError('Harbor guide says "we/us"');
}

/* ---------- Harbor page graphics (2026-12-01) ----------
 * Three illustrative panels Noal approved for the Harbor Now page: weather
 * (calm / choppy / stormy), the four-fund range meter (midday and close),
 * and the five-day week strip. They are fixed pictures with an "Example"
 * mark already in the artwork, never live readings. Weather sits in the
 * "How to read" key, beside the weather glossary entry (every Harbor page).
 * The range meter and week strip sit in "How to use Harbor Now well", after
 * "Four funds, side by side" and "A week tells a story" (index only).
 * Files live in assets/ and are copied into harbor-now/ at build time so the
 * Harbor FTPS upload (which can write only harbor-now/) can take them live.
 */
const GRAPHICS_DIR = '/harbor-now/graphics';
export const HARBOR_GRAPHICS = {
  weather: {
    id: 'weather',
    habit: null,
    glossaryId: 'weather',
    anchor: 'harbor-weather',
    file: 'harbor-weather',
    width: 1080,
    height: 720,
    alt:
      'Harbor weather, an example: three cards labeled Calm, Choppy and Stormy. Calm is highlighted and marked Today.',
    caption:
      'The weather as calm, choppy or stormy. The day marked Today is an example.',
  },
  range: {
    id: 'range',
    habit: 'Three funds, side by side.',
    glossaryId: null,
    anchor: 'range-meter',
    file: 'range-meter',
    width: 1080,
    height: 860,
    alt:
      'Range meter, an example: three bars for the S&P 500, Nasdaq 100 and small caps, each with a 12:30 midday mark and a 4:30 close mark along the day\'s range, from near the bottom to near the top.',
    caption:
      'Each fund\'s place in the day\'s range, from near the bottom to near the top, at midday and at the close. The marks are an example.',
  },
  week: {
    id: 'week',
    habit: 'A week tells a story.',
    glossaryId: null,
    anchor: 'week-strip',
    file: 'week-strip',
    width: 1080,
    height: 680,
    alt:
      'This week in the harbor, an example of five days at a glance: Monday calm, Tuesday calm, Wednesday choppy, Thursday stormy, and Friday calm and marked Today.',
    caption:
      'Five days of harbor weather at a glance. The week shown is an example.',
  },
};

export const graphicsText = (graphics = HARBOR_GRAPHICS) =>
  Object.values(graphics).flatMap((g) => [g.alt, g.caption]).join(' ');

/** Fails the build if a graphic's alt or caption reads as advice or slips into "we". */
export function checkGraphics(graphics = HARBOR_GRAPHICS) {
  const text = graphicsText(graphics);
  const hits = adviceHits(text);
  if (hits.length) throw new HarborVoiceError(`Harbor graphics read as advice: ${hits.join(', ')}`);
  if (pluralVoice(text)) throw new HarborVoiceError('Harbor graphics say "we/our/us"; Rosie says "I"');
}

function renderGraphic(id, graphics = HARBOR_GRAPHICS) {
  const g = graphics[id];
  if (!g) throw new Error(`unknown Harbor graphic: ${id}`);
  const png = `${GRAPHICS_DIR}/${g.file}.png`;
  const webp = `${GRAPHICS_DIR}/${g.file}.webp`;
  return `
            <figure class="hn-figure" id="${esc(g.anchor)}">
              <picture>
                <source type="image/webp" srcset="${esc(webp)}" />
                <img src="${esc(png)}" width="${g.width}" height="${g.height}" alt="${esc(g.alt)}" loading="lazy" decoding="async" />
              </picture>
              <figcaption>${esc(g.caption)}</figcaption>
            </figure>`;
}

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Copy the graphics and their CSS into harbor-now/ (wiped at the start of each build). */
async function copyHarborGraphics(outDir) {
  const srcImg = path.join(REPO_ROOT, 'assets', 'img', 'harbor');
  const destImg = path.join(outDir, 'graphics');
  await mkdir(destImg, { recursive: true });
  for (const g of Object.values(HARBOR_GRAPHICS)) {
    for (const ext of ['png', 'webp']) {
      await cp(path.join(srcImg, `${g.file}.${ext}`), path.join(destImg, `${g.file}.${ext}`));
    }
  }
  await cp(
    path.join(REPO_ROOT, 'assets', 'css', 'harbor-graphics.css'),
    path.join(outDir, 'harbor-graphics.css'),
  );
}

/** Source of truth in the repo; copied into harbor-now/ so the existing FTPS job can take it live. */
export const MEET_HARBOR_NOW_VIDEO_SRC = '/harbor-now/meet-harbor-now.mp4';
export const MEET_HARBOR_NOW_POSTER_SRC = '/harbor-now/meet-harbor-now-poster.png';
export const MEET_HARBOR_NOW_REPO_VIDEO = 'assets/video/meet-harbor-now.mp4';
export const MEET_HARBOR_NOW_REPO_POSTER = 'assets/img/video/meet-harbor-now-poster.png';
export const MEET_HARBOR_NOW_CAPTION = 'Meet Harbor Now (1:23)';
export const MEET_HARBOR_NOW_DURATION = 'PT1M23S';

function renderMeetHarborNowVideo() {
  return `
          <figure class="page-video" data-meet-harbor-now>
            <h2 class="hn-h">${MEET_HARBOR_NOW_CAPTION}</h2>
            <video
              class="page-video__player"
              src="${MEET_HARBOR_NOW_VIDEO_SRC}"
              poster="${MEET_HARBOR_NOW_POSTER_SRC}"
              width="1920"
              height="1080"
              controls
              playsinline
              preload="metadata"
            >
              <p><a href="${MEET_HARBOR_NOW_VIDEO_SRC}" target="_blank" rel="noopener noreferrer">Download Meet Harbor Now</a> (1:23).</p>
            </video>
          </figure>`;
}

async function copyMeetHarborNowVideo(outDir) {
  await cp(path.join(REPO_ROOT, MEET_HARBOR_NOW_REPO_VIDEO), path.join(outDir, 'meet-harbor-now.mp4'));
  await cp(path.join(REPO_ROOT, MEET_HARBOR_NOW_REPO_POSTER), path.join(outDir, 'meet-harbor-now-poster.png'));
}

/**
 * The optional "how to use Harbor Now" video link. Rendered only when
 * canonical.videos.harborHowTo.url holds a real URL; until then nothing shows.
 */
function guideVideo(canonical) {
  const v = canonical && canonical.videos && canonical.videos.harborHowTo;
  if (!v || typeof v.url !== 'string' || !v.url) return '';
  return `
            <p class="video-row"><a class="video-cta" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" data-video="harbor-how-to"><span class="video-cta__label">${esc(v.label)}</span><span class="ext" aria-hidden="true">&#8599;</span><span class="sr-only"> (opens in a new tab)</span></a></p>`;
}

function renderGuide(canonical, g = HARBOR_GUIDE) {
  const byHabit = Object.fromEntries(
    Object.entries(HARBOR_GRAPHICS).filter(([, x]) => x.habit).map(([id, x]) => [x.habit, id]),
  );
  const items = g.habits
    .map(([title, body]) => {
      const graphic = byHabit[title] ? renderGraphic(byHabit[title]) : '';
      return `
              <li><strong>${esc(title)}</strong> ${esc(body)}${graphic}</li>`;
    })
    .join('');
  const first = `${g.intro.split('.').filter(Boolean)[0]}.`;
  const rest = g.intro.slice(first.length).trim();
  return foldPanel({
    className: 'hn-guide',
    id: 'how-to-use',
    attrs: ' data-harbor-guide',
    summary: `<h2 class="hn-h">${esc(g.heading)}</h2>`,
    teaser: esc(first),
    body: `${rest ? `<p>${esc(rest)}</p>` : ''}
            <ol class="hn-guide__list">${items}
            </ol>
            <p class="hn-guide__close">${esc(g.close)}</p>${guideVideo(canonical)}`,
  });
}

const EMPTY_VOICE = Object.freeze({ rewrites: {}, descriptive: [] });

export async function loadVoice(root, date) {
  try {
    const v = JSON.parse(await readFile(path.join(root, VOICE_DIR, `${date}.json`), 'utf8'));
    return { rewrites: v.rewrites || {}, descriptive: v.descriptive || [] };
  } catch (e) {
    if (e.code === 'ENOENT') return EMPTY_VOICE;
    throw e;
  }
}

/**
 * Returns speak(field, source, project) for one edition, plus finish() which throws if any
 * directive-looking text has no rewrite, any advice wording would render, or the voice file
 * names text the edition does not contain.
 */
export function voiceFor(date, voice = EMPTY_VOICE) {
  const file = `${VOICE_DIR}/${date}.json`;
  const descriptive = new Set(voice.descriptive);
  const usedRewrites = new Set();
  const usedDescriptive = new Set();
  const unknown = [];
  const banned = [];
  const plural = [];
  const speak = (field, source, project = (x) => x) => {
    const src = String(source ?? '');
    let out;
    if (Object.hasOwn(voice.rewrites, src)) {
      usedRewrites.add(src);
      out = voice.rewrites[src];
    } else {
      out = project(src);
      if (out == null) return null;
      if (looksDirective(out)) {
        if (descriptive.has(out)) usedDescriptive.add(out);
        else unknown.push(`${field}: "${out}"`);
      }
    }
    out = tickerWords(crewWording(out));
    const hits = adviceHits(out);
    if (hits.length) banned.push(`${field}: "${out}" (${hits.join(', ')})`);
    if (pluralVoice(out) || /\bour\b/i.test(neutral(out))) plural.push(`${field}: "${out}"`);
    return scrub(out);
  };
  const finish = () => {
    const problems = [];
    if (unknown.length) {
      problems.push(
        `directive-looking text with no rewrite. Add each to "rewrites" in ${file} ` +
          `(or to "descriptive" if it only describes the market):\n    - ${unknown.join('\n    - ')}`,
      );
    }
    if (banned.length) problems.push(`advice wording would render:\n    - ${banned.join('\n    - ')}`);
    if (plural.length) {
      problems.push(
        `"we/our/us" would render. Fix in ${file}:\n    - ${plural.join('\n    - ')}`,
      );
    }
    const staleR = Object.keys(voice.rewrites).filter((k) => !usedRewrites.has(k));
    const staleD = [...descriptive].filter((k) => !usedDescriptive.has(k));
    if (staleR.length || staleD.length) {
      problems.push(`${file} names text this edition does not render:\n    - ${[...staleR, ...staleD].join('\n    - ')}`);
    }
    if (problems.length) throw new HarborVoiceError(`Harbor Now ${date}: ${problems.join('\n  ')}`);
  };
  return { speak, finish };
}

const SYMBOLS = [
  ['spy', 'SPY', 'S&P 500 ETF'],
  ['qqq', 'QQQ', 'Nasdaq 100 ETF'],
  ['dia', 'DIA', 'Dow 30 ETF'],
  ['iwm', 'IWM', 'Russell 2000 ETF'],
];

/** Allowlist projection: the only shape a page is ever rendered from, in the site's voice. */
export function publicEdition(date, raw, voice = EMPTY_VOICE) {
  const wx = raw.weather || {};
  const { speak, finish } = voiceFor(date, voice);
  const ed = {
    date,
    // Editions written by the daily publisher (scripts/harbor-daily.mjs) carry a schema;
    // the 47 copied July-September editions do not.
    schema: typeof raw.schema === 'string' ? raw.schema : null,
    title: speak('title', raw.title),
    tag: speak('tag', raw.tag),
    // Daily editions open with short bullets; legacy editions keep their one-paragraph tag.
    lead: Array.isArray(raw.lead) ? raw.lead.map((l, i) => speak(`lead ${i + 1}`, l)) : null,
    rows: SYMBOLS.filter(([k]) => wx[k]).map(([k, symbol, name]) => ({
      symbol,
      name,
      price: scrub(wx[k].price ?? ''),
      change: scrub(wx[k].change ?? ''),
      high52: wx[k].high52 ? scrub(wx[k].high52) : '',
      read: speak(`${symbol} read`, wx[k].read),
    })),
    sentiment: { label: speak('sentiment label', wx.sentiment?.label), qualifier: speak('sentiment', wx.sentiment?.qualifier) },
    volatility: speak('volatility', wx.volatility),
    tone: speak('tone', wx.tone),
    cluster: (raw.cluster || []).map((c) => speak('cluster', c, publicClusterLine)).filter(Boolean),
    // The daily publisher's three-way line-up (tide, hot sector, strongest names).
    convergence: raw.convergence
      ? {
          summary: speak('convergence summary', raw.convergence.summary),
          items: (raw.convergence.items || []).map((c) => speak('convergence', c)),
        }
      : null,
  };
  finish();
  return ed;
}

/** Allowlisted 12:30 update. Four short lines, words only. */
export function publicMidday(date, raw, voice = EMPTY_VOICE) {
  const { speak, finish } = voiceFor(`${date} midday`, voice);
  const ed = {
    heading: 'Update, 12:30 PM ET',
    tide: speak('midday tide', raw.tide),
    weather: speak('midday weather', raw.weather),
    lights: speak('midday lights', raw.lights),
    range: speak('midday range', raw.range),
  };
  finish();
  return ed;
}

/** Allowlisted 4:30 wrap-up. Three short lines, words only. */
export function publicWrapup(date, raw, voice = EMPTY_VOICE) {
  const { speak, finish } = voiceFor(`${date} wrap-up`, voice);
  const ed = {
    heading: 'Wrap-up, 4:30 PM ET',
    tide: speak('wrap-up tide', raw.tide),
    weather_lights: speak('wrap-up weather and lights', raw.weather_lights),
    range: speak('wrap-up range', raw.range),
  };
  finish();
  return ed;
}

/** Operator News-to-Sectors brief. Plain public copy; not run through Rosie voice rewrites. */
export function publicBrief(date, raw) {
  const items = (raw.items || []).map((it) => ({
    news: String(it.news || '').trim(),
    up: String(it.up || '').trim(),
    down: String(it.down || '').trim(),
    reason: String(it.reason || '').trim(),
  })).filter((it) => it.news);
  if (!items.length) throw new Error(`Harbor brief ${date} has no items`);
  return {
    heading: raw.heading || `News to Sectors — ${prettyDate(date)}`,
    date,
    items,
    bottom_line: String(raw.bottom_line || '').trim(),
    note: String(raw.note || '').trim(),
  };
}

/* ---------- dates ---------- */

const asUtc = (iso) => new Date(`${iso}T00:00:00Z`);
const fmt = (iso, opts) => asUtc(iso).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
export const longDate = (iso) => fmt(iso, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
export const prettyDate = (iso) => fmt(iso, { year: 'numeric', month: 'long', day: 'numeric' });
const shortDate = (iso) => fmt(iso, { year: 'numeric', month: 'short', day: 'numeric' });

/** Today's date in New York (the market's zone), or HARBOR_NOW_TODAY for tests. */
export function todayIso() {
  if (process.env.HARBOR_NOW_TODAY) return process.env.HARBOR_NOW_TODAY;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}
export const daysBetween = (a, b) => Math.round((asUtc(b) - asUtc(a)) / 86400000);

/* ---------- static canon reference (generic Rosie rules, from new.py) ---------- */

const CANON = [
  ['Operator Logic', [
    'The Keelwise Trading server operates in this order: observe, classify, rank, propose, then execute only if allowed.',
    "The Keelwise Trading server's core verdict states are Enter, Watch, and Avoid.",
    'The Keelwise Trading server judges each symbol relative to the broad market\'s weather, not in isolation.',
    'Symbols equal to or slightly stronger than the broad market lean favorable for entry; setups weaker than the broad market are lower quality.',
  ]],
  ['Entry Rules', [
    'Blue progression is light blue to medium blue to dark blue. Weakness progression is yellow to orange to red-orange to red.',
    'The Keelwise Trading server uses the 1-hour chart range tool workflow with recurring 1% or 2% structure bands where relevant.',
    'About 0.5% is treated as the conservative seed-entry strike zone near support.',
    'The Keelwise Trading server prefers entries near a recent low with the K line crossing above its signal line, rather than entries at extended prices.',
    'If price leaves the entry band, the verdict downgrades from Enter to Watch or Avoid.',
  ]],
  ['Operator Chart Tools', [
    'Range Tool 1: maroon arrows, anchored at the left-side peak, expanded to 0.5%.',
    'Range Tool 2: prior high down to the low, color bar set to light blue.',
    'These tools define the safe strike zone and pullback structure, not a blind trigger.',
  ]],
  ['Risk Rules', [
    'The Keelwise Trading server remains approval-based first.',
    'Risk per trade follows the season: Conservative 1.5%, Normal 2.5%, Aggressive 3.5%.',
    'The daily stop follows the season: Conservative 2.5%, Normal 3.5%, Aggressive 5%.',
    'Total open risk follows the season: Conservative 4.5%, Normal 7.5%, Aggressive 10.5%.',
    'A market safety switch moves the Keelwise Trading server to Conservative when the broad market is below its 200-day average or the swell is above 25.',
    'The operator can always choose the mode.',
    'No trade is sent unless the route is intentionally armed by the operator.',
    'After each entry, the Keelwise Trading server creates or requires protective stop logic immediately, not as an afterthought.',
    'Stop placement respects structure and the last qualified support area, not an arbitrary fixed percent.',
    'The Keelwise Trading server helps prevent revenge behavior by locking out low-quality re-entries after failed setups until conditions improve.',
    'Near all-time highs, the Keelwise Trading server respects stops sooner; the distance back to support is shorter there.',
  ]],
  ['Performance Rules', [
    'The Keelwise Trading server maintains a journal and performance review trail so rules can be tuned over time.',
    'Canon and tactics are kept distinct — doctrine governs what the Keelwise Trading server is allowed to do, tactics govern how the Keelwise Trading server interprets setups inside those bounds.',
  ]],
  ['Canon vs. Tactics', [
    'Harbor Now canon defines how the Keelwise Trading server reads the sea state and runs the account — the top-level doctrine that constrains what the Keelwise Trading server is allowed to do.',
    'Tactics live underneath and may evolve, as long as they remain inside canon.',
    'Changes to canon are rare, deliberate edits, not session-by-session adjustments.',
  ]],
];

/**
 * Canon lines that contain vocabulary words but only describe Rosie (her verdict labels, her
 * protective stop logic). Every other canon line passes the same voice gates as edition text;
 * lines that read as directives were rewritten above (CANON_REWRITTEN lists the originals).
 */
export const CANON_DESCRIPTIVE = [
  "The Keelwise Trading server's core verdict states are Enter, Watch, and Avoid.",
  'After each entry, the Keelwise Trading server creates or requires protective stop logic immediately, not as an afterthought.',
  'If price leaves the entry band, the verdict downgrades from Enter to Watch or Avoid.',
  'The Keelwise Trading server maintains a journal and performance review trail so rules can be tuned over time.',
];
export const CANON_REWRITTEN = {
  'Rosie prefers entries near a recent low with K line crossing above its signal line, rather than chasing extended price.':
    'The Keelwise Trading server prefers entries near a recent low with the K line crossing above its signal line, rather than entries at extended prices.',
  'After each buy, Rosie creates or requires protective stop logic immediately, not as an afterthought.':
    'After each entry, the Keelwise Trading server creates or requires protective stop logic immediately, not as an afterthought.',
  'Near-ATH tape means stops must be respected faster — extended distance to support is lower here.':
    'Near all-time highs, the Keelwise Trading server respects stops sooner; the distance back to support is shorter there.',
  'Canon and tactics stay distinct — doctrine governs what Rosie is allowed to do, tactics govern how Rosie interprets setups inside those bounds.':
    'Canon and tactics are kept distinct — doctrine governs what the Keelwise Trading server is allowed to do, tactics govern how the Keelwise Trading server interprets setups inside those bounds.',
  'Harbor Now canon defines sea-state reading and account posture — the top-level doctrine that constrains what Rosie is allowed to do.':
    'Harbor Now canon defines how the Keelwise Trading server reads the sea state and runs the account — the top-level doctrine that constrains what the Keelwise Trading server is allowed to do.',
};
export const canonLines = () => CANON.flatMap(([h, items]) => [h, ...items]);

/** The canon block passes the same gates as edition text. */
export function checkCanon() {
  const problems = [];
  for (const line of canonLines()) {
    if (looksDirective(line) && !CANON_DESCRIPTIVE.includes(line)) problems.push(`directive-looking canon line: "${line}"`);
    const hits = adviceHits(line);
    if (hits.length) problems.push(`advice wording in canon line: "${line}" (${hits.join(', ')})`);
  }
  if (problems.length) throw new HarborVoiceError(`Harbor Now canon:\n    - ${problems.join('\n    - ')}`);
}


/** Extra space after every third item on long public lists (7+). */
const ticksClass = (count, extras = '') =>
  `ticks${extras}${count >= 7 ? ' list-groups-of-3' : ''}`;

const renderCanon = () =>
  CANON.map(
    ([h, items]) => `
              <h3>${esc(h)}</h3>
              <ul class="${ticksClass(items.length)}">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`,
  ).join('');

/* ---------- page pieces ---------- */

function renderTable(ed) {
  // Columns appear only when an edition has them: the daily publisher writes no prices
  // (words mode: no numbers at all; pct mode: rounded change only).
  const hasPrice = ed.rows.some((r) => r.price);
  const hasChange = ed.rows.some((r) => r.change);
  const rows = ed.rows
    .map(
      (r) => `
                <tr>
                  <th scope="row"><span class="sym" data-symbol="${esc(r.symbol)}">${esc(tickerWords(r.symbol))}</span>
                    <span class="sym__name">${esc(r.name)}</span>
                    <span class="hn-read">${esc(r.read)}</span>
                  </th>${hasPrice ? `
                  <td class="num">${esc(r.price)}</td>` : ''}${hasChange ? `
                  <td class="num ${r.change.trim().startsWith('-') ? 'num--down' : 'num--up'}">${esc(r.change)}</td>` : ''}${hasPrice ? `
                  <td class="num hn-hi">${r.high52 ? esc(r.high52) : '&mdash;'}</td>` : ''}
                </tr>`,
    )
    .join('');
  return `<div class="table-wrap">
              <table class="data-table hn-table" data-harbor-table>
                <caption class="sr-only">Index fund closes, ${esc(longDate(ed.date))}</caption>
                <thead>
                  <tr>
                    <th scope="col">${hasPrice || hasChange ? 'Fund' : 'Fund and how it closed'}</th>${hasPrice ? `
                    <th scope="col" class="num">Close</th>` : ''}${hasChange ? `
                    <th scope="col" class="num">Change</th>` : ''}${hasPrice ? `
                    <th scope="col" class="num hn-hi">52-wk high</th>` : ''}
                  </tr>
                </thead>
                <tbody>${rows}
                </tbody>
              </table>
            </div>`;
}

function renderMidday(md) {
  if (!md) return '';
  return `
          <section class="panel hn-panel hn-update hover-panel" data-harbor-midday>
            <div class="panel__head hover-panel__heading">
              <p class="label">${esc(md.heading)}</p>
            </div>
            <div class="hover-panel__body">
            <ul class="ticks hn-list">
              <li>${esc(md.tide)}</li>
              <li>${esc(md.weather)}</li>
              <li>${esc(md.lights)}</li>
              <li>${esc(md.range)}</li>
            </ul>
            </div>
          </section>`;
}

function renderWrapup(w) {
  if (!w) return '';
  return `
          <section class="panel hn-panel hn-wrapup hover-panel" data-harbor-wrapup>
            <div class="panel__head hover-panel__heading">
              <p class="label">${esc(w.heading)}</p>
            </div>
            <div class="hover-panel__body">
            <p>${esc(w.tide)}</p>
            <p>${esc(w.weather_lights)}</p>
            <p>${esc(w.range)}</p>
            </div>
          </section>`;
}

function renderBrief(b) {
  if (!b) return '';
  const items = b.items
    .map(
      (it) => `
            <li>
              <p>${esc(it.news)}</p>
              ${it.up ? `<p>Typically up: ${esc(it.up)}</p>` : ''}
              ${it.down ? `<p>Typically down: ${esc(it.down)}</p>` : ''}
              ${it.reason ? `<p>${esc(it.reason)}</p>` : ''}
            </li>`,
    )
    .join('');
  const bottom = b.bottom_line ? `<p class="hn-brief__bottom">${esc(b.bottom_line)}</p>` : '';
  const note = b.note ? `<p>${esc(b.note)}</p>` : '';
  return `
          <section class="panel hn-panel hn-brief hover-panel" id="news-to-sectors" data-harbor-brief>
            <div class="panel__head hover-panel__heading">
              <p class="label">${esc(b.heading)}</p>
            </div>
            <div class="hover-panel__body">
            <ul class="${ticksClass(b.items.length, ' hn-list')}">${items}
            </ul>
            ${bottom}
            ${note}
            </div>
          </section>`;
}

function extrasFor(date, midByDate, wrapByDate, briefByDate = {}) {
  return renderBrief(briefByDate[date]) + renderMidday(midByDate[date]) + renderWrapup(wrapByDate[date]);
}

function renderEditionBody(ed, headingLevel = 'h1', { fold = true } = {}) {
  const cluster = ed.cluster.length
    ? `
          <h2 class="hn-h">${ed.schema ? "The operator's watch lists" : 'Cluster behavior'}</h2>
          <ul class="${ticksClass(ed.cluster.length, ' hn-list')}" data-harbor-cluster>${ed.cluster.map((c) => `
            <li>${esc(c)}</li>`).join('')}
          </ul>`
    : '';
  const conv = ed.convergence
    ? `
          <div class="hn-conv" data-harbor-convergence>
            <p class="label">Where the Keelwise Trading server's signals line up</p>
            <p>${esc(ed.convergence.summary)}</p>
            <ul class="${ticksClass(ed.convergence.items.length, ' hn-list')}">${ed.convergence.items.map((c) => `
              <li>${esc(c)}</li>`).join('')}
            </ul>
            <p class="hn-conv__key"><a class="anchor-link" href="#how-to-read">How to read Harbor Now</a></p>
          </div>`
    : '';
  const head = `<div class="panel__head${fold ? ' hover-panel__heading' : ''}">
              <p class="label" data-harbor-date>Close of <time datetime="${ed.date}">${esc(longDate(ed.date))}</time></p>
              <p class="flag">Dated report — not real-time data</p>
            </div>`;
  const inner = `
            <${headingLevel} class="hn-title">${esc(ed.title)}</${headingLevel}>
            ${ed.lead ? `<ul class="${ticksClass(ed.lead.length, ' hn-list hn-lead')}" data-harbor-lead>${ed.lead.map((l) => `
              <li>${esc(l)}</li>`).join('')}
            </ul>` : `<p class="hn-tag">${esc(ed.tag)}</p>`}${conv}
            ${renderTable(ed)}
            <dl class="hn-wx">
              <div><dt>Sentiment</dt><dd><strong>${esc(ed.sentiment.label)}</strong> — ${esc(ed.sentiment.qualifier)}</dd></div>
              <div><dt>The swell</dt><dd>${esc(ed.volatility)}</dd></div>
              <div><dt>Tone</dt><dd>${esc(ed.tone)}</dd></div>
            </dl>`;
  if (!fold) {
    return `<div class="panel hn-panel">
            ${head}
            ${inner}
          </div>${cluster}`;
  }
  return `<div class="panel hn-panel hover-panel" data-harbor-edition-panel>
            ${head}
            <div class="hover-panel__body">
            ${inner}
            </div>
          </div>${cluster}`;
}

const notice = () => foldPanel({
  className: 'notice hn-notice',
  attrs: ' data-harbor-notice',
  summary: '<span class="label">Please read</span>',
  teaser: esc(HARBOR_NOTICE.split('.')[0] + '.'),
  body: `<p>${esc(HARBOR_NOTICE)}</p>`,
});

/* ---------- freshness (2026-11-25) ----------
 * A static page is not rebuilt when publishing stops, so a build-time "stale" check can
 * never fire on the live site. Instead every page carries an empty, hidden note that
 * harbor-now/fresh.js fills in the visitor's browser, counting NYSE trading days (same
 * calendar and code as the publisher) between the newest edition and the newest close an
 * edition should exist for (6:30 PM New York time):
 *   0 late   nothing shown
 *   1-2 late soft note    (data-level="soft")
 *   3+ late  clear notice (data-level="clear")
 * Until the first daily-publisher edition exists, a calm line takes its place instead.
 */
export const RESUME_NOTE = 'Daily editions resume soon; the archive below is from July–September.';
export const FRESH_SOFT_AFTER = 1;
export const FRESH_CLEAR_AFTER = 3;
export const freshSoftText = (pretty) =>
  `The newest edition here is from ${pretty}. The next one is running late.`;
export const freshClearText = (pretty, n) =>
  `Harbor Now is behind: the latest edition is from ${pretty}, and ${n} trading days have closed since.`;

const freshness = (latest, resume) =>
  resume
    ? `<p class="warm-note hn-stale" data-harbor-resume>${esc(RESUME_NOTE)}</p>`
    : `<p class="warm-note hn-stale" data-harbor-fresh data-latest="${esc(latest)}" role="status" hidden></p>`;

/** The browser freshness script, built from the same functions the publisher uses. */
export function buildFreshScript(cal) {
  const fns = ['isTradingDay', 'addDays', 'expectedEditionDate', 'tradingDaysLate', 'nyClock']
    .map((n) => harborCalendar[n].toString().replace(/^export /, ''))
    .join('\n');
  return `/* Harbor Now freshness note. Generated by src/harbor.mjs from src/harbor-calendar.mjs and
   data/market-calendar.json; do not edit. Counts NYSE trading days since the newest edition. */
(function () {
  'use strict';
  var CAL = ${JSON.stringify({ calendar_years: cal.calendar_years, full_closures: cal.full_closures })};
${fns}
  var freshSoftText = ${freshSoftText.toString()};
  var freshClearText = ${freshClearText.toString()};
  var el = document.querySelector('[data-harbor-fresh]');
  if (!el) return;
  var latest = el.getAttribute('data-latest');
  var now = nyClock(new Date());
  var late = tradingDaysLate(latest, expectedEditionDate(now.iso, now.minutes, CAL), CAL);
  if (late < ${FRESH_SOFT_AFTER}) return;
  var pretty = new Date(latest + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  el.textContent = late >= ${FRESH_CLEAR_AFTER} ? freshClearText(pretty, late) : freshSoftText(pretty);
  el.setAttribute('data-level', late >= ${FRESH_CLEAR_AFTER} ? 'clear' : 'soft');
  el.hidden = false;
})();
`;
}

/** Open a folded panel when the visitor arrives on its hash (for example #archive). */
export function buildFoldScript() {
  return `/* Harbor Now folded panels. Open a panel when the URL hash points at it. */
(function () {
  'use strict';
  function openHash() {
    var id = location.hash.replace(/^#/, '');
    if (!id) return;
    var el = document.getElementById(id);
    if (el && el.tagName === 'DETAILS') el.open = true;
  }
  openHash();
  window.addEventListener('hashchange', openHash);
})();
`;
}

function renderSituationReport(ed) {
  return `
      <section class="section" id="market-report" aria-labelledby="market-report-title">
        <div class="shell">
          ${foldPanel({
            className: 'hn-situation-fold panel',
            attrs: ' data-market-report',
            summary: `<h2 id="market-report-title">${esc(SITUATION_HEADING)}</h2>
              <p class="hn-fold__date" data-report-asof>Close of <time datetime="${ed.date}">${esc(longDate(ed.date))}</time></p>`,
            teaser: esc(SITUATION_TEASER),
            body: `${renderTable(ed)}
            <dl class="hn-wx">
              <div><dt>Sentiment</dt><dd><strong>${esc(ed.sentiment.label)}</strong> — ${esc(ed.sentiment.qualifier)}</dd></div>
              <div><dt>The swell</dt><dd>${esc(ed.volatility)}</dd></div>
              <div><dt>Weather of the day</dt><dd>${esc(ed.tone)}</dd></div>
            </dl>`,
          })}
        </div>
      </section>`;
}

function page({ title, description, canonicalPath, body, canonical, pages, current = false, after = '', extras = [] } = {}) {
  const html = `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="robots" content="index, follow" />
${seoHead({ path: canonicalPath, title, description, jsonLd: pageGraph({ contact: canonical.contact, social: false, extras }) })}
    <meta name="color-scheme" content="dark" />
    <meta name="theme-color" content="#0b1416" />
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%231f6b45'/%3E%3Cg stroke='%23f4f6f4' stroke-width='2.5' fill='none' stroke-linecap='square'%3E%3Cpath d='M6 21l7-7 5 5 8-8'/%3E%3Cpath d='M6 26h20'/%3E%3C/g%3E%3C/svg%3E" />
    <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/inter-latin.woff2" crossorigin />
    <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/archivo-latin.woff2" crossorigin />
    <link rel="stylesheet" href="/assets/css/fonts.css" />
    <link rel="stylesheet" href="/assets/css/base.css" />
    <link rel="stylesheet" href="/assets/css/site.css" />
    <link rel="stylesheet" href="/assets/css/hover-panel.css" />
    <link rel="stylesheet" href="/harbor-now/harbor-graphics.css" />
    <script>document.documentElement.classList.add('hover-panel-js');</script>
  </head>
  <body class="hn">
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="masthead">
      <div class="shell masthead__inner">
        <a class="masthead__logo-link" href="https://www.limesignalworks.com/" target="_blank" rel="noopener noreferrer"><video class="masthead__logo masthead__lighthouse" src="/assets/img/lighthouse-loop.mp4" poster="/assets/img/lighthouse-poster.png" width="92" height="92" muted loop playsinline preload="metadata" role="img" aria-label="LIME Signalworks logo: a lighthouse shining over the sea" data-header-logo="lighthouse"></video></a>
        <a class="brand" ${brandLink('harbor')}>
          <span class="brand__name">LIME Signalworks<span class="brand__unit">LIME Enterprise</span></span>
        </a>
        <nav class="masthead__nav" aria-label="Site pages">${siteNav(pages, current ? 'harbor' : null)}</nav>
        <a class="masthead__logo-link" href="https://www.limesignalworks.com/" target="_blank" rel="noopener noreferrer"><img class="masthead__logo masthead__rosie" src="/assets/img/rosie-portrait.png?v=20261209b" width="92" height="92" alt="The Keelwise Trading server: a line-art portrait of a woman beside a small multicolored bar chart" data-header-logo="rosie" /></a>
        <a class="masthead__join" href="https://www.keelwisetrading.com/products/" target="_blank" rel="noopener noreferrer">Join Keelwise Trading Today!!</a>
      </div>
    </header>
    <main id="main">
      <section class="section hn-section">
        <div class="shell">
${body}
        </div>
      </section>
${after}
    </main>
    <footer class="foot">
      <div class="shell foot__grid">
        <div>
          <p class="label">LIME Signalworks LLC · LIME Enterprise</p>
          <p class="foot__note">
            The Keelwise Trading server is the flagship product of <a href="https://limesignalworks.com" target="_blank" rel="noopener noreferrer">LIME Signalworks, LLC</a>. LIME Signalworks also offers the
            <a href="/indicators/">LIME indicators</a> for TradingView. The daily market report, Harbor Now, is published on this
            site.
          </p>
          <p class="foot__harbor"><a class="anchor-link hn-foot-link" href="/">Back to the home page</a></p>
          <!-- Harbor pages carry no phone number (they must show no digit runs), so they link
               to the contact block on the home page. The one results note is the About results
               link in the legal nav, not a repeated disclaimer here. -->
          <p class="foot__phone"><a class="anchor-link" href="/#contact">Write to LIME Signalworks</a></p>
          <p class="foot__twin">You're in the right place. keelwisetrading.com and limesignalworks.com carry the same pages, and LIME Signalworks is the flagship behind them.</p>
          <p class="foot__copyright">${esc(canonical.copyright)}</p>
          ${legalNav({ social: false })}
        </div>
      </div>
    </footer>
    <script src="/assets/js/app.js" defer></script>
    <script src="/harbor-now/fresh.js" defer></script>
    <script src="/assets/js/hover-panel.js" defer></script>
  </body>
</html>
`;
  // Indexable only with the notice in place: refuse to emit an indexable page without it.
  if (!html.includes('data-harbor-notice') || !html.includes(esc(HARBOR_NOTICE))) {
    throw new Error(`Harbor page ${canonicalPath} is missing the required notice`);
  }
  return html;
}

/* ---------- build ---------- */

export async function loadEditions(root) {
  const dir = path.join(root, 'data', 'harbor');
  const files = (await readdir(dir)).filter((f) => /^\d{4}-\d{2}-\d{2}\.data\.json$/.test(f)).sort();
  const editions = [];
  for (const f of files) {
    const date = f.slice(0, 10);
    const raw = JSON.parse(await readFile(path.join(dir, f), 'utf8'));
    editions.push(publicEdition(date, raw, await loadVoice(root, date)));
  }
  return editions; // oldest first
}

async function loadSidecar(root, kind, project) {
  const dir = path.join(root, 'data', 'harbor');
  let names;
  try {
    names = await readdir(dir);
  } catch (e) {
    if (e.code === 'ENOENT') return {};
    throw e;
  }
  const re = new RegExp(`^(\\d{4}-\\d{2}-\\d{2})\\.${kind}\\.json$`);
  const out = {};
  for (const f of names) {
    const m = f.match(re);
    if (!m) continue;
    const date = m[1];
    const raw = JSON.parse(await readFile(path.join(dir, f), 'utf8'));
    out[date] = project(date, raw);
  }
  return out;
}

export async function buildHarbor(root, canonical, { pages, harborSections = '', blogPosts = [] } = {}) {
  if (!pages) throw new Error('buildHarbor needs the site pages for the shared menu');
  checkCanon();
  checkGuide();
  checkGraphics();
  const glossary = await loadGlossary();
  checkKey(glossary);
  const editions = await loadEditions(root);
  if (!editions.length) throw new Error('no Harbor Now editions in data/harbor/');
  const midByDate = await loadSidecar(root, 'midday', publicMidday);
  const wrapByDate = await loadSidecar(root, 'wrapup', publicWrapup);
  const briefByDate = await loadSidecar(root, 'brief', publicBrief);
  const latest = editions[editions.length - 1];
  const middayOnly = Object.keys(midByDate)
    .filter((d) => !editions.some((e) => e.date === d))
    .sort();
  const briefOnly = Object.keys(briefByDate)
    .filter((d) => !editions.some((e) => e.date === d) && !midByDate[d])
    .sort();
  const sidecarOnly = [...new Set([...middayOnly, ...briefOnly])].sort();
  // The calm "resume soon" line shows until the daily publisher's first edition exists.
  const resume = !editions.some((e) => e.schema);
  // The NYSE calendar is part of the code (copied from Rosie), so it is read from this repo
  // even when a test builds editions from a temporary root.
  const cal = JSON.parse(await readFile(new URL('../data/market-calendar.json', import.meta.url), 'utf8'));
  const out = path.join(root, 'harbor-now');
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await writeFile(path.join(out, 'fresh.js'), buildFreshScript(cal), 'utf8');
  await writeFile(path.join(out, 'fold.js'), buildFoldScript(), 'utf8');
  await copyHarborGraphics(out);
  await copyHarborFeatureCharts(out);
  await copyMeetHarborNowVideo(out);
  const inHarborByDate = await loadInHarbor(root);
  await copyInHarborFiles(root, out);
  const inHarborDate = latestInHarborDate(inHarborByDate);

  const editionsByDate = Object.fromEntries(editions.map((ed) => [ed.date, ed]));
  const archiveDates = [...new Set([
    ...editions.map((ed) => ed.date),
    ...sidecarOnly,
    ...inHarborDates(inHarborByDate),
  ])].sort();
  const archiveTitle = (date) => {
    if (editionsByDate[date]) return editionsByDate[date].title;
    if (briefByDate[date]) return briefByDate[date].heading;
    if (midByDate[date]) return midByDate[date].heading || 'Update, 12:30 PM ET';
    if (inHarborByDate[date]) return 'Today in the harbor';
    return 'Harbor Now';
  };
  const archive = [...archiveDates].reverse()
    .map(
      (date) => `
            <li><a data-harbor-edition href="/harbor-now/${date}/"><time class="hn-arch__date" datetime="${date}">${esc(shortDate(date))}</time><span class="hn-arch__title">${esc(archiveTitle(date))}</span></a>${renderInHarborArchiveLinks(date, inHarborByDate)}</li>`,
    )
    .join('');

  const indexBody = `          <div class="section__head hn-head">
            <p class="label rule-after">Harbor Now · Daily market report</p>
            <h1 class="hn-h1">Harbor Now</h1>
            <p class="label hn-motto">${esc(HARBOR_MOTTO)}</p>
            <p>Read market updates three times a day: the open, midday, and after the close.</p>
            ${freshness(latest.date, resume)}
          </div>
          ${notice()}
          ${renderMeetHarborNowVideo()}
          ${Object.keys(briefByDate)
            .filter((d) => d > latest.date)
            .sort()
            .map((d) => renderBrief(briefByDate[d]))
            .join('')}
          ${middayOnly
            .filter((d) => d > latest.date)
            .map(
              (d) => `<p class="label hn-latest-label">Update, 12:30 PM ET · ${esc(prettyDate(d))}</p>
          ${renderMidday(midByDate[d])}
          `,
            )
            .join('')}
          ${inHarborDate ? renderInHarborPanel(inHarborDate, inHarborByDate) : ''}
          ${renderHarborFeature()}
          ${foldPanel({
            className: 'hn-latest-fold',
            attrs: ' data-harbor-latest',
            summary: '<p class="label hn-latest-label">Latest edition</p>',
            teaser: esc(weatherTeaser(latest)),
            body: `${renderEditionBody(latest, 'h2', { fold: false })}${extrasFor(latest.date, midByDate, wrapByDate, briefByDate)}`,
          })}
          ${renderKey(glossary)}
          ${renderGuide(canonical)}
          ${foldPanel({
            className: 'hn-archive-fold',
            id: 'archive',
            attrs: ' data-harbor-archive-panel',
            summary: '<h2 class="hn-h">Archive</h2>',
            teaser: esc(`${editions.length} editions, ${prettyDate(editions[0].date)} to ${prettyDate(latest.date)}.`),
            body: `<p class="hn-count">${editions.length} editions, ${esc(prettyDate(editions[0].date))} to ${esc(prettyDate(latest.date))}.</p>
          <ol class="hn-arch" reversed data-harbor-archive>${archive}
          </ol>`,
          })}`;

  await writeFile(
    path.join(out, 'index.html'),
    page({
      title: 'Harbor Now — daily market report | LIME Signalworks',
      description: 'Harbor Now: a free daily market report from Keelwise Trading, in plain words. Read market updates three times a day: the open, midday, and after the close.',
      canonicalPath: '/harbor-now/',
      body: indexBody,
      canonical,
      pages,
      current: true,
      extras: [
        {
          '@type': 'VideoObject',
          name: 'Meet Harbor Now',
          description: 'A short look at Harbor Now, the LIME Signalworks daily market report.',
          thumbnailUrl: `${SITE_ORIGIN}${MEET_HARBOR_NOW_POSTER_SRC}`,
          contentUrl: `${SITE_ORIGIN}${MEET_HARBOR_NOW_VIDEO_SRC}`,
          duration: MEET_HARBOR_NOW_DURATION,
          // First published on the site Dec 3, 2026 (PR #102).
          uploadDate: '2026-12-03T08:55:32-05:00',
        },
      ],
      // 2026-11-22: the homepage's market-report explainer moved here, and the
      // "Latest from the blog" strip closes the page.
      after: renderSituationReport(latest) + '\n' + blogStrip(blogPosts),
    }),
    'utf8',
  );

  for (let i = 0; i < editions.length; i++) {
    const ed = editions[i];
    const prev = editions[i - 1];
    const next = editions[i + 1];
    const pager = [
      prev ? `<a class="anchor-link" href="/harbor-now/${prev.date}/" rel="prev">&larr; ${esc(prettyDate(prev.date))}</a>` : '',
      `<a class="anchor-link" href="/harbor-now/#archive">All editions</a>`,
      next ? `<a class="anchor-link" href="/harbor-now/${next.date}/" rel="next">${esc(prettyDate(next.date))} &rarr;</a>` : '',
    ].filter(Boolean).join('\n            ');
    const body = `          <div class="hn-head">
            <p class="label rule-after"><a href="/harbor-now/">Harbor Now</a> · ${esc(prettyDate(ed.date))}</p>
            ${freshness(latest.date, resume)}
          </div>
          ${notice()}
          ${renderEditionBody(ed, 'h1')}${extrasFor(ed.date, midByDate, wrapByDate, briefByDate)}${renderInHarborPanel(ed.date, inHarborByDate)}
          ${renderKey(glossary)}
          ${foldPanel({
            className: 'hn-canon',
            summary: 'Keelwise Trading server Canon Rules',
            teaser: 'Reference rules, unchanged day to day.',
            body: `<div class="hn-canon__inner">${renderCanon()}</div>`,
          })}
          <p class="anchor-row hn-pager">
            ${pager}
          </p>`;
    await mkdir(path.join(out, ed.date), { recursive: true });
    await writeFile(
      path.join(out, ed.date, 'index.html'),
      page({
        title: `Harbor Now — ${prettyDate(ed.date)} | LIME Signalworks`,
        description: `Harbor Now for the close of ${longDate(ed.date)}: ${ed.title}`,
        canonicalPath: `/harbor-now/${ed.date}/`,
        body,
        canonical,
        pages,
      }),
      'utf8',
    );
  }
  for (const date of middayOnly) {
    const md = midByDate[date];
    const body = `          <div class="hn-head">
            <p class="label rule-after"><a href="/harbor-now/">Harbor Now</a> · ${esc(prettyDate(date))}</p>
            ${freshness(latest.date, resume)}
          </div>
          ${notice()}
          ${renderBrief(briefByDate[date])}
          ${renderMidday(md)}${renderInHarborPanel(date, inHarborByDate)}
          ${renderKey(glossary)}
          <p class="anchor-row hn-pager">
            <a class="anchor-link" href="/harbor-now/#archive">All editions</a>
          </p>`;
    await mkdir(path.join(out, date), { recursive: true });
    await writeFile(
      path.join(out, date, 'index.html'),
      page({
        title: `Harbor Now — ${prettyDate(date)} | LIME Signalworks`,
        description: `Harbor Now midday update for ${longDate(date)}.`,
        canonicalPath: `/harbor-now/${date}/`,
        body,
        canonical,
        pages,
      }),
      'utf8',
    );
  }
  for (const date of briefOnly) {
    const body = `          <div class="hn-head">
            <p class="label rule-after"><a href="/harbor-now/">Harbor Now</a> · ${esc(prettyDate(date))}</p>
            ${freshness(latest.date, resume)}
          </div>
          ${notice()}
          ${renderBrief(briefByDate[date])}${renderInHarborPanel(date, inHarborByDate)}
          ${renderKey(glossary)}
          <p class="anchor-row hn-pager">
            <a class="anchor-link" href="/harbor-now/#archive">All editions</a>
          </p>`;
    await mkdir(path.join(out, date), { recursive: true });
    await writeFile(
      path.join(out, date, 'index.html'),
      page({
        title: `Harbor Now — ${prettyDate(date)} | LIME Signalworks`,
        description: `News to Sectors brief for ${longDate(date)}.`,
        canonicalPath: `/harbor-now/${date}/`,
        body,
        canonical,
        pages,
      }),
      'utf8',
    );
  }
  const inHarborOnly = inHarborDates(inHarborByDate).filter(
    (d) => !editions.some((e) => e.date === d) && !midByDate[d] && !briefByDate[d],
  );
  for (const date of inHarborOnly) {
    const body = `          <div class="hn-head">
            <p class="label rule-after"><a href="/harbor-now/">Harbor Now</a> · ${esc(prettyDate(date))}</p>
            ${freshness(latest.date, resume)}
          </div>
          ${notice()}
          ${renderInHarborPanel(date, inHarborByDate)}
          ${renderKey(glossary)}
          <p class="anchor-row hn-pager">
            <a class="anchor-link" href="/harbor-now/#archive">All editions</a>
          </p>`;
    await mkdir(path.join(out, date), { recursive: true });
    await writeFile(
      path.join(out, date, 'index.html'),
      page({
        title: `Harbor Now — ${prettyDate(date)} | LIME Signalworks`,
        description: `Today in the harbor for ${longDate(date)}.`,
        canonicalPath: `/harbor-now/${date}/`,
        body,
        canonical,
        pages,
      }),
      'utf8',
    );
  }

  const now = harborCalendar.nyClock(new Date());
  const late = harborCalendar.tradingDaysLate(
    latest.date,
    harborCalendar.expectedEditionDate(todayIso(), process.env.HARBOR_NOW_TODAY ? 24 * 60 : now.minutes, cal),
    cal,
  );
  return { count: editions.length, latest: latest.date, resume, tradingDaysLate: late, stale: late >= FRESH_CLEAR_AFTER };
}

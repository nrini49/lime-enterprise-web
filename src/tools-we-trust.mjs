/**
 * "Tools We Trust" referral page at /tools-we-trust/ plus the neutral forwarding pages
 * /go/<program>/ (DRAFT, 2026-12-17). Words: Dan's /workspace/marketing/referral-page/page-words-2026-12-17.md,
 * with the two approved fixes (closing line uses harbor@keelwisetrading.com; subhead already reads
 * "Here are the tools we sail with"). tastytrade stays off the page.
 * The /go/ pages are placeholders: no partner links exist yet, so each points at the program's
 * plain public homepage. Swap the targets once the real partner links exist.
 */
import { NEW_WINDOW } from './site.mjs';

export const PAGE_FILE = 'tools-we-trust/index.html';
export const PAGE_PATH = '/tools-we-trust/';
export const PAGE_TITLE = 'Tools We Trust — LIME Signalworks';
export const PAGE_DESCRIPTION =
  'The tools our crew trusts. Now with rewards. TradingView, OANDA, Grok Bot and Charles Schwab, through our own links.';

export const HEADLINE = 'The tools our crew trusts. Now with rewards.';
export const SUBHEAD =
  'Here are the tools we sail with. Sign up through our links and you get the same setup we use, plus any welcome offer the company gives.';
export const CLOSING_BEFORE = 'Questions? Write to ';
export const SUPPORT_EMAIL = 'sales@keelwisetrading.com';
export const CLOSING_AFTER = ', and see today\'s market in plain words at ';
export const DISCLOSURE =
  'LIME Signalworks may earn a reward when you sign up through some of these links. It costs you nothing extra, and every offer follows each company\'s own terms.';

export const PANELS = [
  {
    id: 'tradingview',
    title: 'TradingView: the charts behind every signal',
    text: 'Our weather, exhaustion and stretch indicators all live on TradingView. Start with a free account, and upgrade when you\'re ready to see more.',
    button: 'Open TradingView',
    href: '/go/tradingview/',
  },
  {
    id: 'oanda',
    title: 'OANDA: forex with a free practice account',
    text: 'Practice forex with no money at risk, then step up when you choose.',
    small: 'Forex trading carries risk and isn\'t right for everyone. See OANDA\'s own terms.',
    button: 'Visit OANDA',
    href: '/go/oanda/',
  },
  {
    id: 'grokbot',
    title: 'Grok Bot: the assistant crew that helps run LIME',
    text: 'Our whole team works with Grok Bot. Try it, and new users may get a welcome bonus under Grok Bot\'s own terms.',
    button: 'Try Grok Bot',
    href: '/go/grokbot/',
  },
  {
    id: 'schwab',
    title: 'Charles Schwab: where the server trades stocks',
    text: 'The Keelwise Trading server connects to Schwab. Schwab sometimes offers new clients a bonus. See Schwab\'s current offer and terms on their site.',
    button: 'Visit Schwab',
    href: '/go/schwab/',
  },
];

// Placeholder targets (plain public homepages) until real partner links exist.
export const GO_TARGETS = [
  { id: 'tradingview', name: 'TradingView', url: 'https://www.tradingview.com/' },
  { id: 'oanda', name: 'OANDA', url: 'https://www.oanda.com/' },
  { id: 'grokbot', name: 'Grok Bot', url: 'https://grok.com/' },
  { id: 'schwab', name: 'Schwab', url: 'https://www.schwab.com/' },
];

const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export const TOOLS_CSS = `
      /* Tools We Trust referral page (draft 2026-12-17). */
      .twt-hero { text-align: center; padding-block: var(--space-12) var(--space-8);
        background: radial-gradient(60rem 26rem at 50% 0%, color-mix(in oklab, var(--color-accent) 22%, transparent), transparent 70%); }
      .twt-hero h1 { font-family: var(--font-display); font-weight: 800; letter-spacing: -0.02em; line-height: 1.1;
        font-size: clamp(2.1rem, 1.3rem + 3.6vw, 3.6rem); margin: var(--space-3) auto; max-width: 18em; color: var(--color-text); }
      .twt-hero .twt-sub { font-size: var(--text-lg); color: var(--color-text-muted); max-width: 40em; margin: 0 auto; }
      .twt-grid { display: grid; gap: var(--space-5); grid-template-columns: repeat(2, minmax(0, 1fr)); margin-block: var(--space-6); }
      .twt-card { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-6);
        background: var(--color-surface, #101c1f); border: 1px solid color-mix(in oklab, var(--color-accent) 45%, var(--color-border));
        border-radius: 16px; box-shadow: 0 0 0 1px color-mix(in oklab, var(--color-accent) 12%, transparent), var(--shadow-md); }
      .twt-card h2 { font: 800 var(--text-xl)/1.2 var(--font-display); margin: 0; color: var(--color-text); }
      .twt-card p { margin: 0; color: var(--color-text-muted); font-size: var(--text-lg); }
      .twt-card .twt-small { font-size: var(--text-sm); }
      .twt-card .btn-row { margin-top: auto; padding-top: var(--space-3); }
      .twt-card .btn { min-height: 3.25rem; font-size: var(--text-lg); }
      .twt-disclosure { margin: var(--space-6) auto 0; max-width: 46em; text-align: center; padding: var(--space-4) var(--space-5);
        border: 1px dashed color-mix(in oklab, var(--color-accent) 50%, var(--color-border)); border-radius: 12px; color: var(--color-text); }
      .twt-closing { text-align: center; margin: var(--space-6) auto var(--space-10); color: var(--color-text-muted); }
      @media (max-width: 44rem) { .twt-grid { grid-template-columns: 1fr; } .twt-card .btn { width: 100%; } }
`;

export function renderToolsWeTrust() {
  const cards = PANELS.map(
    (p) => `
          <article class="twt-card" data-referral-panel="${p.id}">
            <h2>${esc(p.title)}</h2>
            <p>${esc(p.text)}</p>${p.small ? `\n            <p class="twt-small">${esc(p.small)}</p>` : ''}
            <p class="btn-row"><a class="btn btn--primary" href="${esc(p.href)}"${NEW_WINDOW} data-referral-link="${p.id}">${esc(p.button)}</a></p>
          </article>`,
  ).join('');
  return `
      <style>${TOOLS_CSS}      </style>
      <section class="twt-hero" aria-labelledby="page-title" data-tools-we-trust>
        <div class="shell">
          <p class="label rule-after">Tools We Trust</p>
          <h1 id="page-title">${esc(HEADLINE)}</h1>
          <p class="twt-sub">${esc(SUBHEAD)}</p>
        </div>
      </section>
      <section class="section" aria-label="Referral links">
        <div class="shell">
          <div class="twt-grid">${cards}
          </div>
          <p class="twt-disclosure" data-referral-disclosure>${esc(DISCLOSURE)}</p>
          <p class="twt-closing" data-referral-closing>${esc(CLOSING_BEFORE)}<a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>${esc(CLOSING_AFTER)}<a href="/harbor-now/">Harbor Now</a>.</p>
        </div>
      </section>
`;
}

export function renderGoPage({ name, url }) {
  return `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <meta name="color-scheme" content="dark" />
    <meta http-equiv="refresh" content="0; url=${esc(url)}" />
    <link rel="canonical" href="${esc(url)}" />
    <title>Opening ${esc(name)}</title>
    <style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#0b1416;color:#e8eeea;font:1.1rem/1.5 system-ui,sans-serif;text-align:center}a{color:#7fd1a6}</style>
  </head>
  <body>
    <main>
      <p>Opening ${esc(name)}&hellip;</p>
      <p><a href="${esc(url)}" target="_blank" rel="nofollow noopener noreferrer">Continue to ${esc(name)}</a></p>
    </main>
  </body>
</html>
`;
}

/**
 * The limesignalworks.com landing page (2026-12-04, owner decision): Keelwise Trading is the
 * main site, and limesignalworks.com is ONE page that sends visitors there.
 *
 * This module only builds strings. scripts/export-landing.mjs writes them into the LIME
 * package (index.html, 404.html, robots.txt, sitemap.xml). Nothing here touches the site
 * source pages or the normal export, so the Keelwise brand build (which shares this source)
 * is unaffected.
 *
 * Look: the same self-hosted fonts and dark palette as the rest of the site (fonts.css,
 * base.css, site.css), the lighthouse badge, one big button.
 */
import { organizationJsonLd, absoluteUrl, SITE_ORIGIN } from './seo.mjs';

export const KEELWISE_ORIGIN = 'https://www.keelwisetrading.com';
export const CONTACT_EMAIL = 'contact@limesignalworks.com';
export const SUBSIDIARY_LINE = 'Keelwise Trading is a subsidiary of LIME Signalworks LLC.';

/** Exact words on the page, kept in one place so tests can pin them. */
export const LANDING_COPY = {
  title: 'LIME Signalworks: trade the markets all day, without watching the screen',
  description: 'Rosie follows your plan in your own account, with your safety nets and daily loss limit on guard all day. Visit Keelwise Trading to meet her.',
  welcome: 'Welcome',
  headline: 'Trade the markets all day, without watching the screen.',
  line: "Rosie follows your plan in your own account, with your safety nets and daily loss limit on guard all day. You're always at the helm.",
  bottomLine: 'A computer, an account, and a simple step-by-step setup. Then turn Rosie on and get on with your day.',
  button: 'Visit Keelwise Trading',
  buttonUrl: `${KEELWISE_ORIGIN}/`,
  risk: 'Trading carries risk, including the loss of money.',
  legal: [
    { label: 'Help', url: `${KEELWISE_ORIGIN}/help/` },
    { label: 'Privacy', url: `${KEELWISE_ORIGIN}/privacy/` },
    { label: 'Terms', url: `${KEELWISE_ORIGIN}/terms/` },
  ],
  notFound: {
    title: 'Page not found | LIME Signalworks',
    description: 'Everything LIME Signalworks makes now lives at Keelwise Trading.',
    headline: "Let's get you to the right place.",
    line: 'Everything we make now lives at Keelwise Trading.',
    homeLabel: 'LIME Signalworks home',
  },
};


/** The nine panels, in Dan's order. Words are Dan's (landing-copy-v1.md), used as written. */
const IMG = '/assets/img/landing/';
export const LANDING_PANELS = [
  {
    title: 'Your money stays yours',
    text: "Rosie trades for you. She can't move your money.",
    items: [
      'Your money stays in your own Schwab, tastytrade or OANDA account, in your name.',
      'Rosie can only buy and sell. She has no capability to withdraw, transfer or send your money anywhere.',
      "We never hold your money or see your password. You sign in on your broker's own page.",
      'Every stock Rosie buys gets a safety net, kept by your own broker, that sells if the price drops too far.',
      'If your daily loss limit is reached, Rosie takes a break from buying until tomorrow.',
      'One click on STOP ALL, and she stops. You\'re always in charge.',
      "We'll never ask for your password, or ask you to send money from your account. Anyone who does isn't us.",
    ],
    img: 'rosie-harbor',
    alt: 'A smiling woman with strawberry-blonde hair, hazel-green eyes and red lips stands in front of a harbor at sunrise.',
    url: `${KEELWISE_ORIGIN}/how-rosie-works/`,
    cta: 'See how Rosie works',
  },
  { title: 'How Rosie Works', text: 'She trades your plan, in your own account, while you live your life.', img: 'team-at-workstation', alt: 'A team gathers around a glowing desk, with a lime-green hammer in the night sky.', url: `${KEELWISE_ORIGIN}/how-rosie-works/`, cta: 'See how she works' },
  { title: 'The Rosie dashboard', text: "Everything in one calm view: one-touch power, a safety net on every stock she buys, and one button to sell the stocks on Rosie's list, whenever you like.", img: 'trading-desk-spotlight', alt: 'A person sits at a trading desk under the glow of a lime-green hammer.', url: `${KEELWISE_ORIGIN}/rosie-demo-schwab/`, cta: 'Meet the dashboard' },
  { title: 'Risk modes', text: 'Conservative, Normal or Aggressive. You pick the pace.', img: 'night-drive', alt: 'A night drive along a city road, with a lime-green guide on the windshield.', url: `${KEELWISE_ORIGIN}/how-rosie-works/#limits`, cta: 'See the three modes' },
  { title: 'Try the demo', text: 'Click around Rosie with sample data. No sign-up needed.', items: ['Keep your Schwab account just as it is. Try Rosie in practice mode first, risk-free.', 'Curious about world currencies (forex)? Try it on a free OANDA practice account. You approve each practice trade, and every one carries a safety net kept at OANDA.'], img: 'couple-with-tablet', alt: 'A smiling couple looks at a tablet together.', url: `${KEELWISE_ORIGIN}/rosie-demo/`, cta: 'Open the demo' },
  {
    title: 'Indicators',
    text: "KW Color Weather\u2122 shows the market\u2019s mood at a glance, and KW Sniper\u2122 points out the moment it's time to act.",
    img: 'crystal-lime-hammer',
    alt: 'A crystal lime-green hammer floats in the night sky.',
    figures: [
      { img: 'rosie-flowers', alt: 'A woman with a long braid, in a teal dress, sits calmly in a sunlit flower garden, seen from behind.', caption: 'Rosie stays calm and reads the market\u2019s weather.' },
      { img: 'crystal-lime-hammer', alt: 'A crystal lime-green hammer floats in the night sky.' },
    ],
    url: `${KEELWISE_ORIGIN}/indicators/`,
    cta: 'See the indicators',
  },
  { title: 'Meet the KW Alerts', text: 'KW Exhaustion\u2122 and KW Rubber Band\u2122 give a heads-up when a move runs out of steam or stretches too far.', img: 'lighthouse-green-beam', alt: 'A lighthouse on the rocks sends out a green beam.', url: `${KEELWISE_ORIGIN}/meet-the-kw-alerts/`, cta: 'Meet the alerts' },
  { title: 'Harbor Now', text: 'A daily market note after every close, included with every Harbor pack.', img: 'harbor-fair-and-storm', alt: 'Boats in a harbor, with fair weather on one side and a storm on the other.', url: `${KEELWISE_ORIGIN}/harbor-now/`, cta: 'Read Harbor Now' },
  { title: 'The Harbor Crew', text: 'Real people, ready to help.', img: 'crew-at-screens', alt: 'A crew works together at green-lit desks under a LIME hammer sign.', url: `${KEELWISE_ORIGIN}/harbor-crew/`, cta: 'Meet the crew' },
  { title: 'Blog and guides', text: 'Plain-word reading for every step, from opening your account to setting your safety nets.', img: 'breakfast-table', alt: 'Two people share coffee and breakfast at a small table.', url: `${KEELWISE_ORIGIN}/blog/`, cta: 'Start reading' },
  {
    title: 'Your support crew',
    text: "You're never on your own, any day of the week.",
    items: [
      'Reach our crew any day of the week, right from Grok Bot, or email harborcrew@limesignalworks.com.',
      'Our watch desk keeps an eye on every Rosie, every trading day.',
      'Tailscale, a private and secure line, keeps your Rosie safe.',
      "Fresh improvements every month, perfected and installed for you.",
    ],
    img: 'family-around-laptop',
    alt: 'A family gathers around a laptop at an outdoor table.',
    url: `${KEELWISE_ORIGIN}/harbor-crew/`,
    cta: 'See your crew',
  },
];
export const BOTTOM_ART = { img: 'lime-hammer-space', alt: 'A glowing lime hammer streaks through the stars.' };
export const HERO_VIDEO = { src: '/assets/video/meet-harbor-now.mp4', poster: '/assets/img/video/meet-harbor-now-poster.png' };

const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const STYLE = `
      /* Landing only. Colors, fonts and the button come from the shared site CSS. */
      .landing { min-height: 100dvh; display: flex; flex-direction: column; background: var(--color-bg); }
      .landing main {
        flex: 1;
        display: grid;
        place-items: center;
        padding: var(--space-12) var(--space-5) var(--space-16);
        text-align: center;
        background:
          radial-gradient(60rem 28rem at 50% 0%, color-mix(in oklab, var(--color-accent) 16%, transparent), transparent 70%),
          var(--color-bg);
      }
      .landing__card { width: 100%; max-width: 40rem; display: grid; justify-items: center; gap: var(--space-5); }
      .landing__badge {
        width: 148px; height: 148px; aspect-ratio: 1 / 1; object-fit: cover;
        border-radius: 22px; border: 1px solid var(--color-border);
        box-shadow: 0 0 0 6px color-mix(in oklab, var(--color-accent) 14%, transparent), var(--shadow-md);
      }
      .landing__name {
        font: 700 var(--text-sm)/1.2 var(--font-mono);
        letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-text-muted); margin: 0;
      }
      .landing__welcome { font: 600 var(--text-xl)/1.2 var(--font-display); color: var(--color-accent); margin: 0; }
      .landing h1 {
        font-family: var(--font-display); font-weight: 800; color: var(--color-text);
        font-size: clamp(2.25rem, 1.4rem + 4.6vw, 3.75rem); line-height: 1.1; letter-spacing: -0.02em;
        max-width: 14em; margin: 0;
      }
      .landing__line { font-size: var(--text-lg); color: var(--color-text-muted); margin: 0; max-width: 24em; }
      .landing .btn--big {
        min-height: 4rem; padding: 1rem 2.2rem; font-size: var(--text-lg); margin-top: var(--space-3);
        max-width: 100%;
      }
      .landing__more { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2) var(--space-6); margin: var(--space-2) 0 0; padding: 0; list-style: none; }
      .landing__more a {
        display: inline-flex; align-items: center; min-height: 2.75rem;
        font-size: var(--text-sm); font-weight: 600; color: var(--color-primary);
        text-decoration: none; border-bottom: 1px solid currentColor;
      }
      .landing__more a:hover { color: var(--color-primary-hover); }
      .landing .foot { padding-block: var(--space-8); text-align: center; }
      .landing .foot p { margin-inline: auto; }
      .landing .foot__legal { justify-content: center; }
      @media (max-width: 30rem) {
        .landing main { padding-block: var(--space-8) var(--space-12); }
        .landing__badge { width: 120px; height: 120px; }
        .landing .btn--big { width: 100%; padding-inline: 1.25rem; }
      }
`;


const HOME_STYLE = `
      /* Home page only. Dark palette from the shared site CSS; never a light background. */
      .landing--home main { display: block; place-items: initial; padding: 0; text-align: left; background: var(--color-bg); }
      .lp-hero {
        padding: var(--space-12) var(--space-5) var(--space-8); text-align: center;
        background: radial-gradient(60rem 28rem at 50% 0%, color-mix(in oklab, var(--color-accent) 16%, transparent), transparent 70%), var(--color-bg);
      }
      .lp-hero__inner { max-width: 52rem; margin-inline: auto; display: grid; justify-items: center; gap: var(--space-5); }
      .lp-hero .landing__badge { width: 96px; height: 96px; border-radius: 18px; }
      .lp-hero h1 { max-width: 16em; }
      .lp-hero .landing__line { max-width: 34em; }
      .lp-video { width: 100%; max-width: 46rem; margin: var(--space-3) 0 0; border: 1px solid var(--color-border); border-radius: 14px; overflow: hidden; background: #000; box-shadow: var(--shadow-md); }
      .lp-video video { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; background: #000; }
      .lp-panels { padding: var(--space-8) var(--space-5); }
      .lp-grid { max-width: 72rem; margin-inline: auto; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-5); align-items: start; }
      .lpanel { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 14px; overflow: hidden; transition: border-color .2s ease, background-color .2s ease; }
      .lpanel:hover, .lpanel:focus-within, .lpanel.is-open { border-color: var(--color-primary); background: var(--color-surface-2); }
      .lpanel .hover-panel__heading { padding: var(--space-5); display: grid; gap: var(--space-2); }
      .lpanel h2 { font: 700 var(--text-lg)/1.25 var(--font-display); color: var(--color-text); margin: 0; }
      .lpanel__text { margin: 0; color: var(--color-text-muted); font-size: var(--text-base); line-height: 1.5; }
      .lpanel__hint { font: 700 var(--text-xs)/1.2 var(--font-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--color-primary); margin-top: var(--space-1); }
      .lpanel__hint--tap { display: none; }
      @media (hover: none) { .lpanel__hint--hover { display: none; } .lpanel__hint--tap { display: inline; } }
      .lpanel:hover .lpanel__hint, .lpanel:focus-within .lpanel__hint, .lpanel.is-open .lpanel__hint { visibility: hidden; }
      .lpanel__content { padding: 0 var(--space-5) var(--space-5); display: grid; gap: var(--space-4); }
      .lpanel__pics { display: grid; gap: var(--space-3); }
      .lpanel figure { margin: 0; border: 1px solid var(--color-border); border-radius: 10px; overflow: hidden; background: var(--color-bg); }
      .lpanel figcaption { padding: var(--space-3) var(--space-4); font-size: var(--text-sm); font-weight: 600; color: var(--color-text-muted); background: var(--color-bg); border-top: 1px solid var(--color-border); }
      .lpanel img { display: block; width: 100%; height: 13rem; object-fit: cover; object-position: center; }
      .lpanel--wide img { object-fit: contain; background: #0b1020; height: auto; aspect-ratio: 8 / 1; }
      .lpanel__link { display: inline-flex; align-items: center; min-height: 2.75rem; font-weight: 700; color: var(--color-primary); text-decoration: none; border-bottom: 1px solid currentColor; justify-self: start; }
      .lpanel__link:hover { color: var(--color-primary-hover); }
      .lp-bottom { position: relative; isolation: isolate; overflow: hidden; padding: var(--space-16) var(--space-5); background: #0b1416; }
      .lp-bottom__art { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
      .lp-bottom__art picture, .lp-bottom__art source { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
      .lp-bottom__art img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: cover; object-position: 78% 50%; }
      .lp-bottom__shade { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: linear-gradient(90deg, color-mix(in oklab, var(--color-bg) 82%, transparent) 0%, color-mix(in oklab, var(--color-bg) 68%, transparent) 38%, color-mix(in oklab, var(--color-bg) 42%, transparent) 68%, color-mix(in oklab, var(--color-bg) 28%, transparent) 100%); }
      .lp-bottom__inner { position: relative; z-index: 2; max-width: 62rem; margin-inline: auto; }
      .lp-bottom__copy { max-width: 28rem; }
      .lp-bottom__line { font: 700 clamp(1.5rem, 1.1rem + 1.6vw, 2.25rem)/1.25 var(--font-display); color: var(--color-text); margin: 0 0 var(--space-6); text-shadow: 0 2px 16px color-mix(in oklab, var(--color-bg) 70%, transparent); }
      .lp-bottom .btn--big { margin-top: 0; }
      .landing--home .btn::after { content: none; }
      .lpanel__list { margin: 0; padding: 0 0 0 1.15em; color: var(--color-text-muted); display: grid; gap: 0.65em; font-size: var(--text-base); line-height: 1.5; }
      .lpanel__list a { color: var(--color-primary); font-weight: 700; text-decoration: none; border-bottom: 1px solid currentColor; }
      .lpanel__list a:hover { color: var(--color-primary-hover); }
      .lpanel__mail { display: inline-block; font-size: 0.9375em; white-space: nowrap; }
      .lpanel__list a[href^="mailto:"] { font-size: inherit; }
      .lpanel__list--groups li:nth-child(3n) { margin-bottom: 0.95em; }
      @media (min-width: 62.01rem) {
        .lp-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); }
        .lp-grid .lpanel { grid-column: span 2; }
        .lp-grid .lpanel:nth-child(10):nth-last-child(2) { grid-column: 2 / span 2; }
        .lp-grid .lpanel:nth-child(11):last-child { grid-column: 4 / span 2; }
      }
      @media (max-width: 62rem) {
        .lp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .lp-grid .lpanel { grid-column: auto; }
        .lp-grid .lpanel:nth-child(11):last-child {
          grid-column: 1 / -1;
          width: calc((100% - var(--space-5)) / 2);
          justify-self: center;
        }
      }
      @media (max-width: 40rem) {
        .lp-grid { grid-template-columns: minmax(0, 1fr); gap: var(--space-4); }
        .lp-grid .lpanel:nth-child(11):last-child { grid-column: auto; width: auto; }
        .lp-hero { padding-top: var(--space-8); }
        .lp-bottom { padding: var(--space-12) var(--space-5); }
        .lp-bottom__copy { max-width: 24rem; }
        .lp-bottom__shade { background: linear-gradient(180deg, color-mix(in oklab, var(--color-bg) 72%, transparent) 0%, color-mix(in oklab, var(--color-bg) 58%, transparent) 45%, color-mix(in oklab, var(--color-bg) 70%, transparent) 100%); }
        .lp-bottom__art img { object-position: 70% 50%; }
      }
`;

function pic(img, alt, extra = '') {
  return `<picture><source type="image/webp" srcset="${IMG}${img}.webp" /><img src="${IMG}${img}.jpg" alt="${esc(alt)}" loading="lazy"${extra} /></picture>`;
}

function withMailto(text) {
  const mail = 'harborcrew@limesignalworks.com';
  const link = `<a href="mailto:${mail}">${mail}</a>`;
  // Keep a trailing period with the address so it cannot wrap onto its own line.
  return esc(text).replace(
    /harborcrew@limesignalworks\.com(\.?)/g,
    (_m, dot) => `<span class="lpanel__mail">${link}${dot}</span>`,
  );
}

function panelItems(items) {
  if (!items || !items.length) return '';
  const grouped = items.length !== 4 ? ' lpanel__list--groups' : '';
  return `<ul class="lpanel__list${grouped}">${items.map((t) => `<li>${withMailto(t)}</li>`).join('')}</ul>`;
}


function panelFigures(p) {
  const figs = p.figures && p.figures.length ? p.figures : [{ img: p.img, alt: p.alt, caption: p.caption }];
  return `<div class="lpanel__pics">${figs.map((f) => {
    const cap = f.caption ? `<figcaption>${esc(f.caption)}</figcaption>` : '';
    return `<figure>${pic(f.img, f.alt)}${cap}</figure>`;
  }).join('')}</div>`;
}

function panelHtml(p) {
  const list = panelItems(p.items);
  return `        <article class="hover-panel lpanel${p.wide ? ' lpanel--wide' : ''}">
          <div class="hover-panel__heading">
            <h2>${esc(p.title)}</h2>
            <p class="lpanel__text">${esc(p.text)}</p>
            <span class="lpanel__hint lpanel__hint--hover">Hover to see it</span>
            <span class="lpanel__hint lpanel__hint--tap">Tap to see it</span>
          </div>
          <div class="hover-panel__body">
            <div class="lpanel__content">
              ${list}
              ${panelFigures(p)}
              <a class="lpanel__link" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.cta)}</a>
            </div>
          </div>
        </article>`;
}

const HEAD_COMMON = `    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="dark" />
    <meta name="theme-color" content="#0b1416" />
    <link
      rel="icon"
      href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%231f6b45'/%3E%3Cg stroke='%23f4f6f4' stroke-width='2.5' fill='none' stroke-linecap='square'%3E%3Cpath d='M6 21l7-7 5 5 8-8'/%3E%3Cpath d='M6 26h20'/%3E%3C/g%3E%3C/svg%3E"
    />
    <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/inter-latin.woff2" crossorigin />
    <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/archivo-latin.woff2" crossorigin />
    <link rel="stylesheet" href="/assets/css/fonts.css" />
    <link rel="stylesheet" href="/assets/css/base.css" />
    <link rel="stylesheet" href="/assets/css/site.css" />
    <style>${STYLE}    </style>`;

function footer() {
  const legal = LANDING_COPY.legal
    .map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`)
    .join('\n            ');
  return `    <footer class="foot">
      <div class="shell">
        <p class="foot__twin" data-subsidiary>${esc(SUBSIDIARY_LINE)}</p>
        <p class="foot__note"><a href="mailto:${CONTACT_EMAIL}" data-contact>${CONTACT_EMAIL}</a></p>
        <nav class="foot__legal" aria-label="Legal">
            ${legal}
        </nav>
        <p class="foot__disclaimer">${esc(LANDING_COPY.risk)}</p>
        <p class="foot__copyright">© 2026 LIME Signalworks LLC.</p>
      </div>
    </footer>`;
}

const badge = `<video
          class="landing__badge"
          src="/assets/img/lighthouse-loop.mp4"
          poster="/assets/img/lighthouse-poster.png"
          width="148"
          height="148"
          muted
          loop
          playsinline
          preload="metadata"
          role="img"
          aria-label="LIME Signalworks logo: a lighthouse shining over the sea"
          data-header-logo="lighthouse"
        ></video>`;

// Starts the quiet lighthouse loop only when the visitor has not asked for reduced motion.
// Without JavaScript the badge simply stays a still picture.
const badgeScript = `    <script>
      (function () {
        var v = document.querySelector('video[data-header-logo="lighthouse"]');
        if (!v || typeof v.play !== 'function') return;
        var r = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
        if (r && r.matches) return;
        v.muted = true;
        var p = v.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      })();
    </script>`;

export function landingHtml() {
  const c = LANDING_COPY;
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [organizationJsonLd({ email: CONTACT_EMAIL })],
  });
  const head = HEAD_COMMON.replace(
    '<link rel="stylesheet" href="/assets/css/site.css" />',
    '<link rel="stylesheet" href="/assets/css/site.css" />\n    <link rel="stylesheet" href="/assets/css/hover-panel.css" />',
  ).replace('    </style>', `${HOME_STYLE}    </style>`);
  const panels = LANDING_PANELS.map(panelHtml).join('\n');
  return `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
${head}
    <title>${esc(c.title)}</title>
    <meta name="description" content="${esc(c.description)}" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${SITE_ORIGIN}/" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="LIME Signalworks" />
    <meta property="og:title" content="${esc(c.title)}" />
    <meta property="og:description" content="${esc(c.description)}" />
    <meta property="og:url" content="${SITE_ORIGIN}/" />
    <meta property="og:image" content="${absoluteUrl('/assets/img/lighthouse-poster.png')}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${esc(c.title)}" />
    <meta name="twitter:description" content="${esc(c.description)}" />
    <script type="application/ld+json">${ld}</script>
  </head>
  <body class="landing landing--home">
    <a class="skip-link" href="#main">Skip to content</a>
    <main id="main">
      <section class="lp-hero" aria-labelledby="top-title">
        <div class="lp-hero__inner">
          ${badge}
          <p class="landing__name">LIME Signalworks</p>
          <h1 id="top-title">${esc(c.headline)}</h1>
          <p class="landing__line">${esc(c.line)}</p>
          <figure class="lp-video">
            <video src="${HERO_VIDEO.src}" poster="${HERO_VIDEO.poster}" controls playsinline preload="metadata" data-hero-video aria-label="Meet Harbor Now: a short video"></video>
          </figure>
        </div>
      </section>
      <section class="lp-panels" aria-label="What you will find at Keelwise Trading" data-hover-panel-single>
        <div class="lp-grid">
${panels}
        </div>
      </section>
      <section class="lp-bottom" aria-label="Get started">
        <div class="lp-bottom__art" aria-hidden="true">${pic(BOTTOM_ART.img, '')}</div>
        <div class="lp-bottom__shade" aria-hidden="true"></div>
        <div class="lp-bottom__inner">
          <div class="lp-bottom__copy">
            <p class="lp-bottom__line" data-bottom-line>${esc(c.bottomLine)}</p>
            <a class="btn btn--primary btn--big" href="${esc(c.buttonUrl)}" target="_blank" rel="noopener" data-landing-cta>${esc(c.button)}</a>
          </div>
        </div>
      </section>
    </main>
${footer()}
${badgeScript}
    <script src="/assets/js/hover-panel.js" defer></script>
  </body>
</html>
`;
}

export function landingNotFoundHtml() {
  const c = LANDING_COPY;
  const n = c.notFound;
  return `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
${HEAD_COMMON}
    <title>${esc(n.title)}</title>
    <meta name="description" content="${esc(n.description)}" />
    <meta name="robots" content="noindex" />
    <link rel="canonical" href="${SITE_ORIGIN}/404.html" />
  </head>
  <body class="landing">
    <a class="skip-link" href="#main">Skip to content</a>
    <main id="main">
      <div class="landing__card">
        ${badge}
        <p class="landing__name">LIME Signalworks</p>
        <h1>${esc(n.headline)}</h1>
        <p class="landing__line">${esc(n.line)}</p>
        <a class="btn btn--primary btn--big" href="${esc(c.buttonUrl)}" target="_blank" rel="noopener" data-landing-cta>${esc(c.button)}</a>
        <ul class="landing__more">
          <li><a href="/">${esc(n.homeLabel)}</a></li>
        </ul>
      </div>
    </main>
${footer()}
${badgeScript}
  </body>
</html>
`;
}

export const LANDING_ROBOTS = `User-agent: *
Allow: /
Disallow: /download/
Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;

export const LANDING_SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_ORIGIN}/</loc>
  </url>
</urlset>
`;

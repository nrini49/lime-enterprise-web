import { HEADLINE as TWT_HEADLINE, SUBHEAD as TWT_SUBHEAD, PANELS as TWT_PANELS, DISCLOSURE as TWT_DISCLOSURE,
  CLOSING_BEFORE as TWT_CLOSING_BEFORE, CLOSING_AFTER as TWT_CLOSING_AFTER, SUPPORT_EMAIL as TWT_EMAIL } from './tools-we-trust.mjs';
const TWT_CSS = `
      .landing main:has(> .twt) { padding-top: var(--space-6); }
      /* Referral panel (draft 2026-12-17), front and center. */
      .twt { width: 100%; max-width: 68rem; display: grid; gap: var(--space-5); justify-items: center; text-align: center;
        padding: var(--space-8) var(--space-6) var(--space-8); border-radius: 22px;
        border: 2px solid color-mix(in oklab, var(--color-accent) 70%, transparent);
        background: radial-gradient(40rem 18rem at 50% 0%, color-mix(in oklab, var(--color-accent) 26%, transparent), transparent 75%),
          color-mix(in oklab, var(--color-accent) 6%, var(--color-bg));
        box-shadow: 0 0 48px color-mix(in oklab, var(--color-accent) 28%, transparent), var(--shadow-md); }
      .twt__eyebrow { margin: 0; font: 700 var(--text-sm)/1.2 var(--font-mono); letter-spacing: 0.16em; text-transform: uppercase; color: var(--color-accent); }
      .twt h2 { margin: 0; font-family: var(--font-display); font-weight: 800; letter-spacing: -0.02em; line-height: 1.1;
        font-size: clamp(1.9rem, 1.2rem + 3vw, 3.1rem); color: var(--color-text); max-width: 18em; }
      .twt__sub { margin: 0; font-size: var(--text-lg); color: var(--color-text-muted); max-width: 40em; }
      .twt__grid { width: 100%; display: grid; gap: var(--space-4); grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .twt__card { display: flex; flex-direction: column; gap: var(--space-3); text-align: left; padding: var(--space-5);
        border-radius: 16px; background: var(--color-surface, #101c1f);
        border: 1px solid color-mix(in oklab, var(--color-accent) 45%, var(--color-border)); }
      .twt__card h3 { margin: 0; font: 800 var(--text-lg, 1.125rem)/1.25 var(--font-display); color: var(--color-text); }
      .twt__card p { margin: 0; color: var(--color-text-muted); }
      .twt__card .twt__small { font-size: var(--text-sm); }
      .twt__card .btn { margin-top: auto; width: 100%; min-height: 3.25rem; justify-content: center; }
      .twt__disclosure { margin: var(--space-2) auto 0; max-width: 46em; padding: var(--space-3) var(--space-5); border-radius: 12px;
        border: 1px dashed color-mix(in oklab, var(--color-accent) 55%, var(--color-border)); color: var(--color-text); }
      .twt__closing { margin: 0; color: var(--color-text-muted); }
      .twt__closing a { color: var(--color-primary); }
      @media (max-width: 64rem) { .twt__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (max-width: 36rem) { .twt__grid { grid-template-columns: 1fr; } .twt { padding: var(--space-6) var(--space-4); } }
`;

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
import { readFileSync } from 'node:fs';
import { normalizePageTitle, organizationJsonLd, absoluteUrl, SITE_ORIGIN } from './seo.mjs';

// The two videos come from the ONE place for video links (data/homepage.json, canonical.videos.library),
// so the landing page can never show a link the rest of the site does not know.
const VIDEO_LIBRARY = JSON.parse(readFileSync(new URL('../data/homepage.json', import.meta.url), 'utf8')).canonical.videos.library.filter((v) => v.pages.includes('home'))
  // This section only: Noal listed At the Helm first, then The Steady Hand (2026-12-11 2:53 AM). Other pages keep the library order.
  .sort((x, y) => ['pBUAwrPCVLQ', '_HA6R6b4I7w'].indexOf(x.youtubeId) - ['pBUAwrPCVLQ', '_HA6R6b4I7w'].indexOf(y.youtubeId));

// Landing section only (Gump review of PR #239): the shared At the Helm thumbnail shows the word "paper", so this page uses a clean crop.
const LANDING_THUMBS = { pBUAwrPCVLQ: '/assets/img/home/at-the-helm-thumb.jpg' };

export const KEELWISE_ORIGIN = 'https://www.keelwisetrading.com';
export const CONTACT_EMAIL = 'harbor@keelwisetrading.com';
export const SUBSIDIARY_LINE = 'Keelwise Trading is a subsidiary of LIME Signalworks LLC.';

/** Exact words on the page, kept in one place so tests can pin them. */
export const LANDING_COPY = {
  title: 'LIME Signalworks LLC | Institutional & Trading-Desk Systems',
  description: 'One unified, in-house operating workstation built for lean trading desks, family offices, boutique RIAs, and treasury teams. Indicators that double as instructors.',
  welcome: 'Institutional & Trading-Desk Systems',
  headline: 'Institutional-Grade Market Awareness Without Adding Headcount.',
  line: 'One unified, in-house operating workstation built by LIME Signalworks LLC for lean trading desks, family offices, boutique RIAs, and treasury teams — where indicators double as live instructors.',
  corporatePoints: [
    {
      title: 'Three Synced Intelligence Panels',
      text: 'U.S. Market Weather, Foreign Market Weather, and Behavioral Weather lock together with a single selection, giving every seat on the floor one shared, plain-English view of global handoffs, institutional flow, and crowd emotion.',
    },
    {
      title: 'Indicators That Double as Instructors',
      text: 'Every visual signal teaches disciplined execution as markets move — training operators to set written rules, keep their hands off the controls, and let the Keelwise Trading server execute calmly while the firm stays 100% in command.',
    },
    {
      title: 'Payroll & Capital Leverage',
      text: 'A lean 3- to 15-seat desk operates with the 23/5 awareness and risk discipline of a much larger floor — one flat, transparent annual license with $0 standard setup instead of months of custom IT integration and extra headcount.',
    },
    {
      title: '3-Day Drop-In Rollout, 100% In-House Privacy',
      text: 'Runs locally on your firm\u2019s own hardware with your own broker accounts (tastytrade, OANDA, or existing Schwab accounts), keeping positions, rules, and activity logs inside your walls with zero capability to withdraw, transfer, or move funds.',
    },
  ],
  corporateCta: {
    label: 'Inquire About Corporate Edition',
    url: `mailto:${CONTACT_EMAIL}?subject=Corporate%20Edition%20Inquiry`,
  },
  // Noal, 2026-12-12: LIME Signalworks reads clearly as an education service; the belief line is the team's agreed wording.
  education: 'LIME Signalworks is an education service. Everything we make is shared for learning and education.',
  belief: 'Our belief: people who study and apply these principles with care come to understand trading.',
  button: 'Visit Keelwise Trading',
  buttonUrl: `${KEELWISE_ORIGIN}/`,
  individualNote: 'Looking for an individual operator workstation? Everything for solo operators lives at Keelwise Trading.',
  // Noal, 2026-12-07 8:25 AM: in the header, right justified, a link to the KW site "Join Keelwise Trading Today!!". Same words, address and look as the header link on the other LIME pages.
  join: { label: 'Join Keelwise Trading Today!!', url: `${KEELWISE_ORIGIN}/` },
  links: [
    { label: 'Harbor Now', url: `${KEELWISE_ORIGIN}/harbor-now/` },
    { label: 'How Keelwise Trading Works', url: `${KEELWISE_ORIGIN}/how-keelwise-trading-works/` },
  ],
  // Noal, 2026-12-11 2:53 AM: "apply an image of our new TastyTrade server and place it on the homepage of the Lime site
  // along with the two links for the video, the at the helm, and the steady hand. Along with the altitude gauges.
  // So people have something tangible to relate to." (The gauges are the Market Attitude gauges.)
  show: {
    heading: 'See the Keelwise Trading server',
    intro: 'Something real to look at.',
    server: {
      src: '/assets/img/home/server-dashboard-sample.png',
      width: 1200,
      height: 750,
      alt: 'The Keelwise Trading server on a computer screen, shown with sample data: Operator Workstation with Account Overview, Positions, Stops, Trade Ticket and Watchlists.',
      caption: 'The Keelwise Trading server, shown with sample data.',
      list: [
        'Schwab, tastytrade and OANDA are built in.',
        'Your money stays at your own broker.',
        'It has no capability to withdraw, transfer or send your money anywhere.',
      ],
    },
    gauges: {
      src: '/assets/img/home/attitude-gauges.png',
      width: 1356,
      height: 358,
      heading: 'The attitude gauges',
      alt: 'The Market Attitude gauges: colored lights for Calls on the left and Puts on the right, with a dial in the middle.',
      line: 'Colored lights for Calls and for Puts, and a dial in the middle. The mood of the market at a glance.',
    },
    videosHeading: 'Watch two short videos',
  },
  risk: 'Trading carries risk, including the loss of money.',
  legal: [
    { label: 'Privacy Policy', url: '/privacy/' },
    { label: 'Terms of Use', url: '/terms/' },
  ],
  notFound: {
    title: 'Page not found | LIME Signalworks',
    description: 'Everything LIME Signalworks makes now lives at Keelwise Trading.',
    headline: "Let's get you to the right place.",
    line: 'Everything we make now lives at Keelwise Trading.',
    homeLabel: 'LIME Signalworks home',
  },
};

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
      .landing__header { display: flex; justify-content: flex-end; padding: var(--space-4) var(--space-5); }
      .landing__header .masthead__join { margin: 0; flex: 0 1 auto; width: auto; max-width: 12.5rem; text-align: right; }
      .landing__card { width: 100%; max-width: 60rem; display: grid; justify-items: center; gap: var(--space-5); }
      .landing__corp-grid { width: 100%; display: grid; gap: var(--space-4); grid-template-columns: repeat(2, minmax(0, 1fr)); text-align: left; margin-top: var(--space-2); }
      .landing__corp-item { padding: var(--space-5); border-radius: 16px; background: var(--color-surface, #101c1f); border: 1px solid color-mix(in oklab, var(--color-accent) 35%, var(--color-border)); display: grid; gap: var(--space-2); align-content: start; }
      .landing__corp-item h2 { margin: 0; font: 800 var(--text-lg, 1.125rem)/1.25 var(--font-display); color: var(--color-text); }
      .landing__corp-item p { margin: 0; font-size: var(--text-base, 1rem); line-height: 1.55; color: var(--color-text-muted); }
      .landing__cta-row { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-3); margin-top: var(--space-2); }
      .landing__cta-row .btn--big { margin-top: 0; }
      .landing__solo-note { font-size: var(--text-sm); color: var(--color-text-muted); margin: 0; max-width: 42em; }
      @media (max-width: 44rem) { .landing__corp-grid { grid-template-columns: 1fr; } }
      .landing main { align-content: center; gap: var(--space-12); }
      .landing__show { width: 100%; max-width: 56rem; display: grid; gap: var(--space-8); text-align: center; justify-items: center; }
      .landing__show h2 { font: 800 var(--text-2xl, 2rem)/1.15 var(--font-display); color: var(--color-text); margin: 0; }
      .landing__show h3 { font: 700 var(--text-xl)/1.2 var(--font-display); color: var(--color-text); margin: 0; }
      .landing__show-intro { font-size: var(--text-lg); color: var(--color-text-muted); margin: 0; }
      .landing__figure { margin: 0; width: 100%; display: grid; gap: var(--space-3); justify-items: center; }
      .landing__figure img { width: 100%; height: auto; border-radius: 12px; border: 1px solid var(--color-border); box-shadow: var(--shadow-md); }
      .landing__figure figcaption { font-size: var(--text-sm); color: var(--color-text-muted); }
      .landing__block { width: 100%; display: grid; gap: var(--space-4); justify-items: center; }
      .landing__facts { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-2); font-size: var(--text-lg); }
      .landing__block p { margin: 0; color: var(--color-text-muted); font-size: var(--text-lg); max-width: 36em; }
      .landing__show .video-cards { width: 100%; max-width: 40rem; text-align: left; }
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
    <style>${STYLE}${TWT_CSS}    </style>`;

const videoCards = () =>
  VIDEO_LIBRARY.map(
    (v) => `<li><a class="video-card" href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener noreferrer" data-video="${esc(v.youtubeId)}">
              <span class="video-card__thumb"><img src="${esc(LANDING_THUMBS[v.youtubeId] || '/assets/img/video/' + v.youtubeId + '.jpg')}" width="640" height="360" loading="lazy" decoding="async" alt="${esc(v.title)}: a LIME Signalworks video (opens on YouTube)" /><span class="video-card__play" aria-hidden="true"></span><span class="video-card__time">${esc(v.duration)}</span></span>
              <span class="video-card__title">${esc(v.title)}<span class="sr-only"> (video on YouTube, opens in a new tab)</span></span>
            </a></li>`,
  ).join('\n          ');


// DRAFT 2026-12-17: referral panel, front and center on the landing page (words by Dan, two approved fixes).


function referralSection() {
  const cards = TWT_PANELS.map((p) => `
          <article class="twt__card" data-referral-panel="${p.id}">
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.text)}</p>${p.small ? `\n            <p class="twt__small">${esc(p.small)}</p>` : ''}
            <a class="btn btn--primary" href="https://www.keelwisetrading.com${esc(p.href)}" target="_blank" rel="noopener noreferrer" data-referral-link="${p.id}">${esc(p.button)}</a>
          </article>`).join('');
  return `      <section class="twt" aria-labelledby="twt-heading" data-referral-panel-section>
        <p class="twt__eyebrow">Tools We Trust</p>
        <h2 id="twt-heading">${esc(TWT_HEADLINE)}</h2>
        <p class="twt__sub">${esc(TWT_SUBHEAD)}</p>
        <div class="twt__grid">${cards}
        </div>
        <p class="twt__disclosure" data-referral-disclosure>${esc(TWT_DISCLOSURE)}</p>
        <p class="twt__closing" data-referral-closing>${esc(TWT_CLOSING_BEFORE)}<a href="mailto:${TWT_EMAIL}">${TWT_EMAIL}</a>${esc(TWT_CLOSING_AFTER)}<a href="https://www.keelwisetrading.com/harbor-now/" target="_blank" rel="noopener noreferrer">Harbor Now</a>.</p>
      </section>
`;
}

function showSection() {
  const sh = LANDING_COPY.show;
  const facts = sh.server.list.map((t) => `<li>${esc(t)}</li>`).join('\n            ');
  return `      <section class="landing__show" aria-labelledby="show-heading" data-landing-show>
        <h2 id="show-heading">${esc(sh.heading)}</h2>
        <p class="landing__show-intro">${esc(sh.intro)}</p>
        <figure class="landing__figure" data-landing-server>
          <img src="${esc(sh.server.src)}" width="${sh.server.width}" height="${sh.server.height}" alt="${esc(sh.server.alt)}" decoding="async" />
          <figcaption>${esc(sh.server.caption)}</figcaption>
        </figure>
        <ul class="landing__facts" data-landing-facts>
            ${facts}
        </ul>
        <div class="landing__block" data-landing-gauges>
          <h3>${esc(sh.gauges.heading)}</h3>
          <figure class="landing__figure">
            <img src="${esc(sh.gauges.src)}" width="${sh.gauges.width}" height="${sh.gauges.height}" alt="${esc(sh.gauges.alt)}" loading="lazy" decoding="async" />
          </figure>
          <p>${esc(sh.gauges.line)}</p>
        </div>
        <div class="landing__block" data-landing-videos>
          <h3>${esc(sh.videosHeading)}</h3>
          <ul class="video-cards" data-video-cards>
          ${videoCards()}
          </ul>
        </div>
      </section>`;
}

function footer() {
  const legal = LANDING_COPY.legal
    .map((l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`)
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

// 2026-12-14 (Forrest, Search Console fixes): the LIME landing Organization also lists the
// Keelwise Trading site in sameAs, so Google ties the two brands together.
function landingOrganization() {
  const org = organizationJsonLd({ email: CONTACT_EMAIL });
  const kw = 'https://www.keelwisetrading.com/';
  const list = Array.isArray(org.sameAs) ? org.sameAs : [];
  if (!list.includes(kw)) org.sameAs = [...list, kw];
  return org;
}

export function landingHtml() {
  const c = LANDING_COPY;
  const more = c.links
    .map((l) => `<li><a href="${esc(l.url)}">${esc(l.label)}</a></li>`)
    .join('\n          ');
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [landingOrganization()],
  });
  return `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
${HEAD_COMMON}
    <title>${esc(normalizePageTitle(c.title))}</title>
    <meta name="description" content="${esc(c.description)}" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${SITE_ORIGIN}/" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="LIME Signalworks" />
    <meta property="og:title" content="${esc(normalizePageTitle(c.title))}" />
    <meta property="og:description" content="${esc(c.description)}" />
    <meta property="og:url" content="${SITE_ORIGIN}/" />
    <meta property="og:image" content="${absoluteUrl('/assets/img/lighthouse-poster.png')}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${esc(normalizePageTitle(c.title))}" />
    <meta name="twitter:description" content="${esc(c.description)}" />
    <script type="application/ld+json">${ld}</script>
  </head>
  <body class="landing">
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="landing__header" data-landing-header>
      <a class="masthead__join" href="${esc(c.join.url)}" target="_blank" rel="noopener noreferrer" data-landing-join>${esc(c.join.label)}</a>
    </header>
    <main id="main">
      <div class="landing__card" data-corporate-hero>
        ${badge}
        <p class="landing__name">LIME Signalworks LLC</p>
        <p class="landing__welcome" data-welcome>${esc(c.welcome)}</p>
        <h1>${esc(c.headline)}</h1>
        <p class="landing__line" style="max-width: 42em;">${esc(c.line)}</p>
        <div class="landing__corp-grid" data-corporate-points>
          ${c.corporatePoints.map((pt) => `<article class="landing__corp-item"><h2>${esc(pt.title)}</h2><p>${esc(pt.text)}</p></article>`).join('\n          ')}
        </div>
        <div class="landing__cta-row">
          <a class="btn btn--primary btn--big" href="${esc(c.corporateCta.url)}" data-corporate-cta>${esc(c.corporateCta.label)}</a>
          <a class="btn btn--ghost btn--big" href="${esc(c.buttonUrl)}" data-landing-cta>${esc(c.button)}</a>
        </div>
        <p class="landing__solo-note">${esc(c.individualNote)}</p>
        <p class="landing__line" style="max-width: 42em;" data-landing-education>${esc(c.education)}</p>
        <p class="landing__line" style="max-width: 42em;" data-landing-belief>${esc(c.belief)}</p>
        <ul class="landing__more" aria-label="More at Keelwise Trading">
          ${more}
        </ul>
      </div>
${referralSection()}
${showSection()}
    </main>
${footer()}
${badgeScript}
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
    <title>${esc(normalizePageTitle(n.title))}</title>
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
        <a class="btn btn--primary btn--big" href="${esc(c.buttonUrl)}" data-landing-cta>${esc(c.button)}</a>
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

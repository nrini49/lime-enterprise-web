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
  title: 'LIME Signalworks: everything we make is at Keelwise Trading',
  description: 'Everything LIME Signalworks makes now lives at Keelwise Trading. Visit Keelwise Trading to meet the Keelwise Trading server.',
  welcome: 'Welcome',
  headline: 'Everything we make now lives at Keelwise Trading.',
  line: 'The Keelwise Trading server, Harbor Now, and all our guides are there.',
  button: 'Visit Keelwise Trading',
  buttonUrl: `${KEELWISE_ORIGIN}/`,
  // Noal, 2026-12-07 8:25 AM: in the header, right justified, a link to the KW site "Join Keelwise Trading Today!!". Same words, address and look as the header link on the other LIME pages.
  join: { label: 'Join Keelwise Trading Today!!', url: `${KEELWISE_ORIGIN}/` },
  links: [
    { label: 'Harbor Now', url: `${KEELWISE_ORIGIN}/harbor-now/` },
    { label: 'How the Keelwise Trading server works', url: `${KEELWISE_ORIGIN}/how-keelwise-trading-works/` },
  ],
  risk: 'Trading carries risk, including the loss of money.',
  legal: [
    { label: 'Privacy Policy', url: `${KEELWISE_ORIGIN}/privacy/` },
    { label: 'Terms of Use', url: `${KEELWISE_ORIGIN}/terms/` },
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

export function landingHtml() {
  const c = LANDING_COPY;
  const more = c.links
    .map((l) => `<li><a href="${esc(l.url)}">${esc(l.label)}</a></li>`)
    .join('\n          ');
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [organizationJsonLd({ email: CONTACT_EMAIL })],
  });
  return `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
${HEAD_COMMON}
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
  <body class="landing">
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="landing__header" data-landing-header>
      <a class="masthead__join" href="${esc(c.join.url)}" target="_blank" rel="noopener noreferrer" data-landing-join>${esc(c.join.label)}</a>
    </header>
    <main id="main">
      <div class="landing__card">
        ${badge}
        <p class="landing__name">LIME Signalworks</p>
        <p class="landing__welcome" data-welcome>${esc(c.welcome)}</p>
        <h1>${esc(c.headline)}</h1>
        <p class="landing__line">${esc(c.line)}</p>
        <a class="btn btn--primary btn--big" href="${esc(c.buttonUrl)}" data-landing-cta>${esc(c.button)}</a>
        <ul class="landing__more" aria-label="More at Keelwise Trading">
          ${more}
        </ul>
      </div>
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

#!/usr/bin/env node
/**
 * Build step: render data/homepage.json into the static site.
 * data/homepage.json is the single source of truth for canonical strings, the pages, the
 * section order (and which page each section sits on), the market-report example,
 * pricing, the indicators, and the start cards. src/template.html holds every section's
 * markup once; this script places each section on its page:
 *   index.html                 Home
 *   how-rosie-works/index.html How Rosie Works
 *   indicators/index.html      LIME indicator sales page (data/indicators-offer.json)
 *   indicators/thanks/         Confirmation after a monthly or yearly purchase
 *   indicators/gift-thanks/    Confirmation after a gift purchase
 *   buy-rosie/thank-you/       Confirmation after a Rosie payment (installer download)
 *   try-rosie/index.html      Public Rosie download, practice mode
 *   help/index.html           Rosie help: install steps, practice mode, setup help
 *   crew/index.html           Meet the Crew (first names and public ranks only)
 *   what-youll-need/index.html What you'll need (setup video and the five items)
 *   harbor-crew/index.html    The Harbor Crew (patch story and shirts; linked from the footer)
 *   products/index.html        Products (Harbor Light/Heavy and Rosie, Stripe checkout buttons)
 *   meet-the-kw-alerts/index.html Meet the KW alerts (indicator video and the six scripts)
 *   harbor-now/                Harbor Now (via src/harbor.mjs, with the market-report section)
 *   blog/index.html            Blog (from data/blog.json)
 *   blog/<slug>/index.html     One page per daily post (data/blog.json posts with "page": true)
 *   privacy/index.html         Privacy Policy (from data/legal.json; not in the menu)
 *   guides/opening-your-account/ Opening a Schwab or tastytrade account
   guides/forex-and-your-money/ Forex and Your Money (plain forex guide)
   terms/index.html           Terms of Use (from data/legal.json; not in the menu)
 *   404.html                   Branded not-found page (same shell; not in the menu)
 * All of these are generated output, committed so the site works with no build step.
 */
import { renderBlocks } from './blocks.mjs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildHarbor } from './harbor.mjs';
import { siteNav, brandLink, legalNav, NEW_WINDOW as SITE_NEW_WINDOW } from './site.mjs';
import { renderBody, faqJsonLd } from './blog-post.mjs';
import { renderIndicatorsOffer, renderIndicatorConfirmation } from './indicators-page.mjs';
import { renderRosieThankYou } from './buy-rosie-thank-you.mjs';
import { renderTryRosie } from './try-rosie.mjs';
import { renderRosieHelp } from './help-page.mjs';
import { renderOpeningAccountGuide, GUIDE_FILE, GUIDE_PATH, GUIDE_TITLE, GUIDE_DESCRIPTION, GUIDE_FAQ } from './opening-account-guide.mjs';
import { renderForexAndYourMoney, FOREX_GUIDE_FILE, FOREX_GUIDE_PATH, FOREX_GUIDE_TITLE, FOREX_GUIDE_DESCRIPTION } from './forex-and-your-money.mjs';
import { renderCrewPage } from './crew-page.mjs';
import { renderToolsWeTrust, renderGoPage, GO_TARGETS, PAGE_TITLE as TOOLS_TITLE, PAGE_DESCRIPTION as TOOLS_DESCRIPTION } from './tools-we-trust.mjs';
import { renderProductsPage, PAGE_TITLE as PRODUCTS_TITLE, PAGE_DESCRIPTION as PRODUCTS_DESCRIPTION } from './products-page.mjs';
import { renderWhatYoullNeed, PAGE_FILE as NEED_FILE, PAGE_PATH as NEED_PATH, PAGE_TITLE as NEED_TITLE, PAGE_DESCRIPTION as NEED_DESCRIPTION, VIDEO_SRC as NEED_VIDEO, VIDEO_POSTER as NEED_POSTER } from './what-youll-need.mjs';
import { renderMeetTheKwAlerts, PAGE_FILE as ALERTS_FILE, PAGE_PATH as ALERTS_PATH, PAGE_TITLE as ALERTS_TITLE, PAGE_DESCRIPTION as ALERTS_DESCRIPTION, VIDEO_SRC as ALERTS_VIDEO, VIDEO_POSTER as ALERTS_POSTER } from './meet-the-kw-alerts.mjs';
import { renderHarborCrewPage, PAGE_FILE as CREW_FILE, PAGE_PATH as CREW_PATH, PAGE_TITLE as CREW_TITLE, PAGE_DESCRIPTION as CREW_DESCRIPTION, PATCH_IMG as CREW_IMG } from './harbor-crew-page.mjs';
import { normalizePageTitle, fillSeoHead, pageGraph, rosieApplicationJsonLd, websiteJsonLd, indicatorsApplicationJsonLd, blogJsonLd, blogPostingJsonLd, SITE_ORIGIN, PAGE_ORIGIN, articleJsonLd, faqPageJsonLd, helpFaqItems } from './seo.mjs';
import { writeRobotsAndSitemap } from '../scripts/sitemap.mjs';
import { renderContactForm } from './contact-form.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const externalLink = (url, label, className) =>
  `<a class="${className}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">` +
  `${esc(label)}<span class="ext" aria-hidden="true">&#8599;</span>` +
  `<span class="sr-only"> (opens in a new tab)</span></a>`;

/**
 * Video links (2026-11-01). Every URL comes from canonical.videos in data/homepage.json,
 * the one place to change them. A video whose url is still null never renders a link of
 * its own: the tour button falls back to the business YouTube channel when one is set,
 * and is omitted when channelUrl is empty, so a visitor never meets a broken, invented,
 * or personal-handle link. Always a new window.
 */
const PLAY_ICON =
  '<svg class="video-cta__icon" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="11" fill="currentColor" opacity="0.16" />' +
  '<path d="M10 8.2v7.6L16 12z" fill="currentColor" /></svg>';

function videoLink(video, channelUrl, kind) {
  const real = typeof video?.url === 'string' && video.url.length > 0;
  const href = real ? video.url : channelUrl;
  if (!href) return '';
  const label = real ? video.label : video.fallbackLabel || video.label;
  return (
    `<a class="video-cta" href="${esc(href)}" target="_blank" rel="noopener noreferrer" ` +
    `data-video="${esc(kind)}"${real ? '' : ' data-video-placeholder'}>` +
    `${PLAY_ICON}<span class="video-cta__label">${esc(label)}</span>` +
    `<span class="ext" aria-hidden="true">&#8599;</span>` +
    `<span class="sr-only"> (opens in a new tab)</span></a>`
  );
}

function videoRow(video, channelUrl, kind, rowId) {
  const inner = videoLink(video, channelUrl, kind);
  return inner ? `<p class="video-row" data-video-row="${esc(rowId)}">${inner}</p>` : '';
}

function youtubeChannelLink(channelUrl) {
  if (!channelUrl) return '';
  return (
    `<a class="anchor-link" href="${esc(channelUrl)}" target="_blank" rel="noopener noreferrer">` +
    `Watch on YouTube<span class="sr-only"> (opens in a new tab)</span></a>`
  );
}

/**
 * New window (2026-11-01): every link that leaves the current page opens in a new window
 * with noopener noreferrer, so focus stays put and both windows stay open for reference.
 * Same-page anchors (#...), mailto: and tel: links are left alone.
 */
const NEW_WINDOW = ' target="_blank" rel="noopener noreferrer"';
const leavesPage = (href) => !/^(#|mailto:|tel:)/i.test(String(href));
const newWindow = (href) => (leavesPage(href) ? NEW_WINDOW : '');

/** A working contact channel: a real tel: (or mailto: once the mailbox works) anchor. */
const contactLink = (href, label, marker) =>
  `<a class="contact__link" href="${esc(href)}" data-${esc(marker)}>${esc(label)}</a>`;

function renderMarketTable(report) {
  const rows = report.rows
    .map(
      (r) => `
              <tr>
                <th scope="row"><span class="sym">${esc(r.symbol)}</span>
                  <span class="sym__name">${esc(r.name)}</span>
                </th>
                <td class="num">${esc(r.last)}</td>
                <td class="num ${r.change.startsWith('-') ? 'num--down' : 'num--up'}">${esc(
                  r.change,
                )}</td>
              </tr>`,
    )
    .join('');
  return `<div class="table-wrap">
            <table class="data-table">
              <caption class="sr-only">
                ${esc(report.asOfLabel)}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Instrument</th>
                  <th scope="col" class="num">Close</th>
                  <th scope="col" class="num">Change</th>
                </tr>
              </thead>
              <tbody>${rows}
              </tbody>
            </table>
          </div>`;
}

function renderPricingTable(pricing) {
  const rows = pricing.rows
    .map(
      (r) => `
              <tr>
                <th scope="row">${esc(r.term)}</th>
                <td class="num">${esc(r.price)}</td>
              </tr>`,
    )
    .join('');
  return `<div class="table-wrap">
            <table class="data-table" data-pricing-table>
              <caption class="sr-only">${esc(pricing.heading)}</caption>
              <thead>
                <tr>
                  <th scope="col">Term</th>
                  <th scope="col" class="num">Price</th>
                </tr>
              </thead>
              <tbody>${rows}
              </tbody>
            </table>
          </div>`;
}

// 2026-12-11 (Forrest, search brief): the home page links the protective-stop article
// beside the broker-held stop line, in the same window like the site's other blog links.
const PROTECTIVE_STOP_LINE = 'Attaches one broker-held stop to every buy.';
const renderIntroList = (items) =>
  items
    .map((item) => {
      const li = `\n                <li>${esc(item).replaceAll('\n', '<br>')}`;
      return item === PROTECTIVE_STOP_LINE
        ? `${li} Learn more about a <a href="/blog/what-a-protective-stop-is/">protective stop</a>.</li>`
        : `${li}</li>`;
    })
    .join('');

const renderList = (items) =>
  items.map((item) => `\n                <li>${esc(item).replaceAll('\n', '<br>')}</li>`).join('');

function renderCards(cards) {
  return cards
    .map(
      (card) => `
            <a class="card" href="${esc(card.href)}"${newWindow(card.href)}>
              <h3>${esc(card.title)}</h3>
              <p>${esc(card.body)}</p>
              <span class="card__go" aria-hidden="true">&#8594;</span>
            </a>`,
    )
    .join('');
}

/**
 * Each indicator is shown as a small framed artwork: an abstract, generated inline SVG
 * drawn only from palette colours (currentColor plus CSS classes), so it follows the
 * light/dark toggle. Decorative, so hidden from assistive tech.
 */
const INDICATOR_ART = {
  sniper: `
                <path class="art__line" d="M16 118 L58 90 L96 104 L138 58 L176 72 L224 28" />
                <circle class="art__rule" cx="117" cy="81" r="14" />
                <path class="art__rule" d="M117 61v40M97 81h40" />`,
  weather: `
                <rect class="art__fill-a" x="0" y="0" width="240" height="38" />
                <rect class="art__fill-b" x="0" y="38" width="240" height="38" />
                <rect class="art__fill-c" x="0" y="76" width="240" height="38" />
                <rect class="art__fill-d" x="0" y="114" width="240" height="36" />
                <path class="art__line" d="M0 112 C40 96 60 60 96 66 S150 30 180 44 S224 88 240 80" />`,
  notify: `
                <path class="art__rule" d="M20 40h200M20 75h200M20 110h200" />
                <circle class="art__dot" cx="70" cy="40" r="11" />
                <circle class="art__dot art__dot--soft" cx="120" cy="75" r="11" />
                <circle class="art__dot art__dot--hollow" cx="170" cy="110" r="11" />`,
  exhaustion: `
                <path class="art__rule" d="M16 132h208" />
                <path class="art__line" d="M16 130 C60 126 90 110 116 76 S170 26 196 30 S220 44 224 52" />
                <circle class="art__ring" cx="196" cy="30" r="9" />
                <circle class="art__ring art__ring--b" cx="196" cy="30" r="20" />`,
  stopwatcher: `
                <path class="art__line" d="M16 120 L60 96 L96 104 L140 64 L176 70 L224 30" />
                <path class="art__step" d="M16 132h60v-14h56v-26h52v-22h40" />
                <path class="art__rule" d="M184 20v116" />`,
  filters: `
                <rect class="art__layer" x="40" y="22" width="160" height="14" rx="3" />
                <rect class="art__layer" x="48" y="42" width="144" height="14" rx="3" />
                <rect class="art__layer" x="56" y="62" width="128" height="14" rx="3" />
                <rect class="art__layer" x="64" y="82" width="112" height="14" rx="3" />
                <rect class="art__layer art__layer--open" x="72" y="102" width="96" height="14" rx="3" />
                <path class="art__rule" d="M120 120v18" />`,
};

function renderIndicators(indicators) {
  return indicators
    .map((ind, i) => {
      const technical = ind.technical
        ? `
              <div class="artwork__tech">${renderBlocks(ind.technical)}</div>`
        : '';
      return `
            <li class="artwork">
              <svg class="artwork__canvas" viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none">${
                INDICATOR_ART[ind.art] || ''
              }
              </svg>
              <h3>${esc(ind.name)}</h3>
              <div class="artwork__answer">${renderBlocks(ind.answer)}</div>${technical}
            </li>`;
    })
    .join('');
}

/** The rendered section order must equal the order recorded in the data file. */
function assertSectionOrder(html, sections) {
  const rendered = [...html.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
  const expected = sections;
  if (rendered.join(',') !== expected.join(',')) {
    throw new Error(
      `Section order drift.\n  expected: ${expected.join(', ')}\n  rendered: ${rendered.join(', ')}`,
    );
  }
}

/** No in-page anchor may point at an id that does not exist: that would be an inert control. */
function assertAnchorsResolve(html) {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const targets = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  const broken = [...new Set(targets)].filter((t) => !ids.has(t));
  if (broken.length) throw new Error(`In-page anchors with no target: ${broken.join(', ')}`);
}

/** Element ids must be unique, or duplicate-id anchors resolve unpredictably. */
function assertUniqueIds(html) {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (duplicates.length) throw new Error(`Duplicate element ids: ${[...new Set(duplicates)].join(', ')}`);
}

/** "Trading the way the pros do": heading, body and the three habits, all from the JSON. */
function renderPros(pros, sectionOrder) {
  const eyebrow = sectionOrder.find((s) => s.id === 'pros').eyebrow;
  const habits = pros.habits
    .map(
      (h) =>
        `            <div class="tile"><p class="label">${esc(h.label)}</p><p>${esc(h.text)}</p></div>`,
    )
    .join('\n');
  return `      <section class="section pros" id="pros" aria-labelledby="pros-title" data-voice="rosie">
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">${esc(eyebrow)}</p>
            <h2 id="pros-title">${esc(pros.heading)}</h2>
            ${renderBlocks(pros.body)}
          </div>
          <div class="tiles pros__habits">
${habits}
          </div>
        </div>
      </section>`;
}

/** Tokens filled in per page, after the shared template tokens. */
const PAGE_TOKENS = ['{{PAGE_TITLE}}', '{{PAGE_DESCRIPTION}}', '{{BRAND_LINK}}', '{{NAV}}', '{{SEO_HEAD}}'];

/** Title, description, canonical, Open Graph, Twitter, and JSON-LD for one page. */
/**
 * 2026-12-14 (Forrest, Search Console fixes): on the Keelwise Trading home page only, the
 * Organization sameAs also lists the LIME Signalworks site, so Google ties the two together.
 * Only real LIME addresses are used: the Facebook Page and https://www.limesignalworks.com/.
 */
function withLimeSameAs(html) {
  return html.replace(/(<script type="application\/ld\+json">)(.*?)(<\/script>)/s, (all, open, json, close) => {
    const data = JSON.parse(json);
    const org = (data['@graph'] || []).find((n) => n && n['@type'] === 'Organization');
    if (!org) return all;
    const lime = 'https://www.limesignalworks.com/';
    const list = Array.isArray(org.sameAs) ? org.sameAs : [];
    if (!list.includes(lime)) org.sameAs = [...list, lime];
    return open + JSON.stringify(data).replace(/</g, '\\u003c') + close;
  });
}

function withSeo(html, { path, title, description, ogType = 'website', ogImage, videos = [], extras = [], contact }) {
  const image = ogImage || (videos[0] ? `/assets/img/video/${videos[0].youtubeId}.jpg` : undefined);
  return fillSeoHead(html, {
    path,
    title,
    description,
    ogType,
    ogImage: image,
    jsonLd: pageGraph({ contact, videos, extras }),
  });
}


/**
 * Split the template's <main> into one chunk per <section id>, each chunk carrying the
 * comments and whitespace that come before it. Sections are never nested.
 */
function splitSections(inner) {
  const chunks = new Map();
  let pos = 0;
  for (const m of inner.matchAll(/<section\b[^>]*\sid="([^"]+)"[\s\S]*?<\/section>/g)) {
    const end = m.index + m[0].length;
    chunks.set(m[1], inner.slice(pos, end));
    pos = end;
  }
  return chunks;
}

/** Buttons: in-page and site links stay in this window; anything else opens a new one. */
const renderButtons = (ctas = []) =>
  ctas
    .map((c) => `<a class="btn btn--${esc(c.kind)}" href="${esc(c.href)}">${esc(c.label)}</a>`)
    .join('\n            ');

/**
 * Video cards (2026-11-22, owner direction "include links for the videos"): a
 * self-hosted thumbnail and YouTube's own title, linking to YouTube in a new window.
 * No embedded player, no autoplay, nothing fetched from YouTube until clicked.
 */
// 2026-12-08 (Noal): the word Rosie is not on the website anywhere, so the in-house line under the videos is gone.
const renderVideoCards = (videos, cls = '') =>
  videos.length
    ? `<ul class="video-cards ${cls}" data-video-cards>${videos
        .map(
          (v) => `
              <li><a class="video-card" href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}"${NEW_WINDOW} data-video="${esc(v.youtubeId)}">
                <span class="video-card__thumb"><img src="/assets/img/video/${esc(v.youtubeId)}.jpg" width="640" height="360" loading="lazy" decoding="async" alt="${esc(v.title)}: a LIME Signalworks video (opens on YouTube)" /><span class="video-card__play" aria-hidden="true"></span><span class="video-card__time">${esc(v.duration)}</span></span>
                <span class="video-card__title">${esc(v.title)}<span class="sr-only"> (video on YouTube, opens in a new tab)</span></span>
              </a></li>`,
        )
        .join('')}
            </ul>`
    : '';

/**
 * The Steady Hand at the top of a blog post, At the Helm at the bottom.
 * Same self-hosted thumbnail cards as Home. library is canonical.videos.library.
 */
function renderBlogVideo(library, slot) {
  const cards = renderVideoCards((library || []).filter((v) => v.pages.includes(slot)), 'video-cards--blog');
  return cards ? `<div class="blog-post__video" data-blog-video="${esc(slot)}">${cards}</div>` : '';
}

/** The page heading for every page but Home, whose opening already carries the h1. */
const renderPageHead = (pg, videos) => `
      <div class="page-head${pg.hooks ? ' page-head--hero' : ''}" data-page-head="${esc(pg.id)}">
        <div class="shell">
          <p class="label rule-after">${esc(pg.eyebrow)}</p>
          <h1 class="page-head__title" id="page-title">${esc(pg.heading)}</h1>
          ${
            pg.ledeVoice
              ? `<div class="page-head__voice" data-voice="${esc(pg.ledeVoice)}">${renderBlocks(pg.lede, { pClass: 'page-head__lede' })}</div>`
              : renderBlocks(pg.lede, { pClass: 'page-head__lede' })
          }${pg.ctas ? `
          <div class="btn-row">${renderButtons(pg.ctas)}</div>` : ''}${
            pg.hooks
              ? `
          <ul class="hooks" data-hooks>${pg.hooks
            .map(
              (h, i) => `
            <li><a class="hook" href="${esc(h.href)}"><span class="hook__n">${String(i + 1).padStart(2, '0')} · ${esc(h.label)}</span><strong class="hook__title">${esc(h.title)}</strong>${h.text ? `<span class="hook__text">${esc(h.text)}</span>` : ''}</a></li>`,
            )
            .join('')}
          </ul>`
              : ''
          }${
            videos.length
              ? `
          <div class="page-head__videos">
            <h2 class="page-head__videos-title" id="videos-title">Videos</h2>
            ${renderVideoCards(videos, '')}
          </div>`
              : ''
          }
        </div>
      </div>
`;

/**
 * Comments under a post shown in full (2026-11-24, owner t2287u: real comments, and the writer
 * can edit theirs after posting). The markup here is only the heading, the rules line, the
 * not-advice notice and a no-JavaScript note: /assets/js/comments.js builds the list and the
 * form, and only when the site's own /comments-api/ answers, so a copy without PHP
 * never shows a box that cannot work.
 */
export const COMMENT_RULES =
  'Comment rules: be kind, stay on topic, no ads, and never post account numbers, keys or passwords. Comments are public, and the site owner may hide or remove any comment.';
export const COMMENT_NOTICE =
  'General market education from LIME Signalworks, shared for learning. Your own plan and choices are always yours.';
export const COMMENT_FORM_LEDE =
  'Write a kind, on-topic note about this post.';
export const COMMENT_LIST_LEDE =
  'Read the comments, and the simple rules that keep this space kind.';
function renderComments(p) {
  // 2026-12-04 (Noal): the comment list and the "Add a comment" form each sit in
  // their own hover panel. The heading (title plus one sentence) stays visible;
  // the rest opens on mouse rollover, keyboard focus, or a tap on phones. No carets.
  // Panels use hover-panel--wait-js so they stay open until hover-panel.js runs.
  // "Add a comment" comes first; the comments panel is titled "Comments & Rules".
  return `<section class="comments" aria-labelledby="${esc(p.id)}-comments-title" data-comments="${esc(p.id)}">
                  <div class="comments__panel hover-panel hover-panel--wait-js" data-comment-form-panel hidden>
                    <div class="hover-panel__heading">
                      <span class="comments__title">Add a comment</span>
                      <p class="comments__lede">${esc(COMMENT_FORM_LEDE)}</p>
                    </div>
                    <div class="hover-panel__body">
                      <div class="comments__panel-body" data-comment-form-holder></div>
                    </div>
                  </div>
                  <div class="comments__panel hover-panel hover-panel--wait-js" data-comments-panel>
                    <div class="hover-panel__heading">
                      <span id="${esc(p.id)}-comments-title" class="comments__title">Comments &amp; Rules</span> <span class="comments__count" data-comment-count></span>
                      <p class="comments__lede">${esc(COMMENT_LIST_LEDE)}</p>
                    </div>
                    <div class="hover-panel__body">
                      <div class="comments__panel-body">
                      <p class="comments__rules" data-comment-rules>${esc(COMMENT_RULES)}</p>
                      <p class="comments__notice" data-comment-notice>${esc(COMMENT_NOTICE)}</p>
                      <div class="comments__app" data-comments-app aria-live="polite">
                        <p class="comment-empty">Comments need JavaScript turned on in your browser.</p>
                      </div>
                      </div>
                    </div>
                  </div>
                </section>`;
}

/**
 * One daily post on its own page, /blog/<slug>/ (2026-11-29: a post every morning, published
 * from a reviewed markdown file by scripts/publish-blog.mjs). The title is the page's h1.
 * Comments stay on the posts shown in full on the Blog page (they need the PHP host), so a
 * daily post ends with the same "Share your experience" link instead of a comment box.
 */
export const POST_RISK_NOTE =
  'General market education from LIME Signalworks, shared for learning. Trading carries risk, including the loss of money, and your own plan and choices are always yours.';
function renderPostPage(p, library) {
  const fmtDate = (iso) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  return `
      <section class="section blog blog-single" aria-labelledby="post-title" data-blog-single="${esc(p.id)}">
        <div class="shell">
          <p class="label rule-after"><a href="/blog/">LIME Signalworks · Blog</a></p>
          <article class="blog-post blog-post--single" data-blog-post="${esc(p.id)}"${p.author === 'Noal' ? ' data-voice="noal"' : ''}>
            <p class="label blog-post__meta"><time datetime="${esc(p.date)}">${esc(fmtDate(p.date))}</time> · By <span data-attribution>${esc(p.author)}</span></p>
            <h1 id="post-title" class="blog-post__title">${esc(p.title)}</h1>
            <p class="blog-post__summary" data-blog-summary>${esc(p.summary)}</p>
            ${renderBlogVideo(library, 'blog-top')}
            ${renderBody(p.body, '            ')}
            ${renderBlogVideo(library, 'blog-bottom')}
            <p class="blog-post__risk" data-risk-note>${esc(POST_RISK_NOTE)} <a href="/terms/#about-results">About results</a></p>
            <p class="btn-row blog-post__share"><a class="btn btn--ghost" href="#contact" data-share-experience>Share your experience</a> <a class="btn btn--ghost" href="/blog/" data-all-posts>All posts</a></p>
          </article>
        </div>
      </section>
`;
}

/** The blog list, or its coming-soon note while there are no posts. Never invented posts. */
function renderBlog(posts, library) {
  // Blog index cards: title (a link to the post) stays visible; the one-sentence
  // summary opens on mouse rollover, keyboard focus, or a tap on phones. No
  // "Read the post" prompt, and no carets. Reuses the shared hover-panel style.
  const ordered = [...posts.filter((p) => p.pinned), ...posts.filter((p) => !p.pinned)];
  const linkAttrs = (url) => (/^\//.test(url) ? '' : SITE_NEW_WINDOW);
  const fmtDate = (iso) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const item = (p) => `
            <li class="blog-list__item${p.pinned ? ' blog-post blog-post--pinned' : ''}"${p.pinned || !p.page ? ` id="${esc(p.id)}"` : ''}${p.page ? ` data-blog-entry="${esc(p.id)}"` : ''}${p.body && (p.pinned || !p.page) ? ` data-blog-post="${esc(p.id)}"` : ''}${p.author === 'Noal' ? ' data-voice="noal"' : ''}>
              <div class="hover-panel hover-panel--wait-js blog-card-panel">
                <div class="hover-panel__heading">
                <p class="label blog-post__meta">${p.pinned ? '<span class="blog-post__pin" data-pinned>Pinned</span> ' : ''}<time datetime="${esc(p.date)}">${esc(fmtDate(p.date))}</time>${p.author ? ` · By <span data-attribution>${esc(p.author)}</span>` : ''}</p>
                <h3${p.body && (p.pinned || !p.page) ? ` id="${esc(p.id)}-title"` : ''} class="blog-post__title"><a href="${esc(p.url)}"${linkAttrs(p.url)}>${esc(p.title)}</a></h3>
                </div>
                <div class="hover-panel__body"><div>
                <p class="blog-post__summary" data-blog-summary>${esc(p.summary)}</p>
                </div></div>
              </div>
              ${p.pinned && p.body ? renderComments(p) : ''}
            </li>`;
  const list = posts.length
    ? `<ul class="blog-list" data-blog-posts data-hover-panel-single>${ordered.map(item).join('')}
          </ul>`
    : `<div class="blog-empty" data-blog-empty>
            <p class="blog-empty__lead">No posts yet.</p>
            <p>Experiences, Tech Tips and comments will appear here as they are written.
              Until then, you can <a href="#contact">write to LIME Signalworks</a>.</p>
          </div>`;
  return `
      <section class="section blog" aria-labelledby="blog-posts-title" data-blog>
        <div class="shell">
          <div class="section__head">
            <h2 id="blog-posts-title">Posts</h2>
          </div>
          ${list}
          <p class="blog-list__more" data-advanced-strategies-link><a href="/advanced-strategies/">Advanced Strategies</a>: options strategies that protect your shares or earn a premium, in plain words.</p>
        </div>
      </section>
`;
}

/** The hero's display line: one headline, or two short sentences with the second in the accent. */
const heroDisplay = (lines) => {
  const parts = Array.isArray(lines) ? lines : [lines];
  if (parts.length === 1) {
    return `<div class="hero__display"><span>${esc(parts[0]).replaceAll('\n', '<br>')}</span></div>`;
  }
  const [a, b] = parts;
  return `<div class="hero__display"><span>${esc(a)}</span> <span class="hero__display-accent">${esc(b)}</span></div>`;
};

const CHECK =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';



const formatLongDate = (iso) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** Short Privacy Policy and Terms of Use pages: same shell and footer, not in the menu. */
function renderLegal(page, updated) {
  const sections = page.sections
    .map(
      (s) => `
            <h2${s.id ? ` id="${esc(s.id)}"` : ''}>${esc(s.heading)}</h2>
            ${s.paragraphs.map((para) => `<p>${esc(para)}</p>`).join('\n            ')}`,
    )
    .join('');
  return `
      <div class="page-head" data-page-head="${esc(page.id)}">
        <div class="shell">
          <p class="label rule-after">LIME Signalworks</p>
          <h1 class="page-head__title" id="page-title">${esc(page.heading)}</h1>
          <p class="page-head__lede">${esc(page.lede)}</p>
        </div>
      </div>
      <section class="section legal-page" aria-labelledby="page-title" data-legal="${esc(page.id)}">
        <div class="shell">
          <div class="prose">
            <p class="legal-updated">Updated <time datetime="${esc(updated)}">${esc(formatLongDate(updated))}</time>.</p>
            ${sections}
          </div>
        </div>
      </section>
`;
}

/** The branded 404 page: same masthead, footer and contact as the rest of the site. */
function renderNotFound(pages) {
  const links = pages
    .map(
      (pg) =>
        `<a class="btn btn--${pg.id === 'home' ? 'primary' : 'ghost'}" href="${esc(pg.path)}">${esc(pg.nav)}</a>`,
    )
    .join('\n            ');
  return `
      <div class="page-head" data-page-head="not-found">
        <div class="shell">
          <p class="label rule-after">LIME Signalworks</p>
          <div class="page-head__voice" data-voice="rosie">
            <h1 class="page-head__title" id="page-title">This page isn&apos;t here</h1>
            <p class="page-head__lede">No page at this address. It may be an old link, or it may have been typed incorrectly. These pages are on this site:</p>
          </div>
          <div class="btn-row">
            ${links}
          </div>
        </div>
      </div>
`;
}

/** The blog and moderator pages also load the comments script, after the site script. */
function withCommentsScript(after) {
  const tag = '<script src="/assets/js/app.js" defer></script>';
  if (!after.includes(tag)) throw new Error('site script tag not found for the comments script');
  return after.replace(tag, `${tag}\n    <script src="/assets/js/comments.js" defer></script>`);
}

/** Exactly one h1 per page. */
function assertSingleH1(html, file) {
  const n = (html.match(/<h1\b/g) || []).length;
  if (n !== 1) throw new Error(`${file} has ${n} h1 elements; exactly one is required`);
}

async function main() {
  const [dataRaw, template] = await Promise.all([
    readFile(path.join(root, 'data', 'homepage.json'), 'utf8'),
    readFile(path.join(root, 'src', 'template.html'), 'utf8'),
  ]);

  const data = JSON.parse(dataRaw);
  const { canonical, pages, sectionOrder, marketReport, pricing, startCards, indicators, pros } = data;
  const blog = JSON.parse(await readFile(path.join(root, 'data', 'blog.json'), 'utf8'));
  const home = pages.find((p) => p.id === 'home');
  const videosFor = (pageId) => (canonical.videos.library || []).filter((v) => v.pages.includes(pageId));

  const html = template
    .replaceAll('{{ROSIE_INTRO}}', esc(canonical.rosieIntro))
    .replaceAll('{{ROSIE_INTRO_LIST}}', renderIntroList(canonical.rosieIntroList))
    .replaceAll(
      '{{DEMO_CTA}}',
      `<a class="cta" href="${esc(canonical.demoUrl)}"${newWindow(canonical.demoUrl)}>${esc(canonical.demoCtaLabel)}</a>`,
    )
    .replaceAll('{{TOUR_LINK_OPENING}}', videoRow(canonical.videos.tour, canonical.videos.channelUrl, 'tour', 'opening'))
    .replaceAll('{{TOUR_LINK_DEMO}}', videoRow(canonical.videos.tour, canonical.videos.channelUrl, 'tour', 'demo'))
    .replaceAll('{{HERO_DISPLAY}}', heroDisplay(home.hero.display))
    .replaceAll('{{HERO_CTAS}}', renderButtons(home.hero.ctas))
    .replaceAll('{{HERO_CHIPS}}', home.hero.chips.map((c) => `<li>${CHECK}<span>${esc(c)}</span></li>`).join(''))
    .replaceAll('{{HOME_VIDEOS}}', renderVideoCards(videosFor('home'), 'video-cards--hero'))
    // 2026-11-22 (owner t1998u): a video beside Rosie's rules and two beside the story.
    .replaceAll('{{RULES_VIDEOS}}', renderVideoCards(videosFor('home-rules'), 'video-cards--hero video-cards--aside'))
    .replaceAll('{{STORY_VIDEOS}}', renderVideoCards(videosFor('home-story'), 'video-cards--hero video-cards--aside'))
    .replaceAll('{{YOUTUBE_CHANNEL_LINK}}', youtubeChannelLink(canonical.videos.channelUrl))
    .replaceAll('{{DEMO_DISCLOSURE}}', esc(canonical.demoDisclosure))
    .replaceAll('{{DEMO_ASK}}', esc(canonical.demoAsk))
    .replaceAll('{{CONTACT_EMAIL}}', contactLink(`mailto:${canonical.contact.email}`, canonical.contact.email, 'contact-email'))
    .replaceAll('{{CONTACT_PHONE}}', contactLink(canonical.contact.phoneHref, canonical.contact.phone, 'contact-phone'))
    .replaceAll('{{CONTACT_ADDRESS}}', esc(canonical.contact.address))
    .replaceAll('{{CONTACT_FORM}}', renderContactForm())
    .replaceAll('{{CONTACT_AVAILABILITY}}', esc(canonical.contact.availability))
    .replaceAll('{{MARKET_AS_OF}}', esc(marketReport.asOfLabel))
    .replaceAll('{{MARKET_TABLE}}', renderMarketTable(marketReport))
    .replaceAll('{{MARKET_POSTURE}}', esc(marketReport.posture))
    .replaceAll('{{MARKET_NOTICE}}', esc(marketReport.exampleNotice))
    .replaceAll('{{PRICING_HEADING}}', esc(pricing.heading))
    .replaceAll('{{PRICING_TABLE}}', renderPricingTable(pricing))
    .replaceAll('{{PRICING_STATUS}}', renderList(pricing.status))
    .replaceAll('{{PRICING_INCLUDES}}', renderList(pricing.includes))
    .replaceAll('{{PRICING_NOT}}', renderList(pricing.notThis))
    .replaceAll('{{START_CARDS}}', renderCards(startCards))
    .replaceAll('{{INDICATORS}}', renderIndicators(indicators))
    .replaceAll('{{COPYRIGHT}}', esc(canonical.copyright))
    .replaceAll('{{LEGAL_NAV}}', legalNav());

  const leftover = html.match(/\{\{[A-Z_]+\}\}/g)?.filter((t) => !PAGE_TOKENS.includes(t));
  if (leftover?.length) throw new Error(`Unreplaced template tokens: ${leftover.join(', ')}`);

  // Every section's markup, keyed by id, with the comments that introduce it.
  const mainOpen = html.indexOf('<main id="main">') + '<main id="main">'.length;
  const mainClose = html.indexOf('</main>');
  const shellBefore = html.slice(0, mainOpen);
  const shellAfter = html.slice(mainClose);
  const chunks = splitSections(html.slice(mainOpen, mainClose));
  const known = sectionOrder.map((s) => s.id);
  const extra = [...chunks.keys()].filter((id) => !known.includes(id));
  if (extra.length) throw new Error(`Sections in the template but not in sectionOrder: ${extra.join(', ')}`);

  // Which page owns each id, so a link to a section on another page becomes a page link.
  const pageOf = new Map();
  for (const s of sectionOrder) {
    if (!pages.some((p) => p.id === s.page)) throw new Error(`Section ${s.id} names unknown page ${s.page}`);
    const chunk = chunks.get(s.id);
    if (!chunk) throw new Error(`Section ${s.id} is in sectionOrder but not in the template`);
    for (const m of chunk.matchAll(/\sid="([^"]+)"/g)) pageOf.set(m[1], s.page);
  }
  const pageById = new Map(pages.map((p) => [p.id, p]));

  const linkAcross = (body, pageId) =>
    body.replace(/href="#([^"]+)"([^>]*)>/g, (m, id, rest) => {
      const owner = pageOf.get(id);
      if (!owner || owner === pageId) return m;
      return `href="${pageById.get(owner).path}#${id}"${rest}>`;
    });

  const results = [];
  for (const pg of pages.filter((p) => p.id !== 'harbor' && p.id !== 'crew' && p.id !== 'products' && p.id !== 'tools-we-trust')) {
    const ids = sectionOrder.filter((s) => s.page === pg.id).map((s) => s.id);
    // Section numbers follow the page they land on (data/homepage.json sectionOrder).
    let body = ids
      .map((id) => {
        const eyebrow = sectionOrder.find((s) => s.id === id).eyebrow;
        return chunks.get(id).replace(/<p class="label rule-after">Section \d\d<\/p>/, `<p class="label rule-after">${esc(eyebrow)}</p>`);
      })
      .join('');
    if (pg.heading) body = renderPageHead(pg, videosFor(pg.id)) + body;
    if (pg.id === 'blog') body += renderBlog(blog.posts, canonical.videos.library);
    if (pg.id === 'indicators') {
      const offer = JSON.parse(await readFile(path.join(root, 'data', 'indicators-offer.json'), 'utf8'));
      body += renderIndicatorsOffer(offer);
    }
    body = linkAcross(body, pg.id);

    let after = shellAfter;
    if (pg.id === 'blog') after = withCommentsScript(after);
    const pageVideos =
      pg.id === 'blog'
        ? (canonical.videos.library || []).filter((v) => v.pages.includes('blog-top') || v.pages.includes('blog-bottom'))
        : videosFor(pg.id);
    const extras = [];
    if (pg.id === 'home') {
      extras.push(websiteJsonLd());
      extras.push(
        rosieApplicationJsonLd({
          url: `${PAGE_ORIGIN}/`,
          description: pg.description,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'USD',
            price: '1.00',
            description: 'Your first month is $1, then $183.33 a month from day 30.',
          },
        }),
      );
    } else if (pg.id === 'how-rosie-works') {
      extras.push(rosieApplicationJsonLd({ url: `${PAGE_ORIGIN}/how-keelwise-trading-works/`, description: pg.description }));
    } else if (pg.id === 'indicators') {
      extras.push(...indicatorsApplicationJsonLd());
    } else if (pg.id === 'blog') {
      extras.push(blogJsonLd());
    }
    let out = withSeo(
      (shellBefore + body + '\n    ' + after)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(pg.title)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(pg.description))
        .replaceAll('{{BRAND_LINK}}', brandLink(pg.id))
        .replaceAll('{{NAV}}', siteNav(pages, pg.id)),
      {
        path: pg.path,
        title: pg.title,
        description: pg.description,
        videos: pageVideos,
        extras,
        contact: canonical.contact,
      },
    );

    if (pg.id === 'home') out = withLimeSameAs(out);
    if (pg.id !== 'indicators') assertSectionOrder(out, ids);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    assertSingleH1(out, pg.file);

    await mkdir(path.dirname(path.join(root, pg.file)), { recursive: true });
    await writeFile(path.join(root, pg.file), out, 'utf8');
    results.push(`${pg.file} (${ids.length} sections)`);
  }
  // Blog comments: the posts that take comments (read by comments-api/index.php), and the
  // unlisted, noindex moderator page.
  const commentPosts = blog.posts.filter((p) => p.body && (p.pinned || !p.page)).map((p) => p.id);
    // 2026-12-17: the three Dec 17 posts also take comments (their comment sections arrive in the next upload).
    for (const id of ['spotting-the-christmas-rally-and-other-seasonal-rallies', 'what-world-class-sailboat-racing-teaches-about-trading-a-strong-season', 'one-sail-many-threads-how-our-strategies-work-together']) {
      if (blog.posts.some((p) => p.id === id) && !commentPosts.includes(id)) commentPosts.push(id);
    }
  await mkdir(path.join(root, 'comments-api'), { recursive: true });
  await writeFile(
    path.join(root, 'comments-api', 'posts.json'),
    JSON.stringify({ _comment: 'Generated by src/render.mjs from data/blog.json. Posts that take comments.', posts: commentPosts }, null, 2) + '\n',
    'utf8',
  );
  const modBody = `
      <section class="section comments-moderate" aria-labelledby="moderate-title" data-comments-moderate>
        <div class="shell">
          <h1 id="moderate-title">Comment moderation</h1>
          <p>For the site owner: hide, show again, or delete any blog comment.</p>
          <div class="comments__app" data-comments-app aria-live="polite">
            <p class="comment-empty">This page needs JavaScript turned on in your browser.</p>
          </div>
        </div>
      </section>
`;
  const modTitle = 'Comment moderation | LIME Signalworks';
  const modDescription = 'Moderator page for blog comments.';
  const modOut = withSeo(
    (shellBefore + modBody + '\n    ' + withCommentsScript(shellAfter))
      .replaceAll('{{PAGE_TITLE}}',normalizePageTitle(modTitle))
      .replaceAll('{{PAGE_DESCRIPTION}}', modDescription)
      .replaceAll('{{BRAND_LINK}}', brandLink('moderate'))
      .replaceAll('{{NAV}}', siteNav(pages, null))
      .replace('<meta name="robots" content="index, follow" />', '<meta name="robots" content="noindex, nofollow" />'),
    { path: '/blog/moderate/', title: modTitle, description: modDescription, contact: canonical.contact },
  );
  assertUniqueIds(modOut);
  assertSingleH1(modOut, 'blog/moderate/index.html');
  await mkdir(path.join(root, 'blog', 'moderate'), { recursive: true });
  await writeFile(path.join(root, 'blog', 'moderate', 'index.html'), modOut, 'utf8');
  results.push('blog/moderate/index.html');

  // Daily posts: one page each at /blog/<slug>/ (data/blog.json posts with "page": true).
  const blogPage = pages.find((p) => p.id === 'blog');
  let postPages = 0;
  for (const p of blog.posts.filter((x) => x.page)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.id) || p.id === 'moderate') throw new Error(`blog post id "${p.id}" is not a usable slug`);
    if (p.url !== `/blog/${p.id}/`) throw new Error(`blog post ${p.id} must have url /blog/${p.id}/`);
    const body = linkAcross(renderPostPage(p, canonical.videos.library), 'blog');
    const file = `blog/${p.id}/index.html`;
    // Optional seoTitle / seoDescription (2026-12-14) change only the title tag and meta
    // descriptions; the visible title, summary and blog cards keep p.title and p.summary.
    const postTitle = `${p.seoTitle || p.title} | LIME Signalworks Blog`;
    const postDescription = p.seoDescription || p.summary;
    const postVideos = (canonical.videos.library || []).filter((v) => v.pages.includes('blog-top') || v.pages.includes('blog-bottom'));
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(postTitle)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(postDescription))
        .replaceAll('{{BRAND_LINK}}', brandLink(null))
        .replaceAll('{{NAV}}', siteNav(pages, null).replace(`href="${blogPage.path}" data-page-link="blog"`, `href="${blogPage.path}" data-page-link="blog" data-section-current`)),
      {
        path: p.url,
        title: postTitle,
        description: postDescription,
        ogType: 'article',
        videos: postVideos,
        extras: [blogPostingJsonLd({ title: p.seoTitle || p.title, description: postDescription, date: p.date, author: p.author, url: p.url }), faqJsonLd(p.body)],
        contact: canonical.contact,
      },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.join(root, 'blog', p.id), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    postPages += 1;
  }
  if (postPages) results.push(`${postPages} blog post page(s)`);

  console.log(
    `built ${results.join(', ')} — ${startCards.length} start cards, ` +
      `${pricing.rows.length} prices, ${marketReport.rows.length} example report rows, ${blog.posts.length} blog posts`,
  );

  // Harbor Now: its own editions, plus the sections the data file places on it
  // (the market-report explainer) and the "Latest from the blog" strip at the bottom.
  const harborSections = sectionOrder
    .filter((s) => s.page === 'harbor')
    .map((s) => linkAcross(chunks.get(s.id), 'harbor'))
    .join('');
  const harbor = await buildHarbor(root, canonical, { pages, harborSections, blogPosts: blog.posts });
  console.log(
    `built harbor-now/ — ${harbor.count} editions, latest ${harbor.latest}` +
      (harbor.resume ? ' (no daily edition yet: "resume soon" line shown)' : '') +
      (harbor.tradingDaysLate ? `, ${harbor.tradingDaysLate} trading day(s) since` : ''),
  );

  const notFoundBody = renderNotFound(pages);
  const notFoundTitle = 'Page not found | LIME Signalworks';
  const notFoundDescription = 'This address is not a page on LIME Signalworks. The link may be old, or it may have been typed incorrectly.';
  let notFound = withSeo(
    (shellBefore + notFoundBody + '\n    ' + shellAfter)
      .replaceAll('{{PAGE_TITLE}}',normalizePageTitle(notFoundTitle))
      .replaceAll('{{PAGE_DESCRIPTION}}', notFoundDescription)
      .replaceAll('{{BRAND_LINK}}', brandLink())
      .replaceAll('{{NAV}}', siteNav(pages, null))
      .replace('<meta name="robots" content="index, follow" />', '<meta name="robots" content="noindex" />'),
    { path: '/404.html', title: notFoundTitle, description: notFoundDescription, contact: canonical.contact },
  );
  assertSingleH1(notFound, '404.html');
  assertUniqueIds(notFound);
  assertAnchorsResolve(notFound);
  await writeFile(path.join(root, '404.html'), notFound, 'utf8');
  console.log('built 404.html');

  const legal = JSON.parse(await readFile(path.join(root, 'data', 'legal.json'), 'utf8'));
  for (const page of legal.pages) {
    const body = renderLegal(page, legal.updated);
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(page.title)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(page.description))
        .replaceAll('{{BRAND_LINK}}', brandLink())
        .replaceAll('{{NAV}}', siteNav(pages, null)),
      { path: page.path, title: page.title, description: page.description, contact: canonical.contact },
    );
    assertSingleH1(out, page.file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, page.file)), { recursive: true });
    await writeFile(path.join(root, page.file), out, 'utf8');
    console.log(`built ${page.file}`);
  }

  const offer = JSON.parse(await readFile(path.join(root, 'data', 'indicators-offer.json'), 'utf8'));
  const confirmPages = [
    {
      file: 'indicators/thanks/index.html',
      title: 'You’re in | LIME Signalworks',
      description: 'Thank you. Your LIME indicator access is being added today.',
      copy: offer.confirmation.member,
    },
    {
      file: 'indicators/gift-thanks/index.html',
      title: 'Your gift is ready | LIME Signalworks',
      description: 'Thank you. Your LIME indicator gift is ready to be claimed.',
      copy: offer.confirmation.gift,
    },
  ];
  for (const page of confirmPages) {
    const body = linkAcross(renderIndicatorConfirmation(page.copy), 'indicators');
    const confirmPath = `/${page.file.replace(/index\.html$/, '')}`;
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(page.title)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(page.description))
        .replaceAll('{{BRAND_LINK}}', brandLink(null))
        .replaceAll('{{NAV}}', siteNav(pages, null))
        .replace(
          '<meta name="robots" content="index, follow" />',
          '<meta name="robots" content="noindex, nofollow" />',
        ),
      { path: confirmPath, title: page.title, description: page.description, contact: canonical.contact },
    );
    assertSingleH1(out, page.file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, page.file)), { recursive: true });
    await writeFile(path.join(root, page.file), out, 'utf8');
    console.log(`built ${page.file}`);
  }
  {
    const file = 'buy-keelwise-trading/thank-you/index.html';
    const body = linkAcross(renderRosieThankYou(), 'buy-rosie-thank-you');
    const thanksTitle = 'You’re in | next steps for the Keelwise Trading server | LIME Signalworks';
    const thanksDescription = 'Thank you. Download the Keelwise Trading server installer and send your PC code so we can prepare your license.';
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(thanksTitle)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(thanksDescription))
        .replaceAll('{{BRAND_LINK}}', brandLink(null))
        .replaceAll('{{NAV}}', siteNav(pages, null))
        .replace(
          '<meta name="robots" content="index, follow" />',
          '<meta name="robots" content="noindex, nofollow" />',
        ),
      { path: '/buy-keelwise-trading/thank-you/', title: thanksTitle, description: thanksDescription, contact: canonical.contact },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    console.log(`built ${file}`);
  }

  const rosieSupportPages = [
    {
      file: 'try-keelwise-trading/index.html',
      title: 'Try the Keelwise Trading server on your computer | LIME Signalworks',
      description: 'Download the Keelwise Trading server and run it in practice mode on your Windows PC. Setup needs your own Schwab or tastytrade connection; we will help you set it up.',
      body: renderTryRosie(),
      marker: 'try-rosie',
    },
    {
      file: 'help/index.html',
      title: 'Help with the Keelwise Trading server | LIME Signalworks',
      description: 'Install the Keelwise Trading server, send your PC code, and get help setting up your Schwab or tastytrade connection.',
      body: renderRosieHelp(),
      marker: 'rosie-help',
    },
  ];
  for (const page of rosieSupportPages) {
    const body = linkAcross(page.body, page.marker);
    const supportPath = page.marker === 'try-rosie' ? '/try-keelwise-trading/' : '/help/';
    const extras = [rosieApplicationJsonLd({ url: `${PAGE_ORIGIN}${supportPath}`, description: page.description })];
    // 2026-12-14 (Forrest, Search Console fixes): FAQPage from the help page's visible Questions panels.
    if (supportPath === '/help/') extras.push(faqPageJsonLd(helpFaqItems(body)));
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(page.title)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(page.description))
        .replaceAll('{{BRAND_LINK}}', brandLink(null))
        .replaceAll('{{NAV}}', siteNav(pages, null)),
      { path: supportPath, title: page.title, description: page.description, extras, contact: canonical.contact },
    );
    assertSingleH1(out, page.file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, page.file)), { recursive: true });
    await writeFile(path.join(root, page.file), out, 'utf8');
    console.log(`built ${page.file}`);
  }

  {
    const file = 'crew/index.html';
    const title = 'Meet the Crew | LIME Signalworks';
    const description = 'Meet the crew behind LIME Signalworks. Noal leads a crew of AI assistants, each with one job, so you always get a quick, friendly answer.';
    const body = linkAcross(renderCrewPage(), 'crew');
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(title)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(description))
        .replaceAll('{{BRAND_LINK}}', brandLink('crew'))
        .replaceAll('{{NAV}}', siteNav(pages, 'crew')),
      { path: '/crew/', title, description, contact: canonical.contact },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    console.log(`built ${file}`);
  }

  {
    const file = 'products/index.html';
    const body = linkAcross(renderProductsPage(), 'products');
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(PRODUCTS_TITLE)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(PRODUCTS_DESCRIPTION))
        .replaceAll('{{BRAND_LINK}}', brandLink('products'))
        .replaceAll('{{NAV}}', siteNav(pages, 'products')),
      { path: '/products/', title: PRODUCTS_TITLE, description: PRODUCTS_DESCRIPTION, contact: canonical.contact },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    console.log(`built ${file}`);
  }

  {
    const file = GUIDE_FILE;
    const body = linkAcross(renderOpeningAccountGuide(root), 'opening-account-guide');
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(GUIDE_TITLE)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(GUIDE_DESCRIPTION))
        .replaceAll('{{BRAND_LINK}}', brandLink(null))
        .replaceAll('{{NAV}}', siteNav(pages, null)),
      {
        path: GUIDE_PATH,
        title: GUIDE_TITLE,
        description: GUIDE_DESCRIPTION,
        extras: [
          articleJsonLd({ path: GUIDE_PATH, title: GUIDE_TITLE, description: GUIDE_DESCRIPTION }),
          faqPageJsonLd(GUIDE_FAQ),
        ],
        contact: canonical.contact,
      },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    console.log(`built ${file}`);
  }

  {
    const file = FOREX_GUIDE_FILE;
    const body = linkAcross(renderForexAndYourMoney(), 'forex-and-your-money');
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(FOREX_GUIDE_TITLE)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(FOREX_GUIDE_DESCRIPTION))
        .replaceAll('{{BRAND_LINK}}', brandLink(null))
        .replaceAll('{{NAV}}', siteNav(pages, null)),
      {
        path: FOREX_GUIDE_PATH,
        title: FOREX_GUIDE_TITLE,
        description: FOREX_GUIDE_DESCRIPTION,
        extras: [articleJsonLd({ path: FOREX_GUIDE_PATH, title: FOREX_GUIDE_TITLE, description: FOREX_GUIDE_DESCRIPTION })],
        contact: canonical.contact,
      },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    console.log(`built ${file}`);
  }

  {
    const file = NEED_FILE;
    const body = linkAcross(renderWhatYoullNeed(), 'what-youll-need');
    const extras = [
      {
        '@type': 'VideoObject',
        name: 'What you’ll need',
        description: NEED_DESCRIPTION,
        thumbnailUrl: `${SITE_ORIGIN}${NEED_POSTER}`,
        contentUrl: `${SITE_ORIGIN}${NEED_VIDEO}`,
        duration: 'PT1M11S',
        // First published on the site Dec 3, 2026 (PR #100).
        uploadDate: '2026-12-03T06:57:55-05:00',
      },
    ];
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(NEED_TITLE)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(NEED_DESCRIPTION))
        .replaceAll('{{BRAND_LINK}}', brandLink(null))
        .replaceAll('{{NAV}}', siteNav(pages, null)),
      {
        path: NEED_PATH,
        title: NEED_TITLE,
        description: NEED_DESCRIPTION,
        ogImage: NEED_POSTER,
        extras,
        contact: canonical.contact,
      },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    console.log(`built ${file}`);
  }

  {
    const file = CREW_FILE;
    const body = linkAcross(renderHarborCrewPage(), 'harbor-crew');
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(CREW_TITLE)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(CREW_DESCRIPTION))
        .replaceAll('{{BRAND_LINK}}', brandLink('harbor-crew'))
        .replaceAll('{{NAV}}', siteNav(pages, 'harbor-crew')),
      {
        path: CREW_PATH,
        title: CREW_TITLE,
        description: CREW_DESCRIPTION,
        ogImage: CREW_IMG,
        contact: canonical.contact,
      },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    console.log(`built ${file}`);
  }

  {
    const file = ALERTS_FILE;
    const body = linkAcross(renderMeetTheKwAlerts(), 'meet-the-kw-alerts');
    const extras = [
      {
        '@type': 'VideoObject',
        name: 'Meet the KW alerts',
        description: ALERTS_DESCRIPTION,
        thumbnailUrl: `${SITE_ORIGIN}${ALERTS_POSTER}`,
        contentUrl: `${SITE_ORIGIN}${ALERTS_VIDEO}`,
        duration: 'PT1M32S',
        // First published on the site Dec 3, 2026 (PR #101).
        uploadDate: '2026-12-03T07:11:53-05:00',
      },
    ];
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(ALERTS_TITLE)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(ALERTS_DESCRIPTION))
        .replaceAll('{{BRAND_LINK}}', brandLink(null))
        .replaceAll('{{NAV}}', siteNav(pages, null)),
      {
        path: ALERTS_PATH,
        title: ALERTS_TITLE,
        description: ALERTS_DESCRIPTION,
        ogImage: ALERTS_POSTER,
        extras,
        contact: canonical.contact,
      },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    console.log(`built ${file}`);
  }


  {
    // DRAFT 2026-12-17: Tools We Trust referral page and neutral /go/ forwarding pages.
    const file = 'tools-we-trust/index.html';
    const body = linkAcross(renderToolsWeTrust(), 'tools-we-trust');
    const out = withSeo(
      (shellBefore + body + '\n    ' + shellAfter)
        .replaceAll('{{PAGE_TITLE}}',esc(normalizePageTitle(TOOLS_TITLE)))
        .replaceAll('{{PAGE_DESCRIPTION}}', esc(TOOLS_DESCRIPTION))
        .replaceAll('{{BRAND_LINK}}', brandLink(null))
        .replaceAll('{{NAV}}', siteNav(pages, 'tools-we-trust')),
      { path: '/tools-we-trust/', title: TOOLS_TITLE, description: TOOLS_DESCRIPTION, contact: canonical.contact },
    );
    assertSingleH1(out, file);
    assertUniqueIds(out);
    assertAnchorsResolve(out);
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), out, 'utf8');
    console.log(`built ${file}`);
    for (const t of GO_TARGETS) {
      const goFile = `go/${t.id}/index.html`;
      await mkdir(path.dirname(path.join(root, goFile)), { recursive: true });
      await writeFile(path.join(root, goFile), renderGoPage(t), 'utf8');
      console.log(`built ${goFile}`);
    }
  }

  const sitemap = await writeRobotsAndSitemap(root, { posts: blog.posts });
  console.log(`wrote robots.txt and sitemap.xml (${sitemap.urls} URLs)`);

}


main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

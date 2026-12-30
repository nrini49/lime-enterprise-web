/**
 * Canonical, Open Graph, Twitter, and JSON-LD tags for every page.
 * All public URLs point at https://www.limesignalworks.com, including pages
 * also served on business.limesignalworks.com (whose blog pages redirect to www).
 */
import { FACEBOOK_PAGE_URL } from './site.mjs';

export const SITE_ORIGIN = 'https://www.limesignalworks.com';
// Page address for <link rel="canonical">, og:url and the page-level JSON-LD url /
// mainEntityOfPage fields on keelwisetrading.com. Asset URLs (og:image, logo,
// thumbnails, video files) and the Organization/publisher url keep SITE_ORIGIN.
export const PAGE_ORIGIN = 'https://www.keelwisetrading.com';
export const SITE_NAME = 'LIME Signalworks';
export const DEFAULT_OG_PATH = '/assets/img/rosie-portrait.png?v=20261212a';

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export function absoluteUrl(path) {
  if (!path) return `${SITE_ORIGIN}/`;
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Absolute URL on the page's own site (canonical, og:url, page JSON-LD url). */
export function pageUrl(path) {
  if (!path) return `${PAGE_ORIGIN}/`;
  if (/^https?:\/\//i.test(path)) return path;
  return `${PAGE_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

export function defaultOgImage() {
  return absoluteUrl(DEFAULT_OG_PATH);
}

export function videoThumbUrl(youtubeId) {
  return absoluteUrl(`/assets/img/video/${youtubeId}.jpg`);
}

export function videoWatchUrl(youtubeId) {
  return `https://www.youtube.com/watch?v=${youtubeId}`;
}

/** "15:11" → "PT15M11S" */
export function durationToIso(mmss) {
  const m = String(mmss || '').trim().match(/^(\d+):(\d{2})$/);
  if (!m) return undefined;
  return `PT${Number(m[1])}M${Number(m[2])}S`;
}

export function organizationJsonLd(contact = {}, { social = true } = {}) {
  const org = {
    '@type': 'Organization',
    name: 'LIME Signalworks LLC',
    url: `${SITE_ORIGIN}/`,
    logo: absoluteUrl('/assets/img/lighthouse-poster.png'),
  };
  if (social) org.sameAs = [FACEBOOK_PAGE_URL];
  if (contact.email) org.email = contact.email;
  if (contact.phone) org.telephone = String(contact.phone).replace(/\s+/g, '-');
  if (contact.address) {
    org.address = {
      '@type': 'PostalAddress',
      streetAddress: '475 Metro Place South, Suite 350',
      addressLocality: 'Dublin',
      addressRegion: 'OH',
      postalCode: '43017',
      addressCountry: 'US',
    };
  }
  return org;
}

export function videoObjectJsonLd(video, description) {
  const obj = {
    '@type': 'VideoObject',
    name: video.title,
    description: description || `${video.title}, a LIME Signalworks video.`,
    thumbnailUrl: videoThumbUrl(video.youtubeId),
    contentUrl: videoWatchUrl(video.youtubeId),
  };
  const dur = durationToIso(video.duration);
  if (dur) obj.duration = dur;
  // 2026-12-11: Search Console (keelwisetrading.com) reported VideoObjects
  // missing the required uploadDate. Each library video carries its real
  // YouTube upload time (ISO 8601 with timezone).
  if (video.uploadDate) obj.uploadDate = video.uploadDate;
  return obj;
}

/**
 * 2026-12-13: WebSite structured data for the Keelwise Trading home page (Search Console
 * audit). It sits in the same @graph as the Organization node. The Keelwise Trading brand build
 * rewrites "LIME Signalworks LLC" to "Keelwise Trading", so the publisher name is written
 * as a marker here and seoHead() writes it back as a JSON unicode escape (LIME...),
 * which reads as "LIME Signalworks LLC" and is left alone by the brand rules.
 */
const WEBSITE_PUBLISHER_MARK = "__KW_WEBSITE_PUBLISHER__";
export function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    name: 'Keelwise Trading',
    url: `${PAGE_ORIGIN}/`,
    publisher: { '@type': 'Organization', name: WEBSITE_PUBLISHER_MARK, url: `${SITE_ORIGIN}/` },
  };
}

export function rosieApplicationJsonLd({ url, description, offers } = {}) {
  const app = {
    '@type': 'SoftwareApplication',
    name: 'The Keelwise Trading server',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Windows',
    url: url ? pageUrl(url) : `${PAGE_ORIGIN}/`,
  };
  if (description) app.description = description;
  if (offers) app.offers = offers;
  return app;
}

const indicatorApp = (name, description, offers) => ({
  '@type': 'SoftwareApplication',
  name,
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'TradingView',
  url: pageUrl('/indicators/'),
  description,
  offers,
});

const monthYear = (month, year) => [
  { '@type': 'Offer', priceCurrency: 'USD', price: month, unitText: 'MONTH' },
  { '@type': 'Offer', priceCurrency: 'USD', price: year, unitText: 'YEAR' },
];

/** One SoftwareApplication node per public pack. Callers should spread the array into extras. */
export function indicatorsApplicationJsonLd() {
  return [
    indicatorApp(
      'LIME Harbor Master (three scripts)',
      'LIME Harbor Master (three scripts) for TradingView: KW Color Weather™, KW Sniper™, and KW Exhaustion™ + KW Rubber Band™.',
      monthYear('69.00', '559.00'),
    ),
    indicatorApp(
      'LIME Harbor Master (six scripts)',
      'LIME Harbor Master (six scripts) is all six scripts: the three-script set plus KW Notify™, KW ScalpAlert+™, and KW Swing+™.',
      monthYear('99.00', '799.00'),
    ),
  ];
}

export function blogPostingJsonLd({ title, description, date, author, url }) {
  return {
    '@type': 'BlogPosting',
    headline: title,
    description,
    datePublished: date,
    author: { '@type': 'Person', name: author || 'Noal' },
    mainEntityOfPage: pageUrl(url),
    publisher: { '@type': 'Organization', name: 'LIME Signalworks LLC', url: `${SITE_ORIGIN}/` },
    url: pageUrl(url),
  };
}

export function blogJsonLd() {
  return {
    '@type': 'Blog',
    name: `${SITE_NAME} Blog`,
    url: pageUrl('/blog/'),
    publisher: { '@type': 'Organization', name: 'LIME Signalworks LLC', url: `${SITE_ORIGIN}/` },
  };
}

/**
 * Build the JSON-LD graph for a page. Only real facts; no ratings.
 * pricesOnlyWhenProvided: offers are passed in by the caller when they appear on the page.
 */
export function pageGraph({ contact, videos, extras = [], social = true } = {}) {
  const graph = [organizationJsonLd(contact, { social })];
  for (const v of videos || []) graph.push(videoObjectJsonLd(v));
  for (const extra of extras) if (extra) graph.push(extra);
  return { '@context': 'https://schema.org', '@graph': graph };
}

/**
 * 2026-12-14 (Forrest, Search Console fixes): BreadcrumbList for every page except Home.
 * Home > [Blog | Harbor Now >] this page. Page names are the page title without the
 * " — LIME Signalworks" (or " — Keelwise Trading") ending.
 */
export function breadcrumbJsonLd(path, title) {
  if (!path || path === '/' || path === '/404.html') return null;
  const crumbs = [{ name: 'Home', url: pageUrl('/') }];
  const name = String(title || '')
    .replace(/\s+[—|]\s+(LIME Signalworks Blog|LIME Signalworks|Keelwise Trading)\s*$/, '')
    .trim();
  if (/^\/blog\/.+/.test(path)) crumbs.push({ name: 'Blog', url: pageUrl('/blog/') });
  if (/^\/harbor-now\/.+/.test(path)) crumbs.push({ name: 'Harbor Now', url: pageUrl('/harbor-now/') });
  crumbs.push({ name: name || path, url: pageUrl(path) });
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
  };
}

/** Article structured data for the guide pages (/guides/...). */
export function articleJsonLd({ path, title, description }) {
  return {
    '@type': 'Article',
    headline: String(title || '').replace(/\s+[—|]\s+(LIME Signalworks|Keelwise Trading)\s*$/, '').trim(),
    description: String(description || ''),
    url: pageUrl(path),
    mainEntityOfPage: pageUrl(path),
    author: { '@type': 'Organization', name: 'LIME Signalworks LLC', url: SITE_ORIGIN + '/' },
    publisher: { '@type': 'Organization', name: 'LIME Signalworks LLC', url: SITE_ORIGIN + '/' },
  };
}

/** FAQPage structured data from [{ q, a }], where each q and a is visible text on the page. */
export function faqPageJsonLd(items) {
  if (!items || !items.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((x) => ({
      '@type': 'Question',
      name: x.q,
      acceptedAnswer: { '@type': 'Answer', text: x.a },
    })),
  };
}

/** Visible text of an HTML fragment: tags removed, entities decoded, whitespace collapsed. */
export function visibleText(html) {
  return String(html)
    .replace(/<[^>]+>/g, '')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The help page's Questions panels (h3 question, answer paragraphs) as FAQ [{ q, a }].
 * A button-only paragraph (for example the $1 start button) is a link, not answer text,
 * so it is left out; the answer is the visible sentences.
 */
export function helpFaqItems(html) {
  const items = [];
  const re = /<div class="faq-item\b[\s\S]*?<h3>([\s\S]*?)<\/h3>[\s\S]*?<div class="hover-panel__inner">([\s\S]*?)<\/div>/g;
  for (const m of String(html).matchAll(re)) {
    const q = visibleText(m[1]);
    const paras = [...m[2].matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/g)]
      .filter((p) => !/class="btn-row"/.test(p[1]))
      .map((p) => visibleText(p[2]))
      .filter(Boolean);
    if (q && paras.length) items.push({ q, a: paras.join(' ') });
  }
  return items;
}

// Only page titles and title metadata use this separator; body copy is unchanged.
export function normalizePageTitle(value) {
  if (value == null) return value;
  return String(value).replace(/[ \t]*(?:—|–|&mdash;|&ndash;|&#8212;|&#8211;|&#x201[34];)[ \t]*/gi, (match, offset, full) => {
    if (match === '–' && /\d/.test(full[offset - 1] || '') && /\d/.test(full[offset + 1] || '')) return match;
    return ' | ';
  });
}

export function seoHead({ path, title, description, ogType = 'website', ogImage, jsonLd }) {
  const url = pageUrl(path);
  const image = ogImage ? absoluteUrl(ogImage) : defaultOgImage();
  let graph = jsonLd || pageGraph();
  const crumb = breadcrumbJsonLd(path, title);
  if (crumb && Array.isArray(graph['@graph']) && !graph['@graph'].some((n) => n && n['@type'] === 'BreadcrumbList')) {
    graph = { ...graph, '@graph': [...graph['@graph'], crumb] };
  }
  const ld = JSON.stringify(graph)
    .replace(/</g, '\\u003c')
    .replaceAll(WEBSITE_PUBLISHER_MARK, '\\u004cIME Signalworks LLC');
  return `    <link rel="canonical" href="${esc(url)}" />
    <meta property="og:type" content="${esc(ogType)}" />
    <meta property="og:site_name" content="${esc(normalizePageTitle(SITE_NAME))}" />
    <meta property="og:title" content="${esc(normalizePageTitle(title))}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(normalizePageTitle(title))}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${esc(image)}" />
    <script type="application/ld+json">${ld}</script>`;
}

/** Fill {{SEO_HEAD}} (and optionally title/description) on a rendered page. */
export function fillSeoHead(html, opts) {
  if (!html.includes('{{SEO_HEAD}}')) {
    throw new Error('template is missing {{SEO_HEAD}}');
  }
  return html.replaceAll('{{SEO_HEAD}}', seoHead(opts));
}

/**
 * Daily blog posts (2026-11-29): turn a reviewed markdown post into an entry for
 * data/blog.json, and render a post's body to HTML.
 *
 * A post file starts with front matter, then markdown:
 *
 *   ---
 *   title: Why rules beat gut feel
 *   date: 2026-11-30
 *   summary: One or two plain sentences for the blog index and search results.
 *   slug: why-rules-beat-gut-feel
 *   author: LIME Signalworks        (optional; default "LIME Signalworks")
 *   ---
 *   First paragraph...
 *
 * Markdown kept deliberately small: paragraphs, "## " subheadings, "- " or "1. " lists,
 * "> " quotes, **bold**, *italic*, and [links](https://...). No raw HTML: everything is
 * escaped, so a post can never inject markup into the site.
 *
 * In data/blog.json a body is an array of blocks: a string is a paragraph, or
 * { "h2": "..." }, { "ul": [..] }, { "ol": [..] }, { "quote": "..." }.
 * { "faq": [{ "q": "...", "a": "..." }, ...] } renders a short FAQ (added 2026-12-11).
 */

export const DEFAULT_AUTHOR = 'LIME Signalworks';
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/**
 * Customer-facing copy rules (team rules, 2026-11-29). A post that breaks one is refused,
 * never published. Each entry: [pattern, reason].
 */
export const COPY_RULES = [
  [/\btesting\b/i, 'the word "testing"'],
  [/\bbeta\b/i, 'the word "beta"'],
  [/\bin development\b/i, '"in development"'],
  [/\bcoming soon\b/i, '"coming soon"'],
  [/\bnot yet available\b/i, '"not yet available"'],
  [/(?<!\bKW )colou?r[\s-]*weather\b/i, 'Color Weather without the KW name'],
  [/\bweather[\s-]*colou?r\b/i, 'the private indicator name'],
  [/\bguarantee(d|s)?\b/i, 'a guarantee (no profit promises)'],
  [/\brisk[\s-]*free\b/i, '"risk-free" (no profit promises)'],
  [/\b(can'?t|cannot|never) lose\b/i, 'a no-loss claim (no profit promises)'],
  [/\b(sure|certain)[\s-]*(thing|profits?|win)\b/i, 'a sure-win claim (no profit promises)'],
  [/\bpassive income\b/i, '"passive income" (no profit promises)'],
  [/\b(double|triple) your (money|account)\b/i, 'a profit promise'],
  [/\bwill (make|earn) you\b/i, 'a profit promise'],
  [/\bset it and forget it\b/i, '"set it and forget it"'],
  [/\b\d{6,}\b/, 'a long number (possible account number or private detail)'],
  [/[\w.+-]+@(?!(?:limesignalworks|keelwisetrading)\.com\b)[\w-]+\.[\w.]+/i, 'an email address other than the company one'],
];

/** Every copy-rule problem in the text, as readable reasons (empty when clean). */
export function copyProblems(text) {
  const out = [];
  for (const [re, why] of COPY_RULES) {
    const m = String(text).match(re);
    if (m) out.push(`${why}: "${m[0]}"`);
  }
  return out;
}

/** Split "---\nkey: value\n---\nbody" into { meta, body }. Throws on a malformed header. */
export function parseFrontMatter(source) {
  const text = String(source).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error('the post must start with a --- front-matter block (title, date, summary, slug)');
  const meta = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!kv) throw new Error(`front matter line not understood: "${line}"`);
    let v = kv[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    meta[kv[1].toLowerCase()] = v;
  }
  return { meta, body: m[2] };
}

/** Markdown (the small subset above) to body blocks. */
export function markdownToBlocks(md) {
  const blocks = [];
  let para = [];
  let list = null;
  const flushPara = () => {
    if (para.length) blocks.push(para.join(' ').replace(/\s+/g, ' ').trim());
    para = [];
  };
  const flushList = () => {
    if (list) {
      const block = { [list.kind]: list.items };
      // An ordered list that continues from a number other than 1 (a blank line split it) keeps its number.
      if (list.kind === 'ol' && list.start && list.start !== 1) block.start = list.start;
      blocks.push(block);
    }
    list = null;
  };
  let inQuote = false;
  for (const raw of String(md).split('\n')) {
    const line = raw.trimEnd();
    if (!/^>/.test(line)) inQuote = false;
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    let m;
    if ((m = line.match(/^#{1,6}\s+(.+)$/))) {
      flushPara();
      flushList();
      blocks.push({ h2: m[1].trim() });
    } else if ((m = line.match(/^\s*[-*+]\s+(.+)$/)) || (m = line.match(/^\s*\d+[.)]\s+(.+)$/))) {
      flushPara();
      const kind = /^\s*\d/.test(line) ? 'ol' : 'ul';
      if (!list || list.kind !== kind) {
        flushList();
        list = { kind, items: [] };
        if (kind === 'ol') list.start = Number(line.match(/^\s*(\d+)/)[1]);
      }
      list.items.push(m[1].trim());
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      flushPara();
      flushList();
      const prev = blocks[blocks.length - 1];
      if (inQuote && prev && typeof prev === 'object' && 'quote' in prev) prev.quote = `${prev.quote} ${m[1].trim()}`.trim();
      else blocks.push({ quote: m[1].trim() });
      inQuote = true;
      continue;
    } else if (list && /^\s{2,}\S/.test(raw)) {
      list.items[list.items.length - 1] += ` ${line.trim()}`;
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara();
  flushList();
  return blocks.filter((b) => (typeof b === 'string' ? b.length : true));
}

/** Plain text of a body, for copy checks and word counts. */
export function blocksText(blocks) {
  return blocks
    .map((b) => (typeof b === 'string' ? b : b.h2 || b.quote || b.alt || (b.faq ? b.faq.map((x) => `${x.q} ${x.a}`).join(' ') : (b.ul || b.ol || []).join(' '))))
    .join('\n');
}

const NEW_WINDOW = ' target="_blank" rel="noopener noreferrer"';
const SAFE_URL = /^(https:\/\/|http:\/\/|\/|mailto:)/i;

/** Inline markdown on already-escaped text: links, bold, italic. */
export function inline(text) {
  let s = esc(text);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label, url) => {
    const href = url.replaceAll('&amp;', '&');
    if (!SAFE_URL.test(href)) return label;
    const own = href.startsWith('/') || href.startsWith('mailto:');
    return `<a href="${esc(href)}"${own ? '' : NEW_WINDOW}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/(^|[^\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
  return s;
}

/** Body blocks to HTML, one block per line, with the given indent. */
export function renderBody(blocks, indent = '                ') {
  return blocks
    .map((b) => {
      if (typeof b === 'string') return `<p>${inline(b)}</p>`;
      if (b.img) return `<figure class="blog-post__figure"><img src="${esc(b.img)}" alt="${esc(b.alt || '')}" loading="eager" style="display:block;width:100%;height:auto;border-radius:12px;margin:1.25rem 0;border:1px solid rgba(255,255,255,0.12);" /></figure>`;
      if (b.h2) return `<h2 class="blog-post__subhead">${inline(b.h2)}</h2>`;
      if (b.quote) return `<blockquote class="blog-post__quote"><p>${inline(b.quote)}</p></blockquote>`;
      if (b.faq)
        return `<dl class="blog-post__faq" data-blog-faq>${b.faq
          .map((x) => `<dt class="blog-post__faq-q">${inline(x.q)}</dt><dd class="blog-post__faq-a"><p>${inline(x.a)}</p></dd>`)
          .join('')}</dl>`;
      const kind = b.ul ? 'ul' : 'ol';
      const startAttr = kind === 'ol' && Number.isInteger(b.start) && b.start > 1 ? ` start="${b.start}"` : '';
      return `<${kind} class="blog-post__list"${startAttr}>${(b[kind] || []).map((i) => `<li>${inline(i)}</li>`).join('')}</${kind}>`;
    })
    .join(`\n${indent}`);
}

/**
 * A markdown post file to a data/blog.json entry. Throws with every problem found
 * (missing fields, bad slug or date, copy-rule breaks) so nothing half-checked publishes.
 */
export function postFromMarkdown(source, { fileName = 'post.md' } = {}) {
  const { meta, body } = parseFrontMatter(source);
  const problems = [];
  for (const k of ['title', 'date', 'summary', 'slug']) if (!meta[k]) problems.push(`missing "${k}" in the front matter`);
  if (meta.slug && !SLUG_RE.test(meta.slug)) problems.push(`slug "${meta.slug}" must be lowercase words joined by hyphens`);
  if (meta.slug && meta.slug.length > 80) problems.push('slug is longer than 80 characters');
  if (meta.date && (!DATE_RE.test(meta.date) || Number.isNaN(Date.parse(`${meta.date}T12:00:00Z`))))
    problems.push(`date "${meta.date}" must be YYYY-MM-DD`);
  if (meta.title && meta.title.length > 140) problems.push('title is longer than 140 characters');
  if (meta.summary && meta.summary.length > 320) problems.push('summary is longer than 320 characters');
  const blocks = markdownToBlocks(body);
  if (!blocks.length) problems.push('the post has no body text');
  const all = [meta.title, meta.summary, blocksText(blocks)].join('\n');
  for (const p of copyProblems(all)) problems.push(`copy rule: ${p}`);
  if (/<\/?[a-z][^>]*>/i.test(body)) problems.push('raw HTML is not allowed in a post');
  if (problems.length) {
    const err = new Error(`${fileName}: ${problems.join('; ')}`);
    err.problems = problems;
    throw err;
  }
  return {
    id: meta.slug,
    date: meta.date,
    title: meta.title,
    author: meta.author || DEFAULT_AUTHOR,
    summary: meta.summary,
    url: `/blog/${meta.slug}/`,
    pinned: false,
    page: true,
    body: blocks,
  };
}

/** Insert a post into the list: pinned posts first (as they were), then newest date first. */
export function insertPost(posts, post) {
  if (posts.some((p) => p.id === post.id)) throw new Error(`a post with slug "${post.id}" is already published`);
  const pinned = posts.filter((p) => p.pinned);
  const rest = [...posts.filter((p) => !p.pinned), post];
  rest.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return [...pinned, ...rest];
}

/** The first line of a review file decides: APPROVED, CHANGES NEEDED, or unknown. */
export function reviewVerdict(text) {
  const first = String(text).replace(/^\uFEFF/, '').split(/\r?\n/).find((l) => l.trim()) || '';
  const word = first.replace(/[#*_`>\s:.!-]+/g, ' ').trim().toUpperCase();
  if (/^APPROVED\b/.test(word)) return 'APPROVED';
  if (word.startsWith('CHANGES NEEDED')) return 'CHANGES NEEDED';
  return 'UNKNOWN';
}

/** FAQ blocks of a post body, as FAQPage JSON-LD whose questions and answers are the visible text. */
export function faqJsonLd(blocks) {
  const items = (blocks || []).flatMap((b) => (b && Array.isArray(b.faq) ? b.faq : []));
  if (!items.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((x) => ({
      '@type': 'Question',
      name: x.q,
      acceptedAnswer: { '@type': 'Answer', text: x.a },
    })),
  };
}

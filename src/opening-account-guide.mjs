import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Public operator guide at /guides/opening-your-account/.
 * Built from data/guides/opening-your-account.md (imported from Gump's
 * approved markdown). The INTERNAL sources section is dropped, and the
 * unpublished weekly-sign-in guide is never linked.
 */

export const GUIDE_FILE = 'guides/opening-your-account/index.html';
export const GUIDE_PATH = '/guides/opening-your-account/';
export const GUIDE_TITLE = 'Schwab or tastytrade Account: Steps and How Long It Takes';
export const GUIDE_H1 = 'How to Open a Schwab or tastytrade Brokerage Account, Step by Step';
export const GUIDE_DESCRIPTION =
  'How long it takes, what to have ready, and each step in plain words for opening your own Schwab or tastytrade account. Open it in your own name.';
export const WEEKLY_SIGNIN_PLAIN =
  "We'll show you the weekly sign-in when the Keelwise Trading server is set up on your computer.";

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const NEW_WINDOW = ' target="_blank" rel="noopener noreferrer"';
const SAFE_URL = /^(https:\/\/|http:\/\/|\/|mailto:)/i;

/** Inline markdown on already-escaped text: links, bold. */
export function inline(text) {
  let s = esc(text);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label, url) => {
    const href = url.replaceAll('&amp;', '&');
    if (!SAFE_URL.test(href)) return label;
    const own = href.startsWith('/') || href.startsWith('mailto:');
    return `<a href="${esc(href)}"${own ? '' : NEW_WINDOW}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return s;
}

/**
 * Cut the INTERNAL sources block and turn the unpublished weekly-sign-in
 * markdown link into plain text. Throws if either step did not work.
 */
export function publicGuideMarkdown(source) {
  const text = String(source).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const cutAt = text.indexOf('<!-- INTERNAL');
  if (cutAt < 0) throw new Error('guide source is missing the INTERNAL cut line');
  let pub = text.slice(0, cutAt).trimEnd() + '\n';
  const replaced = pub.replace(
    /See \[Your 2-minute weekly sign-in\]\([^)]*weekly-sign-in[^)]*\)\./g,
    WEEKLY_SIGNIN_PLAIN,
  );
  if (replaced === pub && /weekly-sign-in/i.test(pub)) {
    throw new Error('could not replace the weekly-sign-in link with plain text');
  }
  pub = replaced;
  if (/weekly-sign-in/i.test(pub)) {
    throw new Error('guide still mentions weekly-sign-in after the public transform');
  }
  if (/Sources checked\s*\(internal\)/i.test(pub) || /<!-- INTERNAL/.test(pub)) {
    throw new Error('internal sources section was not stripped');
  }
  // The source puts a rule above the INTERNAL comment; don't leave a trailing <hr> on the page.
  pub = pub.replace(/(?:\n---+)+\n*$/, '\n');
  return pub;
}

/**
 * Markdown (headings, hr, paragraphs, lists, including one level of nest) to
 * HTML blocks. Heading level is preserved (# h1, ## h2, ### h3).
 */
export function markdownToHtml(md) {
  const lines = String(md).split('\n');
  const blocks = [];
  let para = [];
  let list = null;

  const flushPara = () => {
    if (para.length) blocks.push(`<p>${inline(para.join(' ').replace(/\s+/g, ' ').trim())}</p>`);
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const close = (node) => {
      const tag = node.kind;
      const items = node.items
        .map((item) => {
          const nested = item.children ? close(item.children) : '';
          return `<li>${inline(item.text)}${nested}</li>`;
        })
        .join('');
      return `<${tag}>${items}</${tag}>`;
    };
    blocks.push(close(list));
    list = null;
  };

  const startList = (kind, text) => {
    flushPara();
    if (!list || list.kind !== kind) {
      flushList();
      list = { kind, items: [] };
    }
    list.items.push({ text, children: null });
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      flushList();
      continue;
    }
    let m;
    if (/^---+$/.test(trimmed)) {
      flushPara();
      flushList();
      blocks.push('<hr />');
      continue;
    }
    if ((m = trimmed.match(/^(#{1,3})\s+(.+)$/))) {
      flushPara();
      flushList();
      const level = m[1].length;
      const tag = `h${level}`;
      const cls = level === 1 ? ' id="page-title"' : '';
      blocks.push(`<${tag}${cls}>${inline(m[2].trim())}</${tag}>`);
      continue;
    }
    if ((m = raw.match(/^(\s*)(\d+[.)]\s+|[-*+]\s+)(.*)$/))) {
      const indent = m[1].length;
      const kind = /^\d/.test(m[2].trim()) ? 'ol' : 'ul';
      const text = m[3].trim();
      if (indent >= 2 && list && list.items.length) {
        const parent = list.items[list.items.length - 1];
        if (!parent.children || parent.children.kind !== kind) {
          parent.children = { kind, items: [] };
        }
        parent.children.items.push({ text, children: null });
        continue;
      }
      startList(kind, text);
      continue;
    }
    if (list && /^\s{2,}\S/.test(raw)) {
      const last = list.items[list.items.length - 1];
      last.text = `${last.text} ${trimmed}`;
      continue;
    }
    flushList();
    para.push(trimmed);
  }
  flushPara();
  flushList();
  return blocks.join('\n            ');
}

export function loadPublicGuideMarkdown(root) {
  const source = readFileSync(path.join(root, 'data', 'guides', 'opening-your-account.md'), 'utf8');
  return publicGuideMarkdown(source);
}

export function renderOpeningAccountGuide(root) {
  const md = loadPublicGuideMarkdown(root);
  const body = markdownToHtml(md);
  if (!body.includes(`<h1 id="page-title">${esc(GUIDE_H1)}</h1>`)) {
    throw new Error('guide is missing the expected h1');
  }
  if (/@limesignalworks\.com/i.test(body)) {
    throw new Error('guide must not include a LIME email address');
  }
  if (/weekly-sign-in/i.test(body)) {
    throw new Error('guide must not link the unpublished weekly sign-in page');
  }
  if (/Sources checked|INTERNAL —/i.test(body)) {
    throw new Error('guide must not include the internal sources section');
  }
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-guide="opening-your-account">
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">LIME Signalworks</p>
          </div>
          <div class="prose">
            ${body}
          </div>
        </div>
      </section>
`;
}

/**
 * 2026-12-14 (Forrest, Search Console fixes): FAQPage for the account guide. Each answer is
 * the visible text on the page: the "How long does it take" section, and the "Questions"
 * section at the end.
 */
export const GUIDE_FAQ = [
  {
    q: 'How long does it take to open a Schwab account?',
    a: "The Schwab application takes about 10 minutes, and most accounts are approved within minutes. Many electronic deposits can be used the same day. A bank transfer (MoneyLink) may take up to three business days, and a hold up to five. That's normal.",
  },
  {
    q: 'What do I need to open a Schwab account?',
    a: "Your full name, home address and Social Security number. A government ID, such as a driver's license. A little about your work (or that you are retired). The login for the bank account you'll use to move money.",
  },
];

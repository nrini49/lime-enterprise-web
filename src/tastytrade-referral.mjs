/**
 * tastytrade referral links (Noal, 2026-12-14): every visible "tastytrade" in the page
 * body links to Noal's tastytrade referral welcome page, and each page that gets a link
 * carries one short referral note at the end of the block holding its first link.
 *
 * Left alone: <title> and <meta> (head), JSON-LD and other scripts/styles, comments,
 * attributes (alt text, etc.), headings (h1-h6), text already inside a link, and the
 * email address accounts@tastytrade.com.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const REFERRAL_URL = 'https://tastytrade.com/welcome/?referralCode=494TXZGXP5';
export const REFERRAL_NOTE = 'LIME may earn a referral reward.';
const LINK_OPEN = `<a href="${REFERRAL_URL}" target="_blank" rel="sponsored noopener">`;
const NOTE_HTML = ` <small class="referral-note" data-referral-note>${REFERRAL_NOTE}</small>`;
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const SKIP = new Set(['head', 'script', 'style', 'textarea', 'title', 'svg', 'noscript', 'template', 'a', 'button', 'select', 'option', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const BLOCKS = new Set(['p', 'li', 'dd', 'dt', 'td', 'th', 'figcaption', 'blockquote']);

function linkText(text) {
  let n = 0;
  const out = text.replace(/tastytrade/gi, (m, offset, s) => {
    const before = s.slice(Math.max(0, offset - 1), offset);
    const after = s.slice(offset + m.length, offset + m.length + 4);
    if (before === '@' || /^\.com/i.test(after)) return m; // email address
    n += 1;
    return `${LINK_OPEN}${m}</a>`;
  });
  return { out, n };
}

export function addReferralLinks(html) {
  if (html.includes('data-referral-note')) return { html, links: 0, notePlaced: true };
  const tokens = html.split(/(<!--[\s\S]*?-->|<[^>]+>)/);
  const stack = [];
  const pieces = [];
  let links = 0;
  let blockDepth = -1; // stack depth of the block holding the first new link
  let notePlaced = false;
  for (const t of tokens) {
    if (!t || t.startsWith('<!--') || t.startsWith('<!')) { pieces.push(t); continue; }
    if (t.startsWith('</')) {
      const tag = /^<\/\s*([a-zA-Z0-9]+)/.exec(t)[1].toLowerCase();
      let k = stack.length - 1;
      while (k >= 0 && stack[k] !== tag) k--;
      if (k >= 0) {
        if (blockDepth >= 0 && !notePlaced && k <= blockDepth) {
          pieces.push(NOTE_HTML);
          notePlaced = true;
        }
        stack.length = k;
      }
      pieces.push(t);
      continue;
    }
    if (t.startsWith('<')) {
      const s = /^<\s*([a-zA-Z0-9]+)/.exec(t);
      if (s && !t.endsWith('/>') && !VOID.has(s[1].toLowerCase())) stack.push(s[1].toLowerCase());
      pieces.push(t);
      continue;
    }
    const inBody = stack.includes('body');
    const blocked = stack.some((x) => SKIP.has(x));
    if (inBody && !blocked && /tastytrade/i.test(t)) {
      const { out, n } = linkText(t);
      if (n && links === 0) {
        for (let k = stack.length - 1; k >= 0; k--) {
          if (BLOCKS.has(stack[k])) { blockDepth = k; break; }
        }
      }
      links += n;
      pieces.push(out);
    } else pieces.push(t);
  }
  return { html: pieces.join(''), links, notePlaced };
}

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (['node_modules', 'src', 'tests', 'scripts', 'data', 'docs'].includes(e.name) || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

export async function applyReferralLinks(root) {
  const report = [];
  for (const f of await htmlFiles(root)) {
    const before = await readFile(f, 'utf8');
    const r = addReferralLinks(before);
    if (r.links) {
      await writeFile(f, r.html, 'utf8');
      report.push(`${path.relative(root, f)}: ${r.links} link(s)${r.notePlaced ? '' : ' NOTE NOT PLACED'}`);
    }
  }
  return report;
}

if (process.argv[1] && process.argv[1].endsWith('tastytrade-referral.mjs') && process.argv[2]) {
  for (const line of await applyReferralLinks(process.argv[2])) console.log(line);
}

/**
 * Tiny copy format for short, skimmable blocks (2026-12-03).
 * A string is one paragraph. An array is a run of lines: a line that starts with "- "
 * is a bullet, and neighbouring bullets share one list; any other line is a paragraph.
 * A "**bold** rest" line start becomes <strong>bold</strong> rest.
 */
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const inline = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

export function renderBlocks(value, { pClass = '', indent = '            ' } = {}) {
  const lines = Array.isArray(value) ? value : [value];
  const out = [];
  let items = [];
  const cls = pClass ? ` class="${pClass}"` : '';
  const flush = () => {
    if (items.length) out.push(`<ul${cls}>\n${indent}${items.map((t) => `  <li>${inline(t)}</li>`).join(`\n${indent}`)}\n${indent}</ul>`);
    items = [];
  };
  for (const line of lines) {
    if (typeof line === 'string' && line.startsWith('- ')) items.push(line.slice(2));
    else {
      flush();
      out.push(`<p${cls}>${inline(line)}</p>`);
    }
  }
  flush();
  return out.join(`\n${indent}`);
}

/** The visible text of a copy value, for tests and word counts. */
export function blocksText(value) {
  return (Array.isArray(value) ? value : [value]).map((l) => String(l).replace(/^- /, '')).join(' ');
}

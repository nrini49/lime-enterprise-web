/**
 * Public Rosie download at /try-keelwise-trading/ and help at /help/.
 * Not in the main menu. Both carry the installer and a prominent setup-help
 * callout (own Schwab or tastytrade connection; contact link
 * "Help me set up the Keelwise Trading server"). Practice mode is the approved wording.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { ROSIE_INSTALLER_HREF, SETUP_HELP_HREF, SETUP_HELP_SUBJECT } from '../src/rosie-installer.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const installerUrl =
  'https://www.limesignalworks.com/downloads/rosie/fde8374977a2f6fbbad2bbb871cfe023/KeelwiseTrading-Server-Setup-sc-2c72a3d-d2d9f10-protected.zip';
const pages = [
  { file: 'try-keelwise-trading/index.html', heading: 'Try the Keelwise Trading server on your computer', marker: '[data-try-rosie]' },
  { file: 'help/index.html', heading: 'Help with the Keelwise Trading server', marker: '[data-rosie-help]' },
];
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const load = (file) => cheerio.load(readFileSync(path.join(root, file), 'utf8'));
const visible = (file) => {
  const html = readFileSync(path.join(root, file), 'utf8');
  const clone = cheerio.load(html);
  clone('script, style, .sr-only').remove();
  return norm(clone('body').text());
};

test('try-keelwise-trading and help: built, indexable, and not in the main menu', () => {
  for (const p of pages) {
    assert.ok(existsSync(path.join(root, p.file)), `${p.file} exists`);
    const $ = load(p.file);
    assert.equal($(p.marker).length, 1, `${p.file} has its page marker`);
    assert.equal($('meta[name="robots"]').attr('content'), 'index, follow');
    assert.equal($('h1').length, 1);
    assert.equal(norm($('h1').text()), p.heading);
    const labels = $('.masthead__nav a')
      .map((_, el) => norm($(el).text()))
      .get();
    assert.deepEqual(labels, ['Home', 'How the Keelwise Trading server works', 'Indicators', 'Products', 'Harbor Now', 'Blog', 'Crew']);
    assert.equal($('.masthead__nav a[aria-current]').length, 0);
    assert.equal($('.masthead__nav a[href*="try-keelwise-trading"]').length, 0);
    assert.equal($('.masthead__nav a[href*="/help"]').length, 0);
    assert.equal($('form, input, textarea, select').filter((_, el) => $(el).closest('[data-contact]').length === 0).length, 0);
    assert.equal($('[data-contact-form]').length, 1);
  }
});

test('try-keelwise-trading and help: installer sits with a prominent setup-help callout', () => {
  assert.equal(ROSIE_INSTALLER_HREF, installerUrl);
  assert.equal(SETUP_HELP_SUBJECT, 'Help me set up the Keelwise Trading server');
  assert.equal(SETUP_HELP_HREF, '/#contact');
  for (const p of pages) {
    const $ = load(p.file);
    const download = $(`${p.marker} [data-installer="download"]`);
    assert.equal(download.length, 1, `${p.file} has one installer button`);
    assert.equal(download.attr('href'), installerUrl);
    assert.equal(norm(download.text()), 'Download the Keelwise Trading server installer');
    assert.equal(download.attr('target'), '_blank');
    assert.match(String(download.attr('rel') || ''), /noopener/);

    const help = $(`${p.marker} [data-setup-help]`);
    assert.equal(help.length, 1, `${p.file} has one setup-help callout`);
    // The callout is the next notable block after the download button.
    const buttonParent = download.closest('p.btn-row');
    assert.equal(buttonParent.next().is(help), true, `${p.file}: setup help sits directly under the download button`);

    const text = norm(help.text());
    assert.match(text, /Setup needs your own Schwab or tastytrade connection/);
    assert.match(text, /We’ll help you set it up/);
    assert.match(text, /harborcrew@limesignalworks\.com/);
    const mails = help.find('[data-setup-help-mail]');
    assert.ok(mails.length >= 1, `${p.file} has a setup-help contact link`);
    mails.each((_, el) => {
      const href = $(el).attr('href');
      assert.equal(href, SETUP_HELP_HREF, `${p.file} setup help goes to /#contact`);
      assert.equal($(el).attr('target') || null, null);
    });
  }
});

test('try-keelwise-trading and help: practice mode, $1 first month, no free-trial or paper wording', () => {
  for (const p of pages) {
    const text = visible(p.file);
    assert.match(text, /practice mode/);
    assert.match(text, /real-money orders (begin|only start) when you turn them on/i);
    assert.match(text, /your first month is \$1/i);
    assert.match(text, /\$183\.33/);
    assert.doesNotMatch(text, /free month|free trial|Try me free/i);
    assert.doesNotMatch(text, /\bpaper\b|\bbeta\b|\btesting\b|coming soon|not yet available/i);
  }
  const helpText = visible('help/index.html');
  assert.match(helpText, /START HERE/);
  assert.match(helpText, /This PC/);
  const tryHtml = load('try-keelwise-trading/index.html');
  assert.equal(tryHtml('a[href="/help/"]').length >= 1, true, 'try-keelwise-trading links to help');
});

test('footer: Help and Download Rosie sit beside the legal links, on every menu page', () => {
  for (const file of ['index.html', 'how-keelwise-trading-works/index.html', 'try-keelwise-trading/index.html', 'help/index.html', 'crew/index.html']) {
    const $ = load(file);
    const nav = $('footer .foot__support');
    assert.equal(nav.length, 1, `${file} has one support footer nav`);
    assert.equal(nav.attr('aria-label'), 'Help');
    const links = nav.find('a').toArray().map((el) => [
      norm($(el).text()),
      $(el).attr('href'),
      $(el).attr('target') || null,
    ]);
    assert.deepEqual(
      links,
      [
        ['Help', '/help/', null],
        ['Download the Keelwise Trading server', '/try-keelwise-trading/', null],
        ['Crew', '/crew/', null],
        ['Harbor Crew', '/harbor-crew/', null],
      ],
      `${file} footer support links`,
    );
  }
});

test('help: One computer per Schwab login sits near the setup questions, with the approved wording', () => {
  const $ = load('help/index.html');
  const section = $('[data-rosie-help] #schwab-login');
  assert.equal(section.length, 1);
  assert.equal(norm(section.find('h2').text()), 'One computer per Schwab login');
  const items = section.find('ul li').toArray().map((el) => norm($(el).text()));
  assert.deepEqual(items, [
    'One Schwab login per person, on one computer. The same login on a second computer replaces the first, which shows “Sign in needed.”',
    'Several accounts under one login run together on that computer, all in TRADING IN. The Keelwise Trading server can trade two at once.',
    'Someone else? Their own login, ideally on their own computer.',
  ]);
  const ids = $('[data-rosie-help] .section__head[id]').toArray().map((el) => $(el).attr('id'));
  assert.match(norm($('[data-rosie-help] #install').text()), /set up Schwab or tastytrade/);
  assert.deepEqual(ids, ['download', 'install', 'pc-code', 'schwab-login', 'faq']);
  const faq = $('[data-rosie-help] #faq');
  // 2026-12-07: each question is a hover panel; the answer paragraphs sit in the panel body.
  const tasty = faq.find('.faq-item').filter((_, el) => $(el).find('.hover-panel__heading h3').text().trim() === 'Prefer tastytrade?');
  assert.equal(tasty.length, 1);
  assert.equal(
    tasty.find('.hover-panel__body p').eq(0).text().trim(),
    'Opening a tastytrade account is simple, and tastytrade moves your account over for you. The Keelwise Trading server works with tastytrade too.',
  );
  assert.equal(
    tasty.find('.hover-panel__body p').eq(1).text().trim(),
    "The move usually takes about a week, and trading pauses until it's done. It's best to close any open options first.",
  );
  const faqItems = faq.find('.faq-questions > .faq-item');
  assert.equal(faqItems.length, 5);
  assert.deepEqual(
    faqItems.toArray().map((el) => $(el).find('h3').first().text().trim()),
    ['New to Schwab or tastytrade?', 'Prefer tastytrade?', 'Curious about currencies?', 'How do I buy the Keelwise Trading server?', 'LIME indicators?'],
  );
  if (5 >= 5) {
    assert.equal(faqItems.eq(2).find('h3').text().trim(), 'Curious about currencies?');
  }
  assert.doesNotMatch(visible('help/index.html'), /\bpaper\b|\bbeta\b|\btesting\b/);
});

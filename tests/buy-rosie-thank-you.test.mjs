/**
 * Rosie thank-you page at /buy-keelwise-trading/thank-you/.
 * Not in the menu. noindex until (and after) it is used as a payment redirect.
 * Installer href is the hosted customer zip Bubba posted.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { ROSIE_INSTALLER_HREF } from '../src/buy-rosie-thank-you.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'buy-keelwise-trading/thank-you/index.html');
const html = readFileSync(file, 'utf8');
const $ = cheerio.load(html);
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const visible = () => {
  const clone = cheerio.load(html);
  clone('script, style, .sr-only').remove();
  return norm(clone('body').text());
};

test('buy-rosie thank-you: built, noindex, and not in the main menu', () => {
  assert.ok(existsSync(file));
  assert.equal($('meta[name="robots"]').attr('content'), 'noindex, nofollow');
  assert.equal($('h1').length, 1);
  assert.equal(norm($('h1').text()), 'You’re in. Here is how to install the Keelwise Trading server.');
  const labels = $('.masthead__nav a')
    .map((_, el) => norm($(el).text()))
    .get();
  assert.deepEqual(labels, ['Home', 'How the Keelwise Trading server works', 'Indicators', 'Products', 'Harbor Now', 'Blog', 'Crew']);
  assert.equal($('.masthead__nav a[aria-current]').length, 0);
  assert.equal($('.masthead__nav a[href*="thank-you"]').length, 0);
  const home = cheerio.load(readFileSync(path.join(root, 'index.html'), 'utf8'));
  const how = cheerio.load(readFileSync(path.join(root, 'how-keelwise-trading-works/index.html'), 'utf8'));
  assert.equal(home('a[href*="/buy-keelwise-trading/thank-you"]').length, 0);
  assert.equal(how('a[href*="/buy-keelwise-trading/thank-you"]').length, 0);
});

test('buy-rosie thank-you: first month is $1, practice mode, no free trial wording', () => {
  const text = visible();
  assert.match(text, /Thank you/);
  assert.match(text, /your first month is \$1/i);
  assert.match(text, /practice mode/);
  assert.match(text, /\$183\.33/);
  assert.match(text, /If you paid in full, we will email that license the same day we have your PC code/);
  assert.match(text, /After your first \$183\.33 payment, we will email a signed license the same day/i);
  assert.match(text, /real-money orders (begin|only start) when you turn them on/i);
  assert.doesNotMatch(text, /free month|free trial|Try me free/i);
  assert.doesNotMatch(text, /\bpaper\b|\bbeta\b|\btesting\b|coming soon|not yet available/i);
});

test('buy-rosie thank-you: installer uses the hosted zip URL, and the PC-code button goes to /#contact', () => {
  const installerUrl =
    'https://www.limesignalworks.com/downloads/rosie/fde8374977a2f6fbbad2bbb871cfe023/KeelwiseTrading-Server-Setup-sc-2c72a3d-d2d9f10-protected.zip';
  assert.equal(ROSIE_INSTALLER_HREF, installerUrl);
  const download = $('[data-installer="download"]');
  assert.equal(download.length, 1);
  assert.equal(download.attr('href'), installerUrl);
  assert.equal(norm(download.text()), 'Download the Keelwise Trading server installer');
  assert.equal(download.attr('target'), '_blank');
  assert.match(String(download.attr('rel') || ''), /noopener/);
  const mail = $('[data-pc-code-mail]');
  assert.equal(mail.length, 1);
  assert.equal(mail.attr('href'), '/#contact');
  assert.equal(norm(mail.text()), 'Send us your PC code');
  assert.equal(mail.attr('target') || null, null);
  assert.match(visible(), /START HERE/);
  assert.match(visible(), /This PC/);
  assert.equal($('form, input, textarea, select').filter((_, el) => $(el).closest('[data-contact]').length === 0).length, 0);
  assert.equal($('[data-contact-form]').length, 1);
});

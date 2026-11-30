/**
 * Footer contact form and Pay-button pre-fill: pack, plan, and an optional
 * TradingView username, with buttons linking to /?pack=&plan=#contact.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import {
  INDICATOR_CHECKOUT,
  checkoutHref,
  contactPrefillHref,
  CONTACT_PREFILL,
} from '../src/indicator-checkout.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');
const load = (rel) => cheerio.load(read(rel));
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

function formOf(page) {
  const $ = load(page);
  const form = $('[data-contact-form]');
  assert.equal(form.length, 1, `${page} has one contact form`);
  return { $, form };
}

test('contact form: homepage and /indicators/ share the same footer fields', () => {
  for (const page of ['index.html', 'indicators/index.html', 'privacy/index.html']) {
    const { $, form } = formOf(page);
    assert.equal(form.attr('action'), '/contact-api/index.php');
    assert.equal((form.attr('method') || 'get').toLowerCase(), 'post');
    assert.equal(form.find('input[name="name"]').length, 1);
    assert.equal(form.find('input[name="email"]').attr('type'), 'email');
    assert.equal(form.find('select[name="pack"]').length, 1);
    assert.equal(form.find('select[name="plan"]').length, 1);
    assert.equal(form.find('input[name="tradingview"]').length, 1);
    assert.equal(form.find('textarea[name="message"]').length, 1);
    assert.equal(form.find('input[name="website"]').length, 1);
    assert.match(norm(form.find('label[for="contact-tradingview"]').text()), /TradingView username/);
    assert.match(norm(form.find('label[for="contact-tradingview"]').text()), /optional/);
    assert.equal($('script[src="/assets/js/contact-form.js"]').length, 1);
    assert.doesNotMatch(norm($('body').text()), /\bseven\b/i);
  }
});

test('contact form: pack and plan options include all three packs', () => {
  const $ = load('index.html');
  const packValues = $('[data-contact-form] select[name="pack"] option')
    .toArray()
    .map((el) => $(el).attr('value'));
  const packLabels = $('[data-contact-form] select[name="pack"] option')
    .toArray()
    .map((el) => norm($(el).text()));
  assert.deepEqual(packValues, ['', 'sniper', 'weather', 'harbor', 'rosie', 'question']);
  assert.ok(packLabels.includes('Sniper Pack'));
  assert.ok(packLabels.includes('Weather Pack'));
  assert.ok(packLabels.includes('The Harbor Set'));
  assert.ok(packLabels.includes('Rosie'));
  assert.ok(packLabels.includes('A question'));
  const planValues = $('[data-contact-form] select[name="plan"] option')
    .toArray()
    .map((el) => $(el).attr('value'));
  assert.deepEqual(planValues, ['', 'monthly', 'yearly']);
});

test('contact form: Pay buttons pre-fill pack and plan, and stay in the same window', () => {
  const $ = load('indicators/index.html');
  const monthly = $('[data-checkout="monthly"]');
  const yearly = $('[data-checkout="yearly"]');
  assert.equal(monthly.attr('href'), '/?pack=sniper&plan=monthly#contact');
  assert.equal(yearly.attr('href'), '/?pack=sniper&plan=yearly#contact');
  assert.equal($('[data-checkout="weather-monthly"]').attr('href'), '/?pack=weather&plan=monthly#contact');
  assert.equal($('[data-checkout="weather-yearly"]').attr('href'), '/?pack=weather&plan=yearly#contact');
  assert.equal($('[data-checkout="harbor-monthly"]').attr('href'), '/?pack=harbor&plan=monthly#contact');
  assert.equal($('[data-checkout="harbor-yearly"]').attr('href'), '/?pack=harbor&plan=yearly#contact');
  assert.equal(monthly.attr('target') || null, null);
  assert.equal(yearly.attr('target') || null, null);
  assert.deepEqual(CONTACT_PREFILL.monthly, { pack: 'sniper', plan: 'monthly' });
  assert.deepEqual(CONTACT_PREFILL.yearly, { pack: 'sniper', plan: 'yearly' });
  assert.equal(contactPrefillHref('monthly'), '/?pack=sniper&plan=monthly#contact');
  assert.equal(checkoutHref(INDICATOR_CHECKOUT.monthly, 'monthly'), '/?pack=sniper&plan=monthly#contact');
  assert.equal(checkoutHref('https://example.com/pay', 'monthly'), 'https://example.com/pay');
});

test('contact form: the script reads pack and plan from the query, and talks only to this site', () => {
  const js = read('assets/js/contact-form.js');
  assert.ok(js.includes("params.get('pack')"));
  assert.ok(js.includes("params.get('plan')"));
  assert.ok(js.includes("'/contact-api/index.php'"));
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(js), 'no HTML injection paths');
  const withoutComments = js.replace(/^\s*\*.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/https?:\/\//.test(withoutComments), 'no outside address in code');
});

test('contact form: the endpoint folder is packaged and its data is not served', () => {
  assert.ok(existsSync(path.join(root, 'contact-api/index.php')));
  assert.match(read('contact-api/.htaccess'), /Require all denied/);
  assert.match(read('contact-api/data/.htaccess'), /Require all denied/);
  assert.match(read('.gitignore'), /^contact-api\/data\/\*$/m);
});

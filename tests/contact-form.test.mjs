/**
 * Footer contact form and Pay-button pre-fill: topic (pack) and an optional
 * TradingView username. Pay buttons may still carry /?pack=&plan=#contact;
 * only pack is applied, because the Plan field is gone.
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
    assert.equal(norm($('#contact .contact__title').first().text()), 'Contact the Harbor Team Today!');
    assert.equal(form.attr('action'), '/contact-api/index.php');
    assert.equal((form.attr('method') || 'get').toLowerCase(), 'post');
    assert.equal(form.find('input[name="name"]').length, 1);
    assert.equal(form.find('input[name="email"]').attr('type'), 'email');
    assert.equal(form.find('select[name="pack"]').length, 1);
    assert.equal(norm(form.find('label[for="contact-pack"]').text()), 'Topic');
    assert.equal(form.find('select[name="plan"]').length, 0);
    assert.equal(form.find('#contact-plan').length, 0);
    assert.equal(form.find('input[name="tradingview"]').length, 1);
    assert.equal(form.find('textarea[name="message"]').length, 1);
    assert.equal(form.find('input[name="website"]').length, 1);
    assert.match(norm(form.find('label[for="contact-tradingview"]').text()), /TradingView username/);
    assert.match(norm(form.find('label[for="contact-tradingview"]').text()), /optional/);
    assert.equal($('script[src="/assets/js/contact-form.js"]').length, 1);
    assert.doesNotMatch(norm($('body').text()), /\bseven\b/i);
  }
});

test('contact form: topic options show current products, and there is no Plan field', () => {
  const $ = load('index.html');
  const packValues = $('[data-contact-form] select[name="pack"] option')
    .toArray()
    .map((el) => $(el).attr('value'));
  const packLabels = $('[data-contact-form] select[name="pack"] option')
    .toArray()
    .map((el) => norm($(el).text()));
  assert.deepEqual(packValues, ['', 'lime-harbor-master', 'rosie', 'question']);
  assert.ok(packLabels.includes('LIME Harbor Master'));
  assert.deepEqual(packLabels, ['Please choose', 'LIME Harbor Master', 'The Keelwise Trading server', 'A question']);
  assert.ok(!packLabels.includes('Sniper Pack'));
  assert.ok(!packLabels.includes('Weather Pack'));
  assert.ok(!packLabels.includes('The Harbor Set'));
  assert.ok(packLabels.includes('The Keelwise Trading server'));
  assert.ok(packLabels.includes('A question'));
  assert.equal($('[data-contact-form] select[name="plan"]').length, 0);
});

test('contact form: Pay buttons open the live Stripe links in a new window; the prefill fallback still works for empty links', () => {
  const $ = load('indicators/index.html');
  const lightMonthly = $('[data-checkout="light-monthly"]');
  const lightYearly = $('[data-checkout="light-yearly"]');
  assert.equal(lightMonthly.attr('href'), 'https://buy.stripe.com/6oU3cw7Bl1mo7Ywaqp6Ri04');
  assert.equal(lightYearly.attr('href'), 'https://buy.stripe.com/3cI00kcVFghi7YwgON6Ri05');
  assert.equal($('[data-checkout="heavy-monthly"]').attr('href'), 'https://buy.stripe.com/aFa5kEg7R0ikceMdCB6Ri06');
  assert.equal($('[data-checkout="heavy-yearly"]').attr('href'), 'https://buy.stripe.com/fZu8wQ4p98OQ6Usbut6Ri07');
  assert.equal(lightMonthly.attr('target'), '_blank');
  assert.equal(lightYearly.attr('target'), '_blank');
  assert.deepEqual(CONTACT_PREFILL['light-monthly'], { pack: 'lime-harbor-master', plan: 'monthly' });
  assert.deepEqual(CONTACT_PREFILL['heavy-yearly'], { pack: 'lime-harbor-master', plan: 'yearly' });
  assert.equal(contactPrefillHref('light-monthly'), '/?pack=lime-harbor-master&plan=monthly#contact');
  assert.equal(checkoutHref('', 'light-monthly'), '/?pack=lime-harbor-master&plan=monthly#contact');
  assert.equal(checkoutHref(INDICATOR_CHECKOUT['light-monthly'], 'light-monthly'), 'https://buy.stripe.com/6oU3cw7Bl1mo7Ywaqp6Ri04');
  assert.equal(checkoutHref('https://example.com/pay', 'light-monthly'), 'https://example.com/pay');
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

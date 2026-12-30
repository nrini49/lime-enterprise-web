/**
 * Footer contact form: topic (pack), and an optional TradingView username, plus
 * name, email and message. Pay buttons on /indicators/ pre-fill the topic
 * with /?pack=&plan=#contact (plan is no longer a form field). Submissions go
 * to contact-api/ on the GoDaddy host.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export function loadContactForm() {
  return JSON.parse(readFileSync(path.join(root, 'data/contact-form.json'), 'utf8'));
}

function options(list) {
  return list
    .map((item) => `<option value="${esc(item.value)}">${esc(item.label)}</option>`)
    .join('');
}

export function renderContactForm(config = loadContactForm()) {
  return `
            <form class="contact-form" data-contact-form action="/contact-api/index.php" method="post">
              <p class="contact-form__intro">${esc(config.intro)}</p>
              <p class="contact-form__field">
                <label for="contact-name">Name</label>
                <input id="contact-name" name="name" type="text" autocomplete="name" required maxlength="80">
              </p>
              <p class="contact-form__field">
                <label for="contact-email">Email</label>
                <input id="contact-email" name="email" type="email" autocomplete="email" required maxlength="120">
              </p>
              <p class="contact-form__field">
                <label for="contact-pack">Topic</label>
                <select id="contact-pack" name="pack">${options(config.packs)}</select>
              </p>
              <p class="contact-form__field">
                <label for="contact-tradingview">TradingView username <span class="contact-form__optional">(optional)</span></label>
                <input id="contact-tradingview" name="tradingview" type="text" autocomplete="username" maxlength="64">
              </p>
              <p class="contact-form__field">
                <label for="contact-message">Message</label>
                <textarea id="contact-message" name="message" required maxlength="4000" rows="6"></textarea>
              </p>
              <p class="contact-form__trap" aria-hidden="true">
                <label for="contact-website">Website</label>
                <input id="contact-website" name="website" type="text" tabindex="-1" autocomplete="off">
              </p>
              <div class="contact-form__check">
                <div class="cf-turnstile" data-sitekey="0x4AAAAAAHJjZKfTmLgRHVx5" data-action="contact" data-theme="dark" data-size="flexible"></div>
              </div>
              <p class="contact-form__buttons">
                <button type="submit" class="btn btn--primary">Send message</button>
              </p>
              <p class="contact-form__status" role="status" data-contact-status></p>
            </form>`;
}

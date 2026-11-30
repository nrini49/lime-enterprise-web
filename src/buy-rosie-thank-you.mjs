import { NEW_WINDOW } from './site.mjs';
/**
 * Confirmation page at /buy-rosie/thank-you/ after a Rosie payment.
 * The installer button points at the hosted customer zip Bubba posted.
 * Copy matches /workspace/marketing/buyer-emails-final.md: first month $1,
 * practice mode, live licence after the first $183.33 payment or the same day
 * as the PC code when paid in full. No "free month" or "free trial".
 */
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export const ROSIE_INSTALLER_HREF =
  'https://www.limesignalworks.com/downloads/rosie/fde8374977a2f6fbbad2bbb871cfe023/Rosie-Setup-sc-2c72a3d_ib-d2d9f10-protected.zip';

const PC_CODE_MAILTO =
  'mailto:contact@limesignalworks.com?subject=' +
  encodeURIComponent('Rosie PC code') +
  '&body=' +
  encodeURIComponent(
    'Hello,\n\nPlease use this to prepare my Rosie licence.\n\nPC code:\nName:\nOrder email:\nModules bought:\n\nThank you.\n',
  );

export function renderRosieThankYou() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-rosie-thank-you>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Rosie Keelwise</p>
            <h1 id="page-title">You’re in. Here is how to install Rosie.</h1>
            <p>Thank you. Your place with Rosie is set. If you chose the monthly plan, your first month is $1, and Rosie runs in practice mode during it. Your card is on file, and the next payment, $183.33, is charged from day 30. If you paid in full, your payment is in.</p>
            <p>Rosie is a Windows application. It starts in practice mode. Live trading is available only after a signed licence is installed, and real-money orders only start when you turn them on.</p>
          </div>

          <div class="section__head" id="download">
            <p class="label rule-after">01 · Download</p>
            <h2>Get the installer</h2>
            <p>Download the Rosie installer zip to this Windows PC. It is one file, about 48 MB, and it covers both Schwab and Interactive Brokers. You will choose your broker during setup.</p>
            <p class="btn-row">
              <a class="btn btn--primary" href="${esc(ROSIE_INSTALLER_HREF)}"${NEW_WINDOW} data-installer="download">Download the Rosie installer</a>
            </p>
          </div>

          <div class="section__head" id="install">
            <p class="label rule-after">02 · Install</p>
            <h2>Set Rosie up on this PC</h2>
            <ol>
              <li>In your Downloads folder, double-click the zip, click <strong>Extract all</strong>, then <strong>Extract</strong>.</li>
              <li>In the new folder you will see <strong>START HERE</strong>, a short guide called <strong>What you will see</strong>, and a folder named <strong>Rosie files</strong>. Double-click <strong>START HERE</strong>.</li>
              <li>If Windows says “Windows protected your PC”, click <strong>More info</strong>, then <strong>Run anyway</strong>. If it only asks “Do you want to run this file?”, click <strong>Run</strong>.</li>
              <li>Click <strong>Continue</strong> in the Rosie window. Setup takes about 45 minutes, with long quiet stretches. That is normal. Keep the window open.</li>
              <li>Answer the setup questions and choose your broker, Schwab or Interactive Brokers. Rosie then opens in practice mode.</li>
            </ol>
            <p>If Windows blocks the file and there is no “Run anyway” button, stop there. Do not change your security settings. Write to us at <a href="mailto:contact@limesignalworks.com">contact@limesignalworks.com</a> and we will help.</p>
          </div>

          <div class="section__head" id="pc-code">
            <p class="label rule-after">03 · PC code</p>
            <h2>Send us the code from this PC</h2>
            <ol>
              <li>Sign in to Rosie. On the dashboard, find the box that shows <strong>This PC</strong> and a short code.</li>
              <li>Click <strong>Copy</strong>.</li>
              <li>Use the button below. It opens an email to us with the right subject. Paste the code, and add your name, the email you used when you ordered, and what you bought.</li>
            </ol>
            <p class="btn-row">
              <a class="btn btn--primary" href="${esc(PC_CODE_MAILTO)}" data-pc-code-mail>Email your PC code</a>
            </p>
          </div>

          <div class="section__head" id="licence">
            <p class="label rule-after">04 · Licence</p>
            <h2>What happens next</h2>
            <p>If you chose the monthly plan, Rosie stays in practice mode during your first month. After your first $183.33 payment, we will email a signed licence the same day so you can turn on live trading if you choose.</p>
            <p>If you paid in full, we will email that licence the same day we have your PC code.</p>
            <p>The email will include a small licence file. In Rosie, paste the licence line or choose that file, then press <strong>Install licence</strong>. Live trading can then be turned on, under your own broker account, when you choose. Real-money orders only start when you turn them on.</p>
            <p>The LIME indicator pack is included with Rosie. If you have not already given us your TradingView username, include it when you send the PC code and we will add access the same day.</p>
            <p class="plan-terms">Cancel, refund, and related rules are in the <a href="/terms/">terms</a>.</p>
          </div>

          <p class="btn-row">
            <a class="btn btn--ghost" href="/buy-rosie/"${NEW_WINDOW}>Back to Buy Rosie</a>
            <a class="btn btn--ghost" href="#contact">Call or email Lime Signalworks</a>
          </p>
        </div>
      </section>
`;
}

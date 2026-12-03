import { NEW_WINDOW } from './site.mjs';
import { ROSIE_INSTALLER_HREF, renderSetupHelp } from './rosie-installer.mjs';
export { ROSIE_INSTALLER_HREF };
/**
 * Confirmation page at /buy-rosie/thank-you/ after a Rosie payment.
 * The installer button points at the hosted customer zip Bubba posted.
 * Copy matches /workspace/marketing/buyer-emails-final.md: first month $1,
 * practice mode, live license after the first $183.33 payment or the same day
 * as the PC code when paid in full. No "free month" or "free trial".
 */
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const PC_CODE_HREF = '/#contact';

export function renderRosieThankYou() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-rosie-thank-you>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Rosie</p>
            <h1 id="page-title">You’re in. Here is how to install Rosie.</h1>
            <p>Thank you. Your place with Rosie is set.</p>
            <ul>
              <li><strong>Monthly plan:</strong> your first month is $1, and Rosie runs in practice mode during it. Your card is on file, and the next payment, $183.33, is charged from day 30.</li>
              <li><strong>Paid in full:</strong> your payment is in.</li>
            </ul>
            <p>Rosie is a Windows app. It starts in practice mode, and real-money orders begin when you turn them on.</p>
          </div>

          <div class="section__head" id="download">
            <p class="label rule-after">01 · Download</p>
            <h2>Get the installer</h2>
            <p>Download the installer zip to this Windows PC. It’s one file, about 48 MB.</p>
            <p class="btn-row">
              <a class="btn btn--primary" href="${esc(ROSIE_INSTALLER_HREF)}"${NEW_WINDOW} data-installer="download">Download the Rosie installer</a>
            </p>
            ${renderSetupHelp()}
          </div>

          <div class="section__head" id="install">
            <p class="label rule-after">02 · Install</p>
            <h2>Set Rosie up on this PC</h2>
            <ol>
              <li>In Downloads, double-click the zip. Click <strong>Extract all</strong>, then <strong>Extract</strong>.</li>
              <li>In the new folder, double-click <strong>START HERE</strong>. (You’ll also see a short guide, <strong>What you will see</strong>, and a folder, <strong>Rosie files</strong>.)</li>
              <li>If Windows says “Windows protected your PC”, click <strong>More info</strong>, then <strong>Run anyway</strong>. If it asks “Do you want to run this file?”, click <strong>Run</strong>.</li>
              <li>Click <strong>Continue</strong> in the Rosie window. Setup takes about 45 minutes, with long quiet stretches. That’s normal. Keep the window open.</li>
              <li>Answer the setup questions and set up Schwab or tastytrade. Rosie then opens in practice mode.</li>
            </ol>
            <p>No “Run anyway” button? Stop there and leave your security settings alone. <a href="/#contact">Write to us</a> and we’ll help.</p>
          </div>

          <div class="section__head" id="pc-code">
            <p class="label rule-after">03 · PC code</p>
            <h2>Send us the code from this PC</h2>
            <ol>
              <li>Sign in to Rosie. On the dashboard, find the box that shows <strong>This PC</strong> and a short code.</li>
              <li>Click <strong>Copy</strong>.</li>
              <li>Use the button below to write to us. Include the code, your name, the email you used to order, and what you bought.</li>
            </ol>
            <p class="btn-row">
              <a class="btn btn--primary" href="${esc(PC_CODE_HREF)}" data-pc-code-mail>Send us your PC code</a>
            </p>
          </div>

          <div class="section__head" id="license">
            <p class="label rule-after">04 · License</p>
            <h2>What happens next</h2>
            <ul>
              <li><strong>Monthly plan:</strong> Rosie stays in practice mode during your first month. After your first $183.33 payment, we will email a signed license the same day.</li>
              <li>If you paid in full, we will email that license the same day we have your PC code.</li>
            </ul>
            <p>The email has a small license file. In Rosie, paste the license line or choose the file, then press <strong>Install license</strong>. You can then turn on live trading, under your own broker account, when you choose. Real-money orders only start when you turn them on.</p>
            <p>Harbor Light is included with Rosie. Send your TradingView username with the PC code and we’ll add access the same day.</p>
            <p class="plan-terms">Cancel, refund, and related rules are in the <a href="/terms/">terms</a>.</p>
          </div>

          <p class="btn-row">
            <a class="btn btn--ghost" href="/buy-rosie/"${NEW_WINDOW}>Back to Buy Rosie</a>
            <a class="btn btn--ghost" href="#contact">Write to LIME Signalworks</a>
          </p>
        </div>
      </section>
`;
}

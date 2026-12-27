import { NEW_WINDOW } from './site.mjs';
import { ROSIE_INSTALLER_HREF, renderSetupHelp } from './rosie-installer.mjs';
export { ROSIE_INSTALLER_HREF };
/**
 * Confirmation page at /buy-keelwise-trading/thank-you/ after a Rosie payment.
 * The installer button points at the hosted customer zip Bubba posted.
 * Copy matches the locked pricing: $150/month billed on the 25th for 18 months
 * ($2,700 total, support and maintenance included), then $25/month support and maintenance,
 * Demo / Simulated mode, live license after the first $150 payment or the same day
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
            <p class="label rule-after">The Keelwise Trading server</p>
            <h1 id="page-title">You’re in. Here is how to install the Keelwise Trading server.</h1>
            <p>Thank you.</p>
            <ul>
              <li><strong>Monthly plan:</strong> $150/month billed on the 25th, starting in Demo / Simulated mode. Automatic monthly payment is strongly recommended because service stops immediately if a payment is missed.</li>
              <li><strong>Paid in full:</strong> your payment is in.</li>
            </ul>
            <p>The Keelwise Trading server is a Windows app. Real-money orders begin when you turn them on.</p>
          </div>

          <div class="section__head" id="download">
            <h2>Get the installer</h2>
            <p>One zip, about 48 MB.</p>
            <p class="btn-row">
              <a class="btn btn--primary" href="${esc(ROSIE_INSTALLER_HREF)}"${NEW_WINDOW} data-installer="download">Download the Keelwise Trading server installer</a>
            </p>
            ${renderSetupHelp()}
          </div>

          <div class="section__head" id="install">
            <h2>Set up the Keelwise Trading server on this PC</h2>
            <ol>
              <li>In Downloads, double-click the zip. Click <strong>Extract all</strong>, then <strong>Extract</strong>.</li>
              <li>In the new folder, double-click <strong>START HERE</strong>.</li>
              <li>If Windows says “Windows protected your PC”, click <strong>More info</strong>, then <strong>Run anyway</strong>. If it asks “Do you want to run this file?”, click <strong>Run</strong>.</li>
              <li>Click <strong>Continue</strong>. Setup takes about 45 minutes, with long quiet stretches. Keep the window open.</li>
              <li>Answer the setup questions and set up Schwab or tastytrade. It opens in Demo / Simulated mode.</li>
            </ol>
            <p>No “Run anyway”? Stop, leave your security settings alone, and <a href="/#contact">write to us</a>.</p>
          </div>

          <div class="section__head" id="pc-code">
            <h2>Send us the code from this PC</h2>
            <p>In the Keelwise Trading server, click <strong>Copy</strong> by the box labeled <strong>This PC</strong>. Write to us with the code, your name, the email you ordered with, and what you bought.</p>
            <p class="btn-row">
              <a class="btn btn--primary" href="${esc(PC_CODE_HREF)}" data-pc-code-mail>Send us your PC code</a>
            </p>
          </div>

          <div class="section__head" id="license">
            <h2>What happens next</h2>
            <ul>
              <li><strong>Monthly plan:</strong> after your first $150 payment, we will email a signed license the same day.</li>
              <li>If you paid in full, we will email that license the same day we have your PC code.</li>
              <li>In the Keelwise Trading server, paste the license line or choose the file, then press <strong>Install license</strong>.</li>
              <li>Harbor Heavy is included. Checkout on Stripe asked for your TradingView username.</li>
            </ul>
            <p class="plan-terms">Cancel, refund, and related rules are in the <a href="/terms/">terms</a>.</p>
          </div>

          <p class="btn-row">
            <a class="btn btn--ghost" href="/buy-rosie/"${NEW_WINDOW}>Back to Buy the Keelwise Trading server</a>
            <a class="btn btn--ghost" href="#contact">Write to LIME Signalworks</a>
          </p>
        </div>
      </section>
`;
}

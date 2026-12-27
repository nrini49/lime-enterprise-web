import { renderInstallerButton, renderSetupHelp } from './rosie-installer.mjs';

/**
 * Public help page at /help/.
 * Install steps, Demo / Simulated mode, the PC code, and how to reach us.
 * Setup needs the visitor's own Schwab or tastytrade connection;
 * the setup-help link sits next to the download button. No "free month",
 * "free trial", "paper", "beta", or "coming soon".
 */
export function renderRosieHelp() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-rosie-help>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">LIME Signalworks</p>
            <h1 id="page-title">Help with the Keelwise Trading server</h1>
            <p>Getting the Keelwise Trading server ready takes three things. <a href="/what-youll-need/">What you’ll need</a> has the short video and the list.</p>
          </div>

          <div class="section__head" id="download">
            <h2>Get the installer</h2>
            <p>One zip, about 48 MB, for Windows.</p>
            ${renderInstallerButton()}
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
            <p>No “Run anyway” button? Stop there, leave your security settings alone, and <a href="/#contact">write to us</a>.</p>
            <p class="panel__note" data-install-service-mention>Prefer we set it up for you? <a href="/products/#installation">Custom professional installation is available for a small fee.</a></p>
          </div>

          <div class="section__head" id="pc-code">
            <h2>If you have bought the Keelwise Trading server</h2>
            <p>The dashboard shows a box labeled <strong>This PC</strong> with a short code. Send it to us with your name, the email you ordered with, and what you bought.</p>
            <p class="btn-row">
              <a class="btn btn--ghost" href="/#contact" data-pc-code-mail>Send us your PC code</a>
            </p>
            <ul>
              <li><strong>Monthly plan:</strong> $150/month billed on the 25th, starting in Demo / Simulated mode. After your first payment, we email your signed license the same day.</li>
              <li><strong>Paid in full:</strong> we email your license the same day we have your PC code.</li>
            </ul>
            <p>Real-money orders begin when you turn them on.</p>
          </div>

          <div class="section__head" id="schwab-login">
            <h2>One computer per Schwab login</h2>
            <ul>
              <li>One Schwab login per person, on one computer. The same login on a second computer replaces the first, which shows “Sign in needed.”</li>
              <li>Several accounts under one login run together on that computer, all in TRADING IN. The Keelwise Trading server can trade two at once.</li>
              <li>Someone else? Their own login, ideally on their own computer.</li>
            </ul>
          </div>

          <div class="section__head" id="faq">
            <h2>Questions</h2>
            <div class="faq-questions">
              <div class="faq-item hover-panel hover-panel--wait-js" data-faq-panel>
                <div class="hover-panel__heading">
                  <h3>New to Schwab or tastytrade?</h3>
                </div>
                <div class="hover-panel__body">
                  <div class="hover-panel__inner">
                    <p><a href="/guides/opening-your-account/">Here's how to open your account.</a></p>
                  </div>
                </div>
              </div>
              <div class="faq-item hover-panel hover-panel--wait-js" data-faq-panel>
                <div class="hover-panel__heading">
                  <h3>Prefer tastytrade?</h3>
                </div>
                <div class="hover-panel__body">
                  <div class="hover-panel__inner">
                    <p>Opening a tastytrade account is simple, and tastytrade moves your account over for you. The Keelwise Trading server works with tastytrade too.</p>
                    <p>The move usually takes about a week, and trading pauses until it's done. It's best to close any open options first.</p>
                  </div>
                </div>
              </div>
              <div class="faq-item hover-panel hover-panel--wait-js" data-faq-panel>
                <div class="hover-panel__heading">
                  <h3>Curious about currencies?</h3>
                </div>
                <div class="hover-panel__body">
                  <div class="hover-panel__inner">
                    <p><a href="/guides/forex-and-your-money/">Here's a plain guide to forex and your money.</a></p>
                  </div>
                </div>
              </div>
              <div class="faq-item hover-panel hover-panel--wait-js" data-faq-panel>
                <div class="hover-panel__heading">
                  <h3>How do I buy the Keelwise Trading server?</h3>
                </div>
                <div class="hover-panel__body">
                  <div class="hover-panel__inner">
                    <p>$150/month billed on the 25th for 18 months ($2,700 total, support and maintenance included), then $25/month for support and maintenance billed on the 25th.</p>
                    <p class="btn-row">
                    <a class="btn btn--ghost" href="/try-keelwise-trading/">Start for $150/month</a>
                  </p>
                  </div>
                </div>
              </div>
              <div class="faq-item hover-panel hover-panel--wait-js" data-faq-panel>
                <div class="hover-panel__heading">
                  <h3>LIME indicators?</h3>
                </div>
                <div class="hover-panel__body">
                  <div class="hover-panel__inner">
                  <p>Harbor Heavy comes with the Keelwise Trading server. Check out on Stripe. It asks for your TradingView username. Or see the <a href="/indicators/">indicators page</a>.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
`;
}

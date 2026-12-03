import { renderInstallerButton, renderSetupHelp } from './rosie-installer.mjs';

/**
 * Public help page at /help/.
 * Install steps, practice mode, the PC code, and how to reach us.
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
            <h1 id="page-title">Help with Rosie</h1>
            <p>Install steps, practice mode, and how to reach us. Setup needs your own Schwab or tastytrade connection. We’ll help you set it up.</p>
            <p>Getting Rosie ready takes five things. <a href="/what-youll-need/">What you’ll need</a> has the short video and the list.</p>
          </div>

          <div class="section__head" id="download">
            <p class="label rule-after">01 · Download</p>
            <h2>Get the installer</h2>
            <p>Download the Rosie installer zip to this Windows PC. It is one file, about 48 MB. You will set up Schwab or tastytrade during setup.</p>
            ${renderInstallerButton()}
            ${renderSetupHelp()}
          </div>

          <div class="section__head" id="install">
            <p class="label rule-after">02 · Install</p>
            <h2>Set Rosie up on this PC</h2>
            <ol>
              <li>In your Downloads folder, double-click the zip, click <strong>Extract all</strong>, then <strong>Extract</strong>.</li>
              <li>In the new folder you will see <strong>START HERE</strong>, a short guide called <strong>What you will see</strong>, and a folder named <strong>Rosie files</strong>. Double-click <strong>START HERE</strong>.</li>
              <li>If Windows says “Windows protected your PC”, click <strong>More info</strong>, then <strong>Run anyway</strong>. If it only asks “Do you want to run this file?”, click <strong>Run</strong>.</li>
              <li>Click <strong>Continue</strong> in the Rosie window. Setup takes about 45 minutes, with long quiet stretches. That is normal. Keep the window open.</li>
              <li>Answer the setup questions and set up Schwab or tastytrade. Rosie then opens in practice mode.</li>
            </ol>
            <p>If Windows blocks the file and there is no “Run anyway” button, stop there. Do not change your security settings. <a href="/#contact">Call or write to us</a> and we will help.</p>
          </div>

          <div class="section__head" id="pc-code">
            <p class="label rule-after">03 · PC code</p>
            <h2>If you have bought Rosie</h2>
            <p>After you sign in, the dashboard shows a box labeled <strong>This PC</strong> and a short code. If you have already bought Rosie, copy that code and send it to us so we can prepare your license. Include your name, the email you used when you ordered, and what you bought.</p>
            <p class="btn-row">
              <a class="btn btn--ghost" href="/#contact" data-pc-code-mail>Send us your PC code</a>
            </p>
            <p>If you chose the monthly plan, Rosie stays in practice mode during your first month, which is $1. After your first $183.33 payment, we will email a signed license the same day so you can turn on live trading if you choose. If you paid in full, we will email that license the same day we have your PC code. Real-money orders only start when you turn them on.</p>
          </div>

          <div class="section__head" id="schwab-login">
            <p class="label rule-after">04 · Sign-in</p>
            <h2>One computer per Schwab login</h2>
            <ul>
              <li>Use each person’s own Schwab login on one computer. Schwab keeps one saved sign-in per login, so signing in with the same login on a second computer replaces the first one, and the first computer will show “Sign in needed.”</li>
              <li>Several accounts under one login can run together on that computer. They all appear in TRADING IN, and Rosie can trade two at once.</li>
              <li>If someone else in your household has their own accounts, use their own login, ideally on their own computer.</li>
            </ul>
            <p>If you use tastytrade, connect your tastytrade account during setup.</p>
          </div>

          <div class="section__head" id="faq">
            <p class="label rule-after">05 · Questions</p>
            <h2>Common questions</h2>
            <h3>Which brokers does Rosie use?</h3>
            <p>Schwab and tastytrade. Setup needs your own connection. We’ll help you set it up — just <a href="/#contact" data-setup-help-mail>call or write to us</a>.</p>
            <p>New to Schwab or tastytrade? <a href="/guides/opening-your-account/">Here's how to open your account.</a></p>
            <h3>What is practice mode?</h3>
            <p>Rosie starts in practice mode on your Windows PC, and real-money orders begin when you turn them on.</p>
            <h3>How do I buy Rosie?</h3>
            <p>Your first month is $1, then $183.33 a month from day 30 (18 payments total, $3,300). Start on the download page.</p>
            <p class="btn-row">
              <a class="btn btn--ghost" href="/try-rosie/">Your first month for $1</a>
            </p>
            <h3>What about the LIME indicators?</h3>
            <p>Harbor Light is included with Rosie. If you have not already given us your TradingView username, include it when you write to us and we will add access. The pack is also available on its own from the <a href="/indicators/">indicators page</a>.</p>
          </div>
        </div>
      </section>
`;
}

import { renderInstallerButton, renderSetupHelp } from './rosie-installer.mjs';

/**
 * Public download page at /try-keelwise-trading/.
 * Rosie starts in Demo / Simulated mode. Setup needs the visitor's own Schwab or
 * tastytrade connection; we help you set it up. No "free month",
 * "free trial", "paper", "beta", or "coming soon".
 */
export function renderTryRosie() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-try-rosie>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">The Keelwise Trading server</p>
            <h1 id="page-title">Try the Keelwise Trading server on your computer</h1>
            <p>Meet the Keelwise Trading server on your Windows PC.</p>
            <ul>
              <li>The same Keelwise Trading server</li>
              <li>Same rules</li>
              <li>Same dashboard</li>
            </ul>
            <ul>
              <li>It starts in Demo / Simulated mode.</li>
              <li>Real-money orders begin when you turn them on.</li>
            </ul>
            <p>Getting the Keelwise Trading server ready takes three things. <a href="/what-youll-need/">What you’ll need</a> has:</p>
            <ul>
              <li>the short video</li>
              <li>the list</li>
            </ul>
          </div>

          <div class="section__head" id="download">
            <p class="label rule-after">Download</p>
            <h2>Get the installer</h2>
            <ul>
              <li>The installer is one file, about 48 MB.</li>
              <li>You will set up Schwab or tastytrade during setup.</li>
            </ul>
            ${renderInstallerButton()}
            ${renderSetupHelp()}
          </div>

          <div class="section__head">
            <p class="label rule-after">Next</p>
            <h2>Install steps and going live</h2>
            <p>The <a href="/help/">Help</a> page has:</p>
            <ul>
              <li>the install steps</li>
              <li>how to send your PC code</li>
              <li>what happens when you are ready for a license</li>
            </ul>
            <p>When you are ready to buy:</p>
            <ul>
              <li>$150/month billed on the 25th</li>
              <li>18 monthly payments, then $25/month support and maintenance billed on the 25th</li>
            </ul>
            <p class="btn-row">
              <a class="btn btn--ghost" href="#contact">Start for $150/month</a>
              <a class="btn btn--ghost" href="/help/">Help with the Keelwise Trading server</a>
            </p>
            <p class="panel__note" data-install-service-mention>Prefer we set it up for you? <a href="/products/#installation">Custom professional installation is available for a small fee.</a></p>
          </div>
        </div>
      </section>
`;
}

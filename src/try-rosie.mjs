import { renderInstallerButton, renderSetupHelp } from './rosie-installer.mjs';

/**
 * Public download page at /try-keelwise-trading/.
 * Rosie starts in practice mode. Setup needs the visitor's own Schwab or
 * tastytrade connection; we help you set it up. No "free month",
 * "free trial", "paper", "beta", or "coming soon".
 */
export function renderTryRosie() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-try-rosie>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Rosie</p>
            <h1 id="page-title">Try Rosie on your computer</h1>
            <p>Meet Rosie on your Windows PC.</p>
            <ul>
              <li>Same Rosie</li>
              <li>Same rules</li>
              <li>Same dashboard</li>
            </ul>
            <ul>
              <li>She starts in practice mode.</li>
              <li>Real-money orders begin when you turn them on.</li>
            </ul>
            <p>Getting Rosie ready takes four things. <a href="/what-youll-need/">What you’ll need</a> has:</p>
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
              <li>your first month is $1</li>
              <li>then $183.33 a month from day 30 (18 payments total, $3,300)</li>
            </ul>
            <p class="btn-row">
              <a class="btn btn--ghost" href="#contact">Your first month for $1</a>
              <a class="btn btn--ghost" href="/help/">Help with Rosie</a>
            </p>
          </div>
        </div>
      </section>
`;
}

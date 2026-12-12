/**
 * Public operator guide at /guides/forex-and-your-money/.
 * A plain forex explainer: what it is, the hours, what moves currencies,
 * what it costs, and why a separate OANDA account sits next to Schwab.
 * This page does not mention Rosie together with forex.
 */

export const FOREX_GUIDE_FILE = 'guides/forex-and-your-money/index.html';
export const FOREX_GUIDE_PATH = '/guides/forex-and-your-money/';
export const FOREX_GUIDE_TITLE = 'Forex and Your Money — LIME Signalworks';
export const FOREX_GUIDE_H1 = 'Forex and Your Money';
export const FOREX_GUIDE_DESCRIPTION =
  'A plain guide to currency trading: what forex is, when markets are open around the clock, what moves currencies, seasons and timing, what it costs, and why a separate OANDA account sits next to your stock account.';

const OANDA_PRACTICE_URL =
  'https://www.oanda.com/us-en/skills-and-insights/education/platforms-and-tools/oanda-platforms/how-to-create-oanda-demo-account/';

export function renderForexAndYourMoney() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-guide="forex-and-your-money">
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">LIME Signalworks</p>
          </div>
          <div class="prose">
            <h1 id="page-title">${FOREX_GUIDE_H1}</h1>
            <h2>What forex is</h2>
            <p>Currency trading (forex) means buying one country's money with another's, like euros with dollars.</p>
            <h2>Around the clock</h2>
            <p>When one market sleeps, another wakes up.</p>
            <ul class="list-groups-of-3">
              <li>Currencies trade from Sunday 5 PM to Friday 5 PM Eastern, following the sun from Tokyo to London to New York.</li>
              <li>Weekends are closed.</li>
              <li>The busiest window is the morning, 8 to 11 AM Eastern, when London and New York are both open.</li>
              <li>US stocks trade weekdays 9:30 AM to 4 PM Eastern.</li>
            </ul>
            <h2>What moves currencies</h2>
            <ul class="list-groups-of-3">
              <li>The gap in interest rates between countries, and what each central bank does next.</li>
              <li>Jobs and inflation reports.</li>
              <li>When fear rises, the yen and the Swiss franc often jump.</li>
              <li>The Canadian dollar often follows oil.</li>
            </ul>
            <h2>Seasons and timing</h2>
            <ul class="list-groups-of-3">
              <li>Time of day matters more than the calendar. Evenings and Sunday night are quiet.</li>
              <li>Big central-bank and inflation news days move currencies most.</li>
              <li>The holiday week usually moves less, and January usually moves more.</li>
              <li>Most calendar patterns are only a gentle lean, never a reason to trade on their own.</li>
            </ul>
            <p>Banks often hold for minutes, everyday traders for hours, and hedge funds often for weeks.</p>
            <h2>What it costs</h2>
            <ul class="list-groups-of-3">
              <li>No commission. The only cost is the small gap between the buy and sell price (the "spread").</li>
              <li>On 1,000 euros (a little over $1,000), that gap is about 14 cents.</li>
              <li>Holding a trade overnight can add a small daily fee or credit.</li>
              <li>You set aside about $2 for every $100 traded. OANDA lends the rest.</li>
              <li>Each tiny price move is worth about 10 cents on that trade, up or down.</li>
              <li>Trades can be as small as 1 unit, so you pick a size that fits your budget.</li>
            </ul>
            <h2>Why a separate OANDA account</h2>
            <p>Your Schwab or tastytrade account stays as it is for stocks. OANDA is a second account, only for currencies.</p>
            <h2>Good to know</h2>
            <ul>
              <li>Margin works both ways. Gains and losses can grow faster than with stocks.</li>
              <li>Open your OANDA account first. Then try it free in a <a href="${OANDA_PRACTICE_URL}" target="_blank" rel="noopener noreferrer">practice account</a>. It uses pretend money, so you can learn before any real money moves.</li>
              <li>Many learners then start small, in a practice account first.</li>
            </ul>
          </div>
        </div>
      </section>
`;
}

// Runtime MIXED-language sweep.
//
// Detects the fragment-composition class (STATUS.md bug class 13): a translated
// fragment sitting inside an otherwise untranslated sentence, or vice versa.
// Real examples, all found by eye, none visible to any existing gate:
//
//   "Dowiedz się więcej about Graylog Enterprise features."   (EnterprisePage)
//   "Usywanie an output removes it ... globalnie ..."          (StreamOutputsPage)
//   "Zwiń Metrics"                                             (EventsMetrics)
//   "Utwórz filtr event definition"                            (FilterConfiguration)
//
// Why the existing detectors miss it: every individual t() call is correct in
// isolation, and `sweep.js` classifies per text node -- where each node here is
// either fully English or fully translated. The defect exists only in the
// CONCATENATED sentence, so the unit of analysis has to be an element's rendered
// text, not a node.
//
// Classification per block element, per locale:
//   MIXED  target-language markers AND English function words. This is the bug.
//   EN     English only -- not this checker's business; sweep.js reports LEAK/RAW.
//
// Usage:
//   yarn start
//   NODE_PATH="$PWD/node_modules" node dev/i18n/mixed.js
// Writes /tmp/i18n_mixed_report.json
const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME =
  '/Users/oom/ai.projects/graylog2-server/graylog2-web-interface/.cache/puppeteer/chrome/mac_arm-153.0.8010.36/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const BASE = 'http://localhost:8080';

const ROUTES = [
  '/search',
  '/streams',
  '/alerts',
  '/alerts/definitions',
  '/system/overview',
  '/system/inputs',
  '/system/indices',
  '/system/configurations',
  '/system/lookuptables',
  '/system/users',
  '/system/pipelines',
  '/system/sidecars',
  '/system/collectors',
  '/system/roles',
  '/system/enterprise',
];

// Target-language markers: a translated sentence in locale L almost always
// carries at least one of these somewhere in it.
const MARKERS = {
  'pl-PL': '[ąćęłńóśźż]',
  'de-DE': '[äöüß]',
  'fr-FR': '[àâçèêëîïôûùüÿœ«»’]',
};

// Whole-word English function words. Whole-word matters: "in"/"on"/"to" would
// match inside Polish and German words. Single letters are excluded -- "a" means
// "but" in Polish.
const FUNC_WORDS =
  // NOTE: "do" is deliberately absent -- it is a Polish preposition, and its
  // presence made the first clean run report a correct Polish sentence as MIXED.
  // Any word added here must be checked against all three target languages.
  'the of and about with for from into onto over under than then when where which what why how will would should could must shall are is were been being have has had does did not but this these those their its our your they them his her him she he you we us all each any some only more most much many here there also may might cannot can please note that'.split(
    ' ',
  );
// Conclusive on their own, so they lower the threshold from 2 words to 1.
const STRONG_WORDS = 'please cannot should would could about which those'.split(' ');

// Text that legitimately contains arbitrary English: queries, code, identifiers.
const SKIP_SELECTOR = 'code, pre, kbd, textarea, input, [contenteditable="true"]';

// Runs in the page. Kept self-contained because page.evaluate serialises it.
function scanInPage(opts) {
  const { markerSource, funcWords, strongWords, skipSelector } = opts;
  const marker = new RegExp(markerSource, 'i');
  const func = new Set(funcWords);
  const strong = new Set(strongWords);
  // REPORT: things that can own a sentence, including inline elements.
  const REPORT = 'p,span,h1,h2,h3,h4,h5,h6,li,td,th,label,button,a,dt,dd,figcaption';
  // CONTAINER: block-level elements. An element is skipped when it has any of
  // these as a *descendant*, because its innerText then aggregates siblings and
  // the "mix" comes from somewhere else entirely. Getting this wrong was the
  // first version's only bug: it reported page-level <div>s whose text was the
  // whole nav plus description glued together.
  const CONTAINER =
    'div,section,article,main,header,footer,nav,aside,form,table,thead,tbody,ul,ol,dl,p,h1,h2,h3,h4,h5,h6,li,td,th';
  const out = [];

  const pathOf = (el) => {
    const parts = [];
    let n = el;
    while (n && n.tagName && parts.length < 4) {
      const cls = typeof n.className === 'string' && n.className ? '.' + n.className.split(' ')[0] : '';
      parts.unshift(n.tagName.toLowerCase() + cls);
      n = n.parentElement;
    }
    return parts.join(' > ');
  };

  for (const el of document.querySelectorAll(REPORT)) {
    if (el.closest(skipSelector)) continue;

    // Report the smallest sentence that mixes, never its container.
    if (el.querySelector(CONTAINER)) continue;

    const text = (el.innerText || '').replace(/\s+/g, ' ').trim();
    if (text.length < 8 || text.length > 400) continue;

    const toks = (text.toLowerCase().match(/[\p{L}']+/gu) || []);
    if (toks.length < 3) continue;

    const hits = [];
    let strongHits = 0;
    for (const w of toks) {
      if (func.has(w)) {
        hits.push(w);
        if (strong.has(w)) strongHits += 1;
      }
    }
    if (hits.length === 0) continue;

    const native = marker.test(text);
    const englishEnough = strongHits >= 1 || hits.length >= 2;
    if (!englishEnough) continue;

    if (native) {
      out.push({
        kind: 'MIXED',
        text: text.slice(0, 220),
        where: pathOf(el),
        english: hits.slice(0, 6),
      });
    } else {
      out.push({ kind: 'EN', text: text.slice(0, 120), where: pathOf(el), english: hits.slice(0, 6) });
    }
  }
  return out;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1600,1000'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 1000 });

  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.setItem('locale', 'en-US'));
  await page.goto(BASE + '/', { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});

  if (await page.$('input[name="username"]')) {
    await page.type('input[name="username"]', 'admin');
    await page.type('input[name="password"]', 'admin');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {}),
      page.click('button[type="submit"]'),
    ]);
  }

  const optsBase = {
    funcWords: FUNC_WORDS,
    strongWords: STRONG_WORDS,
    skipSelector: SKIP_SELECTOR,
  };

  const report = {};
  for (const locale of Object.keys(MARKERS)) {
    report[locale] = [];
    await page.evaluate((l) => localStorage.setItem('locale', l), locale);
    // Reloading the root re-initialises the provider with the new locale.
    await page.goto(BASE + '/', { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});

    for (const route of ROUTES) {
      await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
      await new Promise((r) => setTimeout(r, 1200));

      const found = await page.evaluate(scanInPage, {
        ...optsBase,
        markerSource: MARKERS[locale],
      });

      for (const f of found) {
        if (report[locale].some((x) => x.text === f.text && x.route === route)) continue;
        report[locale].push({ ...f, route });
      }
    }
  }

  await browser.close();
  fs.writeFileSync('/tmp/i18n_mixed_report.json', JSON.stringify(report, null, 1));

  let mixedTotal = 0;
  for (const [locale, rows] of Object.entries(report)) {
    const mixed = rows.filter((r) => r.kind === 'MIXED');
    const enOnly = rows.filter((r) => r.kind === 'EN');
    mixedTotal += mixed.length;
    console.log(`\n===== ${locale}: ${mixed.length} MIXED, ${enOnly.length} English-only =====`);
    const seen = new Set();
    for (const m of mixed) {
      const k = m.text.slice(0, 50);
      if (seen.has(k)) continue;
      seen.add(k);
      console.log(`  [${m.route}] <${m.where}>`);
      console.log(`      english words: ${m.english.join(', ')}`);
      console.log(`      ${m.text}`);
    }
  }
  console.log(`\nTOTAL MIXED: ${mixedTotal}   ->  /tmp/i18n_mixed_report.json`);
})();

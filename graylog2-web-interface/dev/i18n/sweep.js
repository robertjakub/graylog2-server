// Runtime English-prose sweep: render the live app in every shipped locale,
// extract every visible text node + label-ish attribute, and flag
//   LEAK  — text equals an en-US catalog value that HAS a translation (bypassed)
//   RAW   — English-looking text with NO en-US catalog entry (never wrapped)
//   KEPT  — English-looking, but the locale deliberately keeps it identical (noise)
//   EMPTY — the route rendered almost nothing, so its findings cannot be trusted
// RAW is the class that matters most and the one that was invisible before: a
// string that was never passed through t() has no catalog entry, so the LEAK test
// (which needs one to compare against) could never see it.
const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME =
  '/Users/oom/ai.projects/graylog2-server/graylog2-web-interface/.cache/puppeteer/chrome/mac_arm-153.0.8010.36/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const BASE = 'http://localhost:8080';
const CATALOG_DIR = '/Users/oom/ai.projects/graylog2-server/graylog2-web-interface/src/i18n/messages';

const ROUTES = [
  '/',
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
  '/system/cluster/datanode-configuration',
  '/system/roles',
];

// English function words (whole-word, case-insensitive). Deliberately excludes
// words that are also valid German/Polish UI words (was, all-ish handled via
// the 2-word threshold, etc.).
const FUNC_WORDS = new Set(
  'the of and with for you your yours this these that those will would should could must are is were been being have has had does do did not but from into onto over under than then when where which who whom whose what why how all each any some only more most much many here there their its we our us they them his her him she he don doesn didn isn aren wasn weren hasn haven hadn won won cannot can will youll well please click choose select delete remove create edit save cancel close back next previous finish done continue submit confirm open shut start stop restart reset apply upload download export import print refresh reload update upgrade downgrade enable disable allowed denied required optional missing invalid valid empty full total sum count number text field name value key type kind sort filter group split merge join copy move pin unpin edit view hide show expand collapse sort ascending descending'.split(
    ' ',
  ),
);
const STRONG = new Set(
  "please click cannot let's don't doesn't isn't aren't wasn't weren't hasn't haven't won't shouldn't wouldn't couldn't you're it's that's here's we're you've we've they're".split(
    ' ',
  ),
);

const { loadLocale } = require('./catalog');
const en = loadLocale('en-US');
const CATALOGS = { 'de-DE': loadLocale('de-DE'), 'pl-PL': loadLocale('pl-PL'), 'fr-FR': loadLocale('fr-FR') };
const LOCALES = Object.keys(CATALOGS);

// en value -> locale translations, for the LEAK check
const enToKey = new Map();
for (const [k, v] of Object.entries(en)) {
  if (!enToKey.has(v)) enToKey.set(v, k);
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'KBD', 'NOSCRIPT', 'TEXTAREA']);

// Only a total failure is an error: below this, nothing rendered at all (the app
// shell alone is ~200 chars).
//
// Neither a character threshold nor a "must have a heading" rule works on its own.
// /system/inputs and /system/lookuptables render correctly but are legitimately
// empty on this dev instance (~480 chars, heading present); /search renders
// correctly with ~1500 chars and genuinely has no h1/h2/h3. Judging those as
// broken produced false positives in both directions, so the per-route render
// stats are now RECORDED for every route and only a sub-200-char page is EMPTY.
// Reporting the numbers is what actually stops a silent route from being
// misread as a clean one.
const MIN_BODY_CHARS = 200;

// Word matching must include Unicode letters. With the old /[a-z']+/ the regex
// stopped at any diacritic, so Polish "usługi" was split into "us" + "ugi" and
// "us" -- an English function word -- made the string look like English prose.
// That produced false RAW findings on correctly translated pl-PL text.
function looksEnglish(text) {
  // See the note in explore-mutate.js: Polish diacritics settle the
  // function-word collision ('do' is both an English function word and the
  // Polish preposition).
  if (/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(text)) return false;
  const words = text.toLowerCase().match(/[\p{L}']+/gu) || [];
  if (!words.length) return false;
  let strong = 0,
    func = 0;
  for (const w of words) {
    if (STRONG.has(w)) strong++;
    else if (FUNC_WORDS.has(w)) func++;
  }
  if (strong >= 1) return true;
  return func >= 2 && words.length >= 3;
}

const extractor = `(skipTagsJson, attrsJson) => {
  const SKIP_TAGS = new Set(JSON.parse(skipTagsJson));
  const attrs = JSON.parse(attrsJson);
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const p = n.parentElement;
      if (!p) return NodeFilter.FILTER_REJECT;
      if (SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT;
      if (p.closest('[aria-hidden="true"]')) return NodeFilter.FILTER_REJECT;
      if (p.closest('.react-flow__minimap')) return NodeFilter.FILTER_REJECT;
      const t = (n.textContent || '').trim();
      if (!t) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let n;
  while ((n = walker.nextNode())) {
    out.push({ kind: 'text', text: n.textContent.trim(), path: n.parentElement ? (n.parentElement.tagName + (n.parentElement.className && typeof n.parentElement.className === 'string' ? '.' + n.parentElement.className.split(' ')[0] : '')) : '' });
  }
  for (const a of attrs) {
    document.querySelectorAll('[' + a + ']').forEach((el) => {
      const v = (el.getAttribute(a) || '').trim();
      if (v) out.push({ kind: 'attr:' + a, text: v, path: el.tagName });
    });
  }
  return out;
}`;

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--use-mock-keychain', '--window-size=1440,900'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.setItem('locale', 'de-DE'));
  await page.goto(BASE + '/', { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
  try {
    await page.waitForSelector('input[name="username"]', { timeout: 15000 });
    await page.type('input[name="username"]', 'admin');
    await page.type('input[name="password"]', 'admin');
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {}),
    ]);
  } catch (e) {
    /* already logged in */
  }

  const report = {};
  // per-route render stats, so a quiet route can be told apart from a clean one
  const routeStats = {};
  for (const locale of LOCALES) {
    await page.evaluate((l) => localStorage.setItem('locale', l), locale);
    const cat = CATALOGS[locale];
    const findings = [];
    for (const route of ROUTES) {
      await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
      await new Promise((r) => setTimeout(r, 2500));

      // A route that renders almost nothing contributes zero findings, which is
      // indistinguishable from a clean route -- that is what made earlier deltas
      // untrustworthy. Measure the page and say so loudly instead.
      let bodyChars = 0;
      let heading = null;
      try {
        const probe = await page.evaluate(() => {
          const h = document.querySelector('h1, h2, h3');
          return { chars: (document.body?.innerText || '').trim().length, heading: h ? h.innerText.trim() : null };
        });
        bodyChars = probe.chars;
        heading = probe.heading;
      } catch (e) {
        bodyChars = 0;
      }
      // `rendered` means "the route mounted" — i.e. it produced more than the app
      // shell. The heading is recorded for information only: /search legitimately
      // has no h1/h2/h3, so it must not influence this.
      routeStats[route] = { chars: bodyChars, heading, rendered: bodyChars >= MIN_BODY_CHARS };
      if (bodyChars < MIN_BODY_CHARS) {
        findings.push({
          route,
          kind: 'EMPTY',
          text: `nothing rendered — ${bodyChars} chars (app shell alone is ~200), findings for this route are NOT trustworthy`,
          where: '-',
        });
        continue;
      }

      let nodes;
      try {
        nodes = await page.evaluate(
          eval(extractor),
          JSON.stringify([...SKIP_TAGS]),
          JSON.stringify(['title', 'placeholder', 'aria-label', 'alt']),
        );
      } catch (e) {
        findings.push({ route, error: String(e).slice(0, 200) });
        continue;
      }
      const seen = new Set();
      for (const n of nodes) {
        const t = n.text.replace(/\s+/g, ' ');
        if (t.length < 3) continue;
        const key = t;
        if (seen.has(key)) continue;
        seen.add(key);
        // (A) leak: equals en value that has a real translation
        const enKey = enToKey.get(t);
        if (enKey !== undefined && cat[enKey] !== undefined && cat[enKey] !== en[enKey]) {
          findings.push({ route, kind: 'LEAK', text: t, where: n.path, expected: cat[enKey] });
          continue;
        }
        // (B) english-looking prose, split by whether the catalog knows this string
        if (looksEnglish(t)) {
          // No en-US entry at all => the string was never wrapped in t(). This is the
          // class that used to hide inside the undifferentiated PROSE bucket.
          const kind = enKey === undefined ? 'RAW' : 'KEPT';
          findings.push({ route, kind, text: t.slice(0, 200), where: n.path });
        }
      }
    }
    report[locale] = findings;
    const by = (kind) => findings.filter((f) => f.kind === kind);
    const leaks = by('LEAK');
    const raw = by('RAW');
    const empty = by('EMPTY');
    console.log(
      `\n=== ${locale}: ${leaks.length} LEAK, ${raw.length} RAW, ${by('KEPT').length} KEPT, ${empty.length} EMPTY`,
    );
    for (const f of empty) console.log(`  EMPTY [${f.route}] ${f.text}`);
    for (const f of leaks.slice(0, 40))
      console.log(`  LEAK  [${f.route}] ${f.text.slice(0, 100)} => expected: ${String(f.expected).slice(0, 80)}`);
    for (const f of raw.slice(0, 40)) console.log(`  RAW   [${f.route}] ${f.text.slice(0, 120)}`);
  }
  fs.writeFileSync('/tmp/i18n_sweep_report.json', JSON.stringify(report, null, 1));
  fs.writeFileSync('/tmp/i18n_sweep_routes.json', JSON.stringify(routeStats, null, 1));
  console.log('\nroute render stats (chars / heading):');
  for (const [route, s] of Object.entries(routeStats)) {
    const flag = s.rendered ? '' : '   <-- NOTHING RENDERED';
    console.log(`  ${String(s.chars).padStart(6)}  ${route.padEnd(38)} ${s.heading ?? '(no heading)'}${flag}`);
  }
  await browser.close();
  console.log('\nreport written to /tmp/i18n_sweep_report.json');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

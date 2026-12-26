// Visual-QA route crawler: harvests every nav-menu route from the live DOM,
// visits each one, and reports crashes plus (for non-en locales) untranslated
// texts. Usage: node dev/qa/crawl.cjs [locale]   (locale: en|de|fr|pl, default en)
// See README.md. Screenshots land in .cache/qa/crawl[-<locale>]/.
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { ROOT, BASE, resolveChrome, sleep, login, harvestMenuRoutes, loadCatalog } = require('./lib.cjs');

// Strings that are intentionally identical across locales. Product names and
// loanwords awaiting reviewer ratification; drop entries once ratified/changed.
const WHITELIST = {
  en: [],
  de: ['Content Packs'],
  fr: ['Content Packs'],
  pl: ['Content Packs', 'Load balancer'],
};

// i18n keys are dot-separated purely-alphabetic words (streams.delete.title);
// data values (hostnames, org.graylog.* FQCNs, sizes, UUIDs) contain digits or
// capitals and must not be flagged as untranslated keys.
const KEY_RE = /^[a-z][a-z-]*(\.[a-z][a-z-]*){1,4}$/;

(async () => {
  const locale = ['en', 'de', 'fr', 'pl'].includes(process.argv[2]) ? process.argv[2] : 'en';
  const out = path.join(ROOT, '.cache', 'qa', locale === 'en' ? 'crawl' : `crawl-${locale}`);
  fs.mkdirSync(out, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: resolveChrome(),
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  await login(page, { locale });

  const routes = await harvestMenuRoutes(page);
  console.log('locale:', locale, 'harvested routes:', routes.size);

  const DIR = { en: 'en-US', de: 'de-DE', fr: 'fr-FR', pl: 'pl-PL' };
  const en = loadCatalog('en-US');
  const target = locale === 'en' ? en : loadCatalog(DIR[locale]);
  const whitelist = new Set(WHITELIST[locale] || []);
  const untranslated = new Map();
  const keyLike = [];
  const failures = [];
  let idx = 0;

  for (const [routePath, label] of routes) {
    idx += 1;
    const errs = [];
    const onErr = (e) => errs.push(String(e.message).slice(0, 100));
    page.on('pageerror', onErr);
    let status = 'ok';
    try {
      await page.goto(BASE + routePath, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await sleep(2500);
      const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 4000));
      if (/something went wrong|chunkloaderror|application error/i.test(bodyText)) status = 'CRASH-TEXT';
      if (errs.length) status = 'PAGEERROR';
      if (locale !== 'en') {
        const texts = await page.evaluate(() => {
          const out = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const n = walker.currentNode;
            const t = n.textContent.trim();
            if (!t || t.length < 4) continue;
            const el = n.parentElement;
            if (!el) continue;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden') continue;
            // icon-only controls render their material ligature as text ('search',
            // 'notifications'): not translatable labels, skip them
            const ctl = el.closest('button, a');
            if (ctl && (ctl.textContent || '').trim() === t) continue;
            // display:none is not inherited: a visible-looking parent can sit under
            // a hidden ancestor (collapsed menus, dropdowns). Rects are the truth.
            if (el.getClientRects().length === 0) continue;
            out.push(t);
          }
          return out;
        });
        for (const t of texts) {
          if (whitelist.has(t)) continue;
          if (KEY_RE.test(t)) {
            keyLike.push({ route: routePath, text: t.slice(0, 80) });
            continue;
          }
          if (en.byValue[t] && !target.values.has(t)) {
            if (!untranslated.has(t)) untranslated.set(t, new Set());
            untranslated.get(t).add(routePath);
          }
        }
      }
    } catch (e) {
      status = `NAV-FAIL: ${e.message.slice(0, 80)}`;
    }
    page.off('pageerror', onErr);
    const slug = routePath.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'root';
    await page.screenshot({ path: `${out}/${String(idx).padStart(3, '0')}-${slug}.png` }).catch(() => {});
    console.log(status === 'ok' ? 'PASS' : 'FAIL', String(idx).padStart(3, '0'), routePath, `[${label}]`, status === 'ok' ? '' : status);
    if (status !== 'ok') failures.push({ route: routePath, label, status });
  }

  const sorted = Array.from(untranslated.entries()).sort((a, b) => b[1].size - a[1].size);
  fs.writeFileSync(path.join(out, 'untranslated-candidates.json'), JSON.stringify(sorted.map(([t, rs]) => ({ text: t, routes: Array.from(rs) })), null, 2));
  console.log('SUMMARY locale:', locale, 'visited:', routes.size, 'page-failures:', failures.length, 'key-like:', keyLike.length, 'untranslated-candidates:', untranslated.size);
  for (const f of failures) console.log('FAILURE', f.route, `[${f.label}]`, f.status);
  for (const h of keyLike) console.log('KEYLIKE', h.route, '=>', h.text);
  for (const [t, rs] of sorted.slice(0, 40)) console.log('UNTRANSLATED', `[${rs.size} routes]`, t.slice(0, 90), '::', Array.from(rs).slice(0, 3).join(', '));
  await browser.close();
})().catch((e) => {
  console.error('CRAWL FAILED:', e.message);
  process.exit(1);
});

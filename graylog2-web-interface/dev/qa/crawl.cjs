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

const runForLocale = async (locale) => {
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
        const { texts, attrs } = await page.evaluate(() => {
          const visible = (el) => {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden') return false;
            // display:none is not inherited: a visible-looking parent can sit under
            // a hidden ancestor (collapsed menus, dropdowns). Rects are the truth.
            return el.getClientRects().length > 0;
          };
          const out = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const n = walker.currentNode;
            const t = n.textContent.trim();
            if (!t || t.length < 4) continue;
            const el = n.parentElement;
            if (!el) continue;
            // icon-only controls render their material ligature as text ('search',
            // 'notifications'): not translatable labels, skip them
            const ctl = el.closest('button, a');
            if (ctl && (ctl.textContent || '').trim() === t) continue;
            if (!visible(el)) continue;
            out.push(t);
          }
          // Attribute harvest: title/aria-label/placeholder carry user-facing
          // strings that never render as text (tooltips, sr-only labels, search
          // boxes) — the MoveRange class of leak is invisible to the text walker.
          const attrOut = [];
          for (const attr of ['title', 'aria-label', 'placeholder']) {
            for (const el of document.querySelectorAll(`[${attr}]`)) {
              const v = (el.getAttribute(attr) || '').trim();
              if (!v || v.length < 4) continue;
              if (!visible(el)) continue;
              attrOut.push(v);
            }
          }
          return { texts: out, attrs: attrOut };
        });
        const isCandidate = (t) => !whitelist.has(t) && !KEY_RE.test(t) && Boolean(en.byValue[t]) && !target.values.has(t);
        const uniq = Array.from(new Set([...texts, ...attrs].filter(isCandidate)));
        // Element context per candidate: single-pass text/attr maps so every
        // future candidate arrives with a "where is this rendered?" answer
        // instead of a manual probe cycle.
        const where = uniq.length
          ? await page.evaluate((list) => {
              const byText = new Map();
              const byAttr = new Map();
              for (const el of document.querySelectorAll('*')) {
                const own = Array.from(el.childNodes)
                  .filter((n) => n.nodeType === 3)
                  .map((n) => n.textContent.trim())
                  .join(' ');
                if (own && !byText.has(own)) byText.set(own, `${el.tagName}.${(el.className || '').toString().split(' ')[0]}`);
                for (const attr of ['title', 'aria-label', 'placeholder']) {
                  const v = (el.getAttribute(attr) || '').trim();
                  if (v && !byAttr.has(v)) byAttr.set(v, `${attr} on ${el.tagName}.${(el.className || '').toString().split(' ')[0]}`);
                }
              }
              const out = {};
              for (const target of list) out[target] = byText.get(target) || byAttr.get(target) || 'NOT-FOUND';
              return out;
            }, uniq)
          : {};
        const consider = (t, via) => {
          if (whitelist.has(t)) return;
          if (KEY_RE.test(t)) {
            keyLike.push({ route: routePath, text: t.slice(0, 80) });
            return;
          }
          if (en.byValue[t] && !target.values.has(t)) {
            if (!untranslated.has(t)) untranslated.set(t, { routes: new Set(), via: new Set(), where: {} });
            const rec = untranslated.get(t);
            rec.routes.add(routePath);
            rec.via.add(via);
            rec.where[routePath] = where[t] || 'NOT-FOUND';
          }
        };
        for (const t of texts) consider(t, 'text');
        for (const t of attrs) consider(t, 'attr');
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

  const sorted = Array.from(untranslated.entries()).sort((a, b) => b[1].routes.size - a[1].routes.size);
  fs.writeFileSync(path.join(out, 'untranslated-candidates.json'), JSON.stringify(sorted.map(([t, r]) => ({ text: t, routes: Array.from(r.routes), via: Array.from(r.via), where: r.where })), null, 2));
  console.log('SUMMARY locale:', locale, 'visited:', routes.size, 'page-failures:', failures.length, 'key-like:', keyLike.length, 'untranslated-candidates:', untranslated.size);
  for (const f of failures) console.log('FAILURE', f.route, `[${f.label}]`, f.status);
  for (const h of keyLike) console.log('KEYLIKE', h.route, '=>', h.text);
  for (const [t, r] of sorted.slice(0, 40)) console.log('UNTRANSLATED', `[${r.routes.size} routes|${Array.from(r.via).join('+')}]`, t.slice(0, 60), '::', Object.values(r.where)[0] || 'NOT-FOUND', '::', Array.from(r.routes).slice(0, 2).join(', '));
  await browser.close();
};

(async () => {
  const locales = process.argv[2] === 'all' ? ['en', 'de', 'fr', 'pl'] : [process.argv[2] || 'en'];
  for (const locale of locales) {
    // eslint-disable-next-line no-await-in-loop
    await runForLocale(locale);
  }
})().catch((e) => {
  console.error('CRAWL FAILED:', e.message);
  process.exit(1);
});

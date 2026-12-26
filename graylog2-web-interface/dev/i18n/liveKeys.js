// dev/i18n/liveKeys.js — runtime live-key harvest: visits every
// menu-harvested route (en locale) and records which en-US catalog values
// actually render as page text or title/aria-label/placeholder attributes.
// Ids never observed anywhere are delete candidates WITH runtime evidence
// (the dead-key constraint's sanctioned path).
//
// Coverage caveat: only menu-harvested surfaces are visited; modals and
// deeper sub-routes are NOT — unobserved != dead for those surfaces. For a
// delete decision, combine with the static checks (no source literal, no
// template-literal construction) deadKeys.js already performs.
//
// Usage: node dev/i18n/liveKeys.js [id-substring-filter]
const puppeteer = require('puppeteer');
const { BASE, resolveChrome, sleep, login, harvestMenuRoutes, loadCatalog } = require('../qa/lib.cjs');

(async () => {
  const filter = process.argv[2] || '';
  const en = loadCatalog('en-US');
  const browser = await puppeteer.launch({ executablePath: resolveChrome(), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await login(page, { locale: 'en' });
  const routes = await harvestMenuRoutes(page);
  console.log('routes:', routes.size);

  const observed = new Map();
  for (const [routePath] of routes) {
    try {
      await page.goto(BASE + routePath, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await sleep(1800);
      const { texts, attrs } = await page.evaluate(() => {
        const visible = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0; };
        const texts = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const t = walker.currentNode.textContent.trim();
          if (!t || t.length < 3) continue;
          const el = walker.currentNode.parentElement;
          if (el && visible(el)) texts.push(t);
        }
        const attrs = [];
        for (const attr of ['title', 'aria-label', 'placeholder']) {
          for (const el of document.querySelectorAll(`[${attr}]`)) {
            const v = (el.getAttribute(attr) || '').trim();
            if (v && v.length >= 3 && visible(el)) attrs.push(v);
          }
        }
        return { texts, attrs };
      });
      for (const t of texts.concat(attrs)) if (!observed.has(t)) observed.set(t, routePath);
    } catch (e) {
      console.log('NAV-FAIL', routePath, String(e.message).slice(0, 60));
    }
  }

  // trim-normalized observed set (ids may carry leading/trailing whitespace)
  const observedTrim = new Map();
  for (const [t, r] of observed) { const k = t.trim(); if (!observedTrim.has(k)) observedTrim.set(k, r); }

  console.log('observed rendered strings:', observedTrim.size);

  // analyze: ids matching the (regex) filter, observed or not
  const allIds = Object.keys(en.byKey || {});
  const focus = allIds.filter((id) => !filter || new RegExp(filter, 'i').test(id));
  let observedCount = 0;
  for (const id of focus) {
    const hit = observedTrim.get(id.trim());
    if (hit) { observedCount += 1; console.log('OBSERVED', JSON.stringify(id), '@', hit); }
    else console.log('UNOBSERVED', JSON.stringify(id));
  }
  console.log('SUMMARY focus:', focus.length, 'observed:', observedCount, 'unobserved:', focus.length - observedCount);
  await browser.close();
})().catch((e) => { console.error('LIVEKEYS FAILED:', e.message); process.exit(1); });

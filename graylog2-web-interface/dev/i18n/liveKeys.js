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
  const filter = process.argv.slice(2).find((a) => !a.startsWith('--')) || '';
  const en = loadCatalog('en-US');
  const browser = await puppeteer.launch({ executablePath: resolveChrome(), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await login(page, { locale: 'en' });
  const routes = await harvestMenuRoutes(page);
  console.log('routes:', routes.size);

  const observed = new Map();
  const harvestBody = async (label) => {
    try {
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
      for (const t of texts.concat(attrs)) if (!observed.has(t)) observed.set(t, label);
    } catch (e) {
      console.log('HARVEST-FAIL', label, String(e.message).slice(0, 60));
    }
  };
  for (const [routePath] of routes) {
    try {
      await page.goto(BASE + routePath, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await sleep(1800);
    } catch (e) {
      console.log('NAV-FAIL', routePath, String(e.message).slice(0, 60));
      continue;
    }
    await harvestBody(routePath);
  }

  // Node-detail pages are not menu routes; they currently join the observed
  // set only accidentally (when some menu-harvested page happens to link to
  // one). Resolve them deterministically from /system/cluster so the node
  // page body always counts toward the evidence.
  {
    await page.goto(BASE + '/system/cluster', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await sleep(2500);
    const nodeRoutes = await page.evaluate(() =>
      Array.from(new Set(Array.from(document.querySelectorAll('a[href*="/system/cluster/node/"]')).map((a) => a.getAttribute('href')))),
    );
    for (const nr of nodeRoutes) {
      try {
        await page.goto(BASE + nr, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await sleep(2500);
      } catch (e) {
        console.log('NAV-FAIL', nr, String(e.message).slice(0, 50));
        continue;
      }
      await harvestBody(nr);
    }
    console.log('NODE SURFACES harvested:', nodeRoutes.length);
  }

  // --modals: also harvest the known modal trigger surfaces (mirroring
  // dev/qa/modal-crawl.cjs TRIGGERS: fleets create, the configurations
  // sections, index-set create auto-open). Menu-only harvest misses strings
  // that render solely inside modals.
  if (process.argv.includes('--modals')) {
    const clickText = (text) =>
      page.evaluate((t) => {
        const b = Array.from(document.querySelectorAll('button, a')).find(
          (x) => x.getClientRects().length > 0 && !x.disabled && (x.textContent || '').trim().replace(/\s+/g, ' ').includes(t),
        );
        if (!b) return false;
        b.click();
        return true;
      }, text);
    const waitForModal = () =>
      page
        .waitForFunction(
          () => {
            const r = document.querySelector('.mantine-Modal-root, [role="dialog"], .modal');
            return Boolean(r && r.getClientRects().length > 0);
          },
          { timeout: 10000 },
        )
        .catch(() => {});
    // 1. fleets create modal
    await page.goto(BASE + '/system/collectors/fleets', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await sleep(2500);
    if (await clickText('Create fleet')) {
      await waitForModal();
      await sleep(1500);
      await harvestBody('modal:/system/collectors/fleets');
      await page.keyboard.press('Escape');
      await sleep(600);
    } else {
      console.log('TRIGGER-MISS', 'Create fleet');
    }
    // 2. configurations sections (relative hrefs = raw section names)
    await page.goto(BASE + '/system/configurations', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await sleep(2500);
    const sections = await page.evaluate(() => {
      const out = [];
      for (const a of document.querySelectorAll('a[href]')) {
        const h = a.getAttribute('href');
        if (!h || h.includes('?') || h.startsWith('#') || h.includes('://')) continue;
        if (h.startsWith('/system/configurations/')) out.push(h);
        else if (!h.startsWith('/')) out.push('/system/configurations/' + h);
      }
      return Array.from(new Set(out));
    });
    for (const s of sections) {
      await page.goto(BASE + s, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      await sleep(2000);
      if (await clickText('Edit configuration')) {
        await waitForModal();
        await sleep(1500);
        await harvestBody('modal:' + s);
        await page.keyboard.press('Escape');
        await sleep(600);
      }
    }
    // 3. index-set create auto-open
    await page.goto(BASE + '/system/index_sets/create', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await sleep(4000);
    await harvestBody('modal:/system/index_sets/create');
    console.log('MODAL SURFACES harvested; configurations sections:', sections.length);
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

// dev/qa/modal-crawl.cjs — modal sweep: opens interaction-gated create
// surfaces on curated routes and runs the same candidate pipeline as
// crawl.cjs over the opened modal's text and attributes. Usage:
//   node dev/qa/modal-crawl.cjs [locale]   (locale: en|de|fr|pl, default en)
// Triggers are catalog keys, resolved per locale through loadCatalog().byKey,
// so the trigger text matches whatever the UI renders. Modals close with
// Escape; a trigger that navigates instead is noted and skipped. Triggers are
// added here only once a CRUD/probe cycle has proven the flow end-to-end.
// Trigger types:
//   - { trigger: <catalog key> }  — the button/link is resolved per locale and clicked
//   - { autoOpen: true }          — the route mounts the modal itself on load (e.g.
//     /system/index_sets/create opens the template modal immediately); no click
// To add an untriggered modal: grep the modal component's usages to find its
// route + opening control, prove the flow headlessly, then add an entry here.
const puppeteer = require('puppeteer');
const { BASE, resolveChrome, sleep, login, loadCatalog } = require('./lib.cjs');

// Mirror of crawl.cjs's WHITELIST (product names / loanwords awaiting review).
const WHITELIST = {
  en: [],
  de: ['Content Packs'],
  fr: ['Content Packs'],
  pl: ['Content Packs', 'Load balancer'],
};
const KEY_RE = /^[a-z][a-z-]*(\.[a-z][a-z-]*){1,4}$/;

// route -> { trigger: catalog key, modal: selector for the opened surface }
// sweepSections: the route's sidebar nav exposes one real sub-route per
// section (ConfigurationsPage: `name` doubles as the route path), each with
// its own trigger button; the sub-routes are discovered at runtime instead of
// being hard-coded, so new configuration sections are covered automatically.
const TRIGGERS = [
  { route: '/system/collectors/fleets', trigger: 'Create fleet', modal: '.mantine-Modal-root, [role="dialog"]' },
  {
    route: '/system/configurations',
    sweepSections: true,
    trigger: 'Edit configuration',
    modal: '.mantine-Modal-root, [role="dialog"], .modal',
  },
  {
    // IndexSetCreationPage mounts the template modal on load (useState(true));
    // the "Select Template" page-header button reopens it after dismissal.
    route: '/system/index_sets/create',
    autoOpen: true,
    modal: '.mantine-Modal-root, [role="dialog"], .modal',
  },
];

(async () => {
  const locale = ['en', 'de', 'fr', 'pl'].includes(process.argv[2]) ? process.argv[2] : 'en';
  const en = loadCatalog('en-US');
  // locale short code -> directory tag (de->de-DE etc.); en uses en-US
  const dirTag = { en: 'en-US', de: 'de-DE', fr: 'fr-FR', pl: 'pl-PL' }[locale];
  const cat = loadCatalog(dirTag);
  const whitelist = new Set(WHITELIST[locale] || []);
  const untranslated = new Map();

  const browser = await puppeteer.launch({
    executablePath: resolveChrome(),
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await login(page, { locale });

  for (const entry of TRIGGERS) {
    const { trigger, modal } = entry;
    let routes = [entry.route];
    if (entry.sweepSections) {
      await page.goto(BASE + entry.route, { waitUntil: 'domcontentloaded', timeout: 60000 });
      // the section nav mounts asynchronously (plugin entities); wait for the
      // trigger button or a sub-route link before harvesting hrefs
      await page
        .waitForFunction(
          (base) =>
            Array.from(document.querySelectorAll('a[href]')).some((a) => (a.getAttribute('href') || '').startsWith(base + '/')) ||
            Array.from(document.querySelectorAll('button, a')).some((x) => (x.textContent || '').includes('Edit configuration') || /Konfiguration bearbeiten| Modifier la configuration|Edytuj konfigurację/.test(x.textContent || '')),
          { timeout: 15000 },
          entry.route,
        )
        .catch(() => {});
      await sleep(1000);
      // SectionNav renders LinkContainer to={name}, so hrefs are the raw
      // (possibly spaced, untranslated) section names — relative links that
      // the router resolves under the base route. Absolute sub-path hrefs are
      // accepted too; everything else (menu links, '#' anchors, external)
      // is skipped.
      const found = await page.evaluate(
        (base) => {
          const out = [];
          for (const a of document.querySelectorAll('a[href]')) {
            const h = a.getAttribute('href');
            if (!h || h.includes('?') || h.startsWith('#') || h.includes('://')) continue;
            if (h.startsWith(base + '/')) out.push(h);
            else if (!h.startsWith('/')) out.push(base + '/' + h);
          }
          return Array.from(new Set(out));
        },
        entry.route,
      );
      console.log('SECTIONS', entry.route, found.length, 'sub-routes:', found.join(', ') || '(none)');
      if (found.length) routes = found;
    }
    for (const route of routes) {
    await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
    let triggerText = trigger;
    if (!entry.autoOpen) {
      triggerText = cat.byKey[trigger] ?? en.byKey[trigger] ?? trigger;
      // the fleets page renders its table (and the trigger) asynchronously;
      // a fixed sleep raced the mount. Wait for the trigger itself.
      await page
        .waitForFunction(
          (text) =>
            Array.from(document.querySelectorAll('button, a')).some(
              (x) => (x.textContent || '').includes(text) && !x.disabled,
            ),
          { timeout: 15000 },
          triggerText,
        )
        .catch(() => {});
      const clicked = await page.evaluate((text) => {
        const b = Array.from(document.querySelectorAll('button, a')).find(
          (x) => (x.textContent || '').includes(text) && !x.disabled,
        );
        if (!b) return false;
        b.click();
        return true;
      }, triggerText);
      if (!clicked) {
        console.log('SKIP', route, 'trigger not found:', triggerText);
        continue;
      }
    } else {
      // autoOpen: give async modal content (template lists fetch on mount)
      // time to render before harvesting; the template cards render late.
      await sleep(4000);
    }
    let opened = false;
    try {
      await page.waitForSelector(modal, { timeout: 8000 });
      opened = true;
    } catch {
      opened = false;
    }
    if (!opened) {
      console.log('NOTE', route, 'trigger navigated (no modal); skipping harvest');
      continue;
    }
    const { texts, attrs } = await page.evaluate((sel) => {
      const root = document.querySelector(sel);
      const visible = (el) => {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        return el.getClientRects().length > 0;
      };
      const out = [];
      const attrOut = [];
      if (!root) return { texts: out, attrs: attrOut };
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const t = walker.currentNode.textContent.trim();
        if (!t || t.length < 4) continue;
        const el = walker.currentNode.parentElement;
        if (!el || !visible(el)) continue;
        const ctl = el.closest('button, a');
        if (ctl && (ctl.textContent || '').trim() === t) continue;
        out.push(t);
      }
      for (const attr of ['title', 'aria-label', 'placeholder']) {
        for (const el of root.querySelectorAll(`[${attr}]`)) {
          const v = (el.getAttribute(attr) || '').trim();
          if (v && v.length >= 4 && visible(el)) attrOut.push(v);
        }
      }
      return { texts: out, attrs: attrOut };
    }, modal);
    for (const t of texts) {
      if (whitelist.has(t) || KEY_RE.test(t)) continue;
      if (en.byValue[t] && !cat.values.has(t)) {
        if (!untranslated.has(t)) untranslated.set(t, new Set());
        untranslated.get(t).add('text');
      }
    }
    for (const t of attrs) {
      if (whitelist.has(t) || KEY_RE.test(t)) continue;
      if (en.byValue[t] && !cat.values.has(t)) {
        if (!untranslated.has(t)) untranslated.set(t, new Set());
        untranslated.get(t).add('attr');
      }
    }
    await page.keyboard.press('Escape');
    await sleep(800);
    console.log('DONE', route, entry.autoOpen ? '(auto-open)' : `"${triggerText}"`, 'modal harvested');
    }
  }

  const sorted = Array.from(untranslated.entries()).sort((a, b) => b[1].size - a[1].size);
  console.log('SUMMARY locale:', locale, 'triggers:', TRIGGERS.length, 'untranslated-candidates:', sorted.length);
  for (const [t, via] of sorted) console.log('UNTRANSLATED', `[${Array.from(via).join('+')}]`, t.slice(0, 90));
  await browser.close();
})().catch((e) => {
  console.error('MODAL-CRAWL FAILED:', e.message);
  process.exit(1);
});

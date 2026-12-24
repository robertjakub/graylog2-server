// Dropdown sweep: every native <select> is read directly; every custom
// dropdown trigger (aria-haspopup, bootstrap .dropdown-toggle, mantine menu
// targets) is opened and its menu/listbox/popover strings classified.
// Read-only: menus are closed with Escape, nothing is selected.
const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME =
  '/Users/oom/ai.projects/graylog2-server/graylog2-web-interface/.cache/puppeteer/chrome/mac_arm-153.0.8010.36/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const BASE = 'http://localhost:8080';
const LOCALE = 'pl-PL';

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
  '/system/cluster/datanode-configuration',
  '/system/roles',
  '/system/events',
];

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'KBD', 'NOSCRIPT', 'TEXTAREA']);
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
function looksEnglish(text) {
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
      const t = (n.textContent || '').trim();
      if (!t) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let n;
  while ((n = walker.nextNode())) {
    out.push({ kind: 'text', text: n.textContent.trim(), path: n.parentElement ? n.parentElement.tagName : '' });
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
  const { loadLocale } = require('./catalog');
  const en = loadLocale('en-US');
  const cat = loadLocale(LOCALE);
  const enToKey = new Map();
  for (const [k, v] of Object.entries(en)) if (!enToKey.has(v)) enToKey.set(v, k);

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--use-mock-keychain', '--window-size=1440,1000'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000 });
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate((l) => localStorage.setItem('locale', l), LOCALE);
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

  const report = [];
  const classify = (state, label, nodes) => {
    const seen = new Set();
    let n = 0;
    for (const node of nodes) {
      const t = node.text.replace(/\s+/g, ' ');
      if (t.length < 3 || seen.has(t)) continue;
      seen.add(t);
      n += 1;
      const enKey = enToKey.get(t);
      let kind = null;
      if (enKey !== undefined && cat[enKey] !== undefined && cat[enKey] !== en[enKey]) kind = 'LEAK';
      else if (looksEnglish(t)) kind = enKey === undefined ? 'RAW' : 'KEPT';
      if (kind) report.push({ route: state, dropdown: label, kind, text: t.slice(0, 160) });
    }
    return n;
  };
  const grabScoped = (scopeSel) =>
    page.evaluate(
      (sel, skipTagsJson, attrsJson) => {
        const SKIP_TAGS = new Set(JSON.parse(skipTagsJson));
        const attrs = JSON.parse(attrsJson);
        const root = sel ? document.querySelector(sel) : document.body;
        if (!root) return [];
        const out = [];
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
          acceptNode(nd) {
            const p = nd.parentElement;
            if (!p || SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT;
            const t = (nd.textContent || '').trim();
            return t ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          },
        });
        let nd;
        while ((nd = walker.nextNode())) out.push({ kind: 'text', text: nd.textContent.trim(), path: nd.parentElement.tagName });
        for (const a of attrs) {
          root.querySelectorAll('[' + a + ']').forEach((el) => {
            const v = (el.getAttribute(a) || '').trim();
            if (v) out.push({ kind: 'attr:' + a, text: v, path: el.tagName });
          });
        }
        return out;
      },
      scopeSel,
      JSON.stringify([...SKIP_TAGS]),
      JSON.stringify(['title', 'aria-label']),
    );

  for (const route of ROUTES) {
    await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 2500));

    // native selects: read options without opening
    const selectCount = await page.evaluate(() => document.querySelectorAll('select').length);
    for (let i = 0; i < Math.min(selectCount, 8); i++) {
      const opts = await page.evaluate((idx) => {
        const sel = document.querySelectorAll('select')[idx];
        return sel ? Array.from(sel.options).map((o) => (o.textContent || '').trim()) : [];
      }, i);
      for (const o of opts) {
        if (o.length < 3) continue;
        const enKey = enToKey.get(o);
        let kind = null;
        if (enKey !== undefined && cat[enKey] !== undefined && cat[enKey] !== en[enKey]) kind = 'LEAK';
        else if (looksEnglish(o)) kind = enKey === undefined ? 'RAW' : 'KEPT';
        if (kind) report.push({ route, dropdown: `select[${i}]`, kind, text: o.slice(0, 160) });
      }
    }

    // custom dropdowns: open each trigger, capture the menu, close
    const triggers = await page.evaluate(() => {
      const SEL =
        '[aria-haspopup="true"], .dropdown-toggle, [data-testid*="dropdown"], button[class*="dropdown"], [role="combobox"], .mantine-Select-input';
      const els = Array.from(document.querySelectorAll(`${SEL}, button`)).filter((el) => {
        const r = el.getBoundingClientRect();
        const isTrigger = el.matches(SEL) || (el.textContent || '').includes('arrow_drop_down');
        return r.width > 0 && r.height > 0 && isTrigger;
      });
      els.forEach((el, i) => el.setAttribute('data-dd', String(i)));
      return els.length;
    });
    let opened = 0;
    for (let i = 0; i < Math.min(triggers, 10); i++) {
      try {
      await page.click(`[data-dd="${i}"]`, { timeout: 4000 }).catch(() => {});
      await new Promise((r) => setTimeout(r, 800));
      const menuSel = await page.evaluate(() => {
        const m = document.querySelector(
          '[role="menu"]:not([style*="display: none"]), [role="listbox"], .mantine-Popover-root, .dropdown-menu.show, .mantine-Menu-dropdown',
        );
        if (!m) return null;
        m.setAttribute('data-ddmenu', '1');
        return '[data-ddmenu="1"]';
      });
      if (menuSel) {
        opened += 1;
        classify(route, `dropdown[${i}]`, await grabScoped(menuSel));
      }
      await page.keyboard.press('Escape');
      await new Promise((r) => setTimeout(r, 300));
      await page.evaluate(() => {
        document.querySelectorAll('[data-ddmenu]').forEach((el) => el.removeAttribute('data-ddmenu'));
        document.querySelectorAll('[data-dd]').forEach((el) => el.removeAttribute('data-dd'));
      });
      // re-tag for next iteration
      await page.evaluate(() => {
        const SEL =
          '[aria-haspopup="true"], .dropdown-toggle, [data-testid*="dropdown"], button[class*="dropdown"], [role="combobox"], .mantine-Select-input';
        const els = Array.from(document.querySelectorAll(`${SEL}, button`)).filter((el) => {
          const r = el.getBoundingClientRect();
          const isTrigger = el.matches(SEL) || (el.textContent || '').includes('arrow_drop_down');
          return r.width > 0 && r.height > 0 && isTrigger;
        });
        els.forEach((el, ix) => el.setAttribute('data-dd', String(ix)));
      });
      } catch (e) {
        // Some widened triggers navigate; a navigation destroys the execution
        // context mid-evaluate. Re-navigate and carry on.
        console.log(`  ${route} dropdown[${i}] lost context: ${String(e).slice(0, 60)} -- re-navigating`);
        await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    console.log(`${route}: ${selectCount} selects, ${triggers} triggers, ${opened} menus opened`);
  }

  fs.writeFileSync('/tmp/i18n_dropdown_report.json', JSON.stringify(report, null, 1));
  console.log(`\n${report.length} findings -> /tmp/i18n_dropdown_report.json`);
  await browser.close();
})();
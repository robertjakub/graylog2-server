// Exploration sweep: the render sweep only sees what a route mounts on load.
// This one "does everything" a user could do without mutating state: it clicks
// every plausible trigger (buttons, links, tabs, menu items, accordion headers),
// captures the strings of whatever opens (modal, drawer, popover, menu), and
// closes it again -- Escape first, then a cancel-ish button, never a submit.
//
// Safety: triggers whose text matches BLOCKED are never clicked (delete/save/
// install/restart/...), so no dialog opened here can mutate the dev instance.
// New strings are attributed to the trigger that revealed them.
const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME =
  '/Users/oom/ai.projects/graylog2-server/graylog2-web-interface/.cache/puppeteer/chrome/mac_arm-153.0.8010.36/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const BASE = 'http://localhost:8080';
const LOCALE = 'pl-PL';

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

// Verbs that can change state. A trigger containing one is never clicked.
// Polish included: an English-only blocklist let 'Zatrzymaj źródło' through and
// left a dev input stopped once.
const BLOCKED =
  /delete|remove|destroy|drop|stop|start|pause|unpause|resume|restart|reset|disable|enable|shut|terminate|kill|purge|clear|wipe|confirm|submit|save|apply|update|install|upgrade|defaults|clone|copy|duplicate|logout|sign.?out|log.?out|acknowledge|mark.*read|zatrzymaj|wstrzymaj|uruchom|wznow|wznów|stopp|anhalten|demarrer|arreter|interrompre|reprendre|fortsetzen|^ok$|^yes$/i;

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

const OVERLAY_PROBE = `() => {
  const sel = '[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"], .mantine-Modal-root, .mantine-Drawer-root, .mantine-Popover-root, .modal, .popover';
  return Array.from(document.querySelectorAll(sel)).some((el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  });
}`;

const ENUMERATE = `(blockedJson) => {
  const BLOCKED = new RegExp(blockedJson, 'i');
  const out = [];
  const seen = new Set();
  document.querySelectorAll('button, [role="button"], a, summary').forEach((el, i) => {
    el.removeAttribute('data-explore-id');
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
    const label = (el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
    const t = text || label;
    if (!t || t.length < 3 || t.length > 42) return;
    if (BLOCKED.test(t)) return;
    if (el.closest('[role="dialog"], .mantine-Modal-root, .mantine-Drawer-root, .modal')) return;
    const key = t.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ id: out.length, text: t });
    el.setAttribute('data-explore-id', String(out.length - 1));
  });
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
    args: ['--no-sandbox', '--use-mock-keychain', '--window-size=1440,900'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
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

  const grab = () =>
    page.evaluate(eval(extractor), JSON.stringify([...SKIP_TAGS]), JSON.stringify(['title', 'placeholder', 'aria-label', 'alt']));
  const stringsOf = (nodes) => new Set(nodes.map((n) => n.text.replace(/\s+/g, ' ')).filter((t) => t.length >= 3));
  const classify = (t) => {
    const enKey = enToKey.get(t);
    if (enKey !== undefined && cat[enKey] !== undefined && cat[enKey] !== en[enKey]) return 'LEAK';
    if (looksEnglish(t)) return enKey === undefined ? 'RAW' : 'KEPT';
    return null;
  };

  const findings = [];
  const closeOverlay = async () => {
    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 400));
    if (await page.evaluate(eval(OVERLAY_PROBE))) {
      await page
        .evaluate(() => {
          const btns = Array.from(
            document.querySelectorAll('[role="dialog"] button, .mantine-Modal-root button, .mantine-Drawer-root button, .modal button, .popover button'),
          );
          const cancel = btns.find((b) => /cancel|close|anuluj|schlie{0,2}en|fermer|zamknij|abbrechen/i.test(b.textContent || b.getAttribute('aria-label') || ''));
          if (cancel) cancel.click();
        })
        .catch(() => {});
      await new Promise((r) => setTimeout(r, 400));
    }
    if (await page.evaluate(eval(OVERLAY_PROBE))) await page.keyboard.press('Escape');
  };

  for (const route of ROUTES) {
    await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 2500));
    const triggers = await page.evaluate(eval(ENUMERATE), BLOCKED.source);
    const baseline = stringsOf(await grab());
    let clicked = 0;
    for (const tr of triggers.slice(0, 16)) {
      clicked += 1;
      const urlBefore = page.url();
      await page.click(`[data-explore-id="${tr.id}"]`, { timeout: 5000 }).catch(() => {});
      await new Promise((r) => setTimeout(r, 1100));
      const navigated = page.url() !== urlBefore;
      const current = stringsOf(await grab());
      for (const t of current) {
        if (baseline.has(t)) continue;
        const kind = classify(t);
        if (kind) findings.push({ route, trigger: tr.text, kind, text: t.slice(0, 200), navigated });
      }
      if (navigated) {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
        await new Promise((r) => setTimeout(r, 1800));
      } else {
        await closeOverlay();
      }
    }
    console.log(`${route}: ${triggers.length} triggers, ${clicked} clicked, findings so far ${findings.length}`);
  }

  fs.writeFileSync('/tmp/i18n_explore_report.json', JSON.stringify(findings, null, 1));
  const by = (k) => findings.filter((f) => f.kind === k);
  console.log(`\nLEAK ${by('LEAK').length} | RAW ${by('RAW').length} | KEPT ${by('KEPT').length}`);
  await browser.close();
})();
// Screenshot sweep over the input (źródło) lifecycle: creation wizard, status
// states, delete confirm, pause/stop menu, diagnostics. Saves a full-page PNG
// per state under /tmp/i18n-shots/ for human review, and classifies the state's
// visible strings (LEAK/RAW/KEPT) so leaks are also caught mechanically.
//
// Read-only by design: dialogs are screenshotted then cancelled; nothing here
// deletes, pauses or starts anything.
const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME =
  '/Users/oom/ai.projects/graylog2-server/graylog2-web-interface/.cache/puppeteer/chrome/mac_arm-153.0.8010.36/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const BASE = 'http://localhost:8080';
const API = 'http://localhost:9000';
const AUTH = Buffer.from('admin:admin').toString('base64');
const LOCALE = 'pl-PL';
const OUT = '/tmp/i18n-shots';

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
  const { loadLocale } = require('./catalog');
  const en = loadLocale('en-US');
  const cat = loadLocale(LOCALE);
  const enToKey = new Map();
  for (const [k, v] of Object.entries(en)) if (!enToKey.has(v)) enToKey.set(v, k);

  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--use-mock-keychain', '--window-size=1440,1200'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1200 });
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
  const shot = async (name) => {
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
    const nodes = await page.evaluate(
      eval(extractor),
      JSON.stringify([...SKIP_TAGS]),
      JSON.stringify(['title', 'placeholder', 'aria-label', 'alt']),
    );
    const seen = new Set();
    for (const n of nodes) {
      const t = n.text.replace(/\s+/g, ' ');
      if (t.length < 3 || seen.has(t)) continue;
      seen.add(t);
      const enKey = enToKey.get(t);
      let kind = null;
      if (enKey !== undefined && cat[enKey] !== undefined && cat[enKey] !== en[enKey]) kind = 'LEAK';
      else if (looksEnglish(t)) kind = enKey === undefined ? 'RAW' : 'KEPT';
      if (kind) report.push({ state: name, kind, text: t.slice(0, 160) });
    }
    console.log(`shot: ${name} (${nodes.length} strings)`);
  };
  const clickIf = async (re) => {
    const ok = await page.evaluate((src) => {
      const rx = new RegExp(src, 'i');
      const el = Array.from(document.querySelectorAll('button, [role="button"], a')).find((b) =>
        rx.test((b.textContent || '').trim() || b.getAttribute('aria-label') || '' || b.getAttribute('title') || ''),
      );
      if (!el) return false;
      el.click();
      return true;
    }, re.source);
    await new Promise((r) => setTimeout(r, 1200));
    return ok;
  };
  const closeOverlays = async () => {
    for (let i = 0; i < 3; i++) {
      const still = await page.evaluate(
        () =>
          !!document.querySelector('[role="dialog"], .mantine-Modal-root, .mantine-Drawer-root, .modal, [role="menu"]'),
      );
      if (!still) break;
      await page.keyboard.press('Escape');
      await new Promise((r) => setTimeout(r, 600));
    }
  };

  await page.goto(BASE + '/system/inputs', { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 3000));
  await shot('01-inputs-list-stopped-state');

  // expand the first row (details)
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('tr button')).find((b) =>
      /expand|rozwi/i.test(b.getAttribute('aria-label') || ''),
    );
    if (btn) btn.click();
  });
  await new Promise((r) => setTimeout(r, 1500));
  await shot('02-input-row-expanded');

  // row actions menu (start/stop/delete live here)
  const menuOpened = await clickIf(/more actions|więcej|weitere|plus d/i);
  console.log('row menu opened:', menuOpened);
  if (menuOpened) {
    await shot('03-row-actions-menu');
    await closeOverlays();
  }

  // edit modal (screenshot then cancel)
  if (await clickIf(/edit input|edytuj źródło|input bearbeiten|modifier l'entrée/i)) {
    await new Promise((r) => setTimeout(r, 1500));
    await shot('04-edit-input-modal');
    await clickIf(/anuluj|cancel|abbrechen|annuler/i);
    await closeOverlays();
  }

  // delete confirm (screenshot then CANCEL -- nothing is deleted)
  if (await clickIf(/more actions|więcej|weitere|plus d/i)) {
    await clickIf(/delete|usuń|entfernen|supprimer/i);
    await new Promise((r) => setTimeout(r, 1200));
    await shot('05-delete-confirm');
    await clickIf(/anuluj|cancel|abbrechen|annuler/i);
    await closeOverlays();
  }

  // creation wizard: open, shoot the first steps, cancel
  if (await clickIf(/add input|dodaj źródło|input hinzufügen|ajouter une entrée|nowe źródło|new input|neues input|nouvelle entrée/i)) {
    await new Promise((r) => setTimeout(r, 1500));
    await shot('06-create-wizard-step1');
    // pick the first input type card if present, then next
    await page.evaluate(() => {
      const card = Array.from(document.querySelectorAll('[role="radio"], [data-testid*="type"], .card, button')).find(
        (el) => /collector|http|json|beats|amqps?|tcp|udp/i.test((el.textContent || '').trim()),
      );
      if (card) card.click();
    });
    await new Promise((r) => setTimeout(r, 1000));
    await clickIf(/dalej|next|weiter|suivant/i);
    await new Promise((r) => setTimeout(r, 1500));
    await shot('07-create-wizard-step2');
    await clickIf(/anuluj|cancel|abbrechen|annuler/i);
    await closeOverlays();
  }

  // diagnostics tab on the expanded row
  if (await clickIf(/diagnostics|diagnost|diagno|diagnostyk/i)) {
    await new Promise((r) => setTimeout(r, 1500));
    await shot('08-input-diagnostics');
  }

  fs.writeFileSync('/tmp/i18n_shots_report.json', JSON.stringify(report, null, 1));
  console.log(`\nreport: ${report.length} findings -> /tmp/i18n_shots_report.json`);
  await browser.close();
})();

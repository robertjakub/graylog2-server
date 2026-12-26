// Shared helpers for the visual-QA harness (route crawler + CRUD driver).
// Used by crawl.cjs and crud.cjs; see README.md. No Edge on purpose: the
// browser is Chrome for Testing downloaded via `npx puppeteer browsers install chrome`.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const BASE = process.env.QA_BASE_URL || 'http://localhost:8080';

/** Resolve the Chrome for Testing binary: env override, then the puppeteer cache, then puppeteer itself. */
function resolveChrome() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;
  const cacheDir = path.join(ROOT, '.cache', 'puppeteer', 'chrome');
  const rels = [
    path.join('chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
    path.join('chrome-linux64', 'chrome'),
  ];
  if (fs.existsSync(cacheDir)) {
    for (const entry of fs.readdirSync(cacheDir)) {
      for (const rel of rels) {
        const candidate = path.join(cacheDir, entry, rel);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  try {
    return require(path.join(ROOT, 'node_modules', 'puppeteer')).executablePath();
  } catch {
    return undefined;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Log in with admin/admin; optionally switch the app locale via the login-page selector. */
async function login(page, { locale } = {}) {
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle2', timeout: 90000 });
  await page.waitForFunction(() => document.querySelectorAll('input').length >= 2, { timeout: 30000 });
  if (locale && locale !== 'en') {
    for (const s of await page.$$('select')) {
      const opts = await page.evaluate((el) => Array.from(el.options).map((o) => ({ v: o.value, t: o.textContent })), s);
      const re = { pl: /polski|polish/i, de: /deutsch|german/i, fr: /français|french/i }[locale];
      const hit = re && opts.find((o) => re.test(o.t));
      if (hit) {
        await s.select(hit.v);
        await sleep(2500);
        break;
      }
    }
  }
  const inputs = await page.$$('input');
  await inputs[0].type('admin');
  await inputs[1].type('admin');
  for (const b of await page.$$('button')) {
    const t = await page.evaluate((el) => el.textContent, b);
    if (/sign in|anmelden|zaloguj|se connecter/i.test(t || '')) {
      await b.click();
      break;
    }
  }
  await sleep(4000);
}

/** Open every top-level header menu and collect all internal hrefs; returns Map pathname -> menu label. */
async function harvestMenuRoutes(page) {
  const routes = new Map();
  const harvest = async (label) => {
    const hrefs = await page.evaluate(() => Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href')));
    for (const h of hrefs) {
      if (!h || !h.startsWith('/') || h.startsWith('//')) continue;
      const p = h.split('?')[0];
      if (!routes.has(p)) routes.set(p, label);
    }
  };
  for (const c of await page.$$('header button, header a')) {
    const label = (await page.evaluate((el) => (el.textContent || '').trim().slice(0, 24), c)) || 'control';
    if (!label) continue;
    await c.click().catch(() => {});
    await sleep(700);
    await harvest(label);
    await page.keyboard.press('Escape').catch(() => {});
    await sleep(250);
    if (!page.url().startsWith(BASE)) {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(1200);
    }
  }
  return routes;
}

/** Load a locale catalog as value -> key (last domain wins) plus the set of its values. */
function loadCatalog(locale) {
  const dir = path.join(ROOT, 'src', 'i18n', 'messages', locale);
  const map = {};
  const byKey = {};
  const values = new Set();
  for (const f of fs.readdirSync(dir)) {
    const json = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const [k, v] of Object.entries(json)) {
      map[String(v)] = k;
      byKey[k] = String(v);
      values.add(String(v));
    }
  }
  return { byValue: map, byKey, values };
}

module.exports = { ROOT, BASE, resolveChrome, sleep, login, harvestMenuRoutes, loadCatalog };

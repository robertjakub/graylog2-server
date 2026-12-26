// Visual-QA CRUD driver: creates a clearly-named test entity, verifies it, then
// deletes it again (self-cleaning). Usage: node dev/qa/crud.cjs [streams|dashboards|all] [locale]
// Adding an entity = one adapter entry below; see README.md.
const puppeteer = require('puppeteer');
const { BASE, resolveChrome, sleep, login } = require('./lib.cjs');

const STAMP = Date.now().toString(36);

/** Dump interactive-element labels to make selector failures debuggable. */
async function dumpControls(page, what) {
  const info = await page.evaluate(() => ({
    url: location.pathname,
    buttons: Array.from(document.querySelectorAll('button')).map((b) => (b.textContent || '').trim().slice(0, 30)).filter(Boolean).slice(0, 20),
    inputs: Array.from(document.querySelectorAll('input')).map((i) => `${i.type}:${i.name || i.id || i.placeholder || ''}`).slice(0, 20),
    body: document.body.innerText.slice(0, 200).replace(/\n/g, ' | '),
  }));
  console.log(`DEBUG ${what}:`, JSON.stringify(info));
}

/** First text input that is not the global search box. */
async function firstTextInput(page, excludeRe) {
  for (const el of await page.$$('input[type="text"], input:not([type])')) {
    const meta = await page.evaluate((e) => `${e.name || ''}|${e.id || ''}|${e.placeholder || ''}`, el);
    if (excludeRe && excludeRe.test(meta)) continue;
    return el;
  }
  return null;
}

async function clickByText(page, selector, re) {
  for (const el of await page.$$(selector)) {
    const t = await page.evaluate((e) => (e.textContent || '').trim(), el);
    if (re.test(t || '')) {
      await el.click();
      return t;
    }
  }
  return null;
}

const ADAPTERS = {
  streams: {
    path: '/streams',
    name: `qa-crud-stream-${STAMP}`,
    async create(page, name) {
      await page.goto(`${BASE}/streams`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      if (!(await clickByText(page, 'a, button', /create stream/i))) {
        await dumpControls(page, 'streams list');
        throw new Error('no create-stream button');
      }
      // the create form is a lazy chunk: on a cold dev server it compiles for a while
      await page.waitForFunction(() => location.pathname !== '/streams', { timeout: 90000 });
      const input = await firstTextInput(page, /common-search/i);
      if (!input) {
        await dumpControls(page, 'stream create form');
        throw new Error('no title input');
      }
      await input.type(name);
      if (!(await clickByText(page, 'button', /create stream|save|create/i))) {
        await dumpControls(page, 'stream create form');
        throw new Error('no submit button');
      }
      // creation navigates to the new stream's detail page
      await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 90000 }, name);
    },
    async verify(page, name) {
      await page.goto(`${BASE}/streams`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      return page.evaluate((n) => document.body.innerText.includes(n), name);
    },
    async remove(page, name) {
      await page.goto(`${BASE}/streams`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      const clicked = await page.evaluate((n) => {
        const row = Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n));
        const box = row && row.querySelector('input[type="checkbox"]');
        if (!box) return false;
        box.click();
        return true;
      }, name);
      if (!clicked) return false;
      await sleep(800);
      if (!(await clickByText(page, 'button', /bulk actions|massenaktionen/i))) return false;
      await sleep(700);
      if (!(await clickByText(page, '[role="menuitem"]', /delete|entfernen|usuń/i))) return false;
      await sleep(1200);
      const dlg = await page.$('[role="dialog"]');
      if (!dlg) return false;
      return Boolean(await clickByText(page, '[role="dialog"] button', /^delete$|^(delete|entfernen|usuń)$/i));
    },
  },
  dashboards: {
    path: '/dashboards',
    name: `qa-crud-dashboard-${STAMP}`,
    async create(page, name) {
      await page.goto(`${BASE}/dashboards`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      if (!(await clickByText(page, 'a, button', /create dashboard|new dashboard/i))) {
        // icon-only split button: its textContent is the material ligature ('add')
        if (!(await clickByText(page, 'button', /^add/i))) {
          await dumpControls(page, 'dashboards list');
          throw new Error('no create-dashboard button');
        }
        await sleep(800);
        await clickByText(page, '[role="menuitem"]', /dashboard/i);
      }
      await page.waitForFunction(() => location.pathname !== '/dashboards', { timeout: 90000 });
      // the create form is a lazy chunk too: wait for its inputs before selecting
      await page.waitForFunction(() => document.querySelectorAll('input').length > 0, { timeout: 90000 }).catch(() => {});
      const input = await firstTextInput(page, /common-search/i);
      if (!input) {
        await dumpControls(page, 'dashboard create form');
        throw new Error('no title input');
      }
      await input.type(name);
      if (!(await clickByText(page, 'button', /create|save/i))) {
        await dumpControls(page, 'dashboard create form');
        throw new Error('no submit button');
      }
      await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 90000 }, name);
    },
    async verify(page, name) {
      await page.goto(`${BASE}/dashboards`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      return page.evaluate((n) => document.body.innerText.includes(n), name);
    },
    async remove(page, name) {
      await page.goto(`${BASE}/dashboards`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      const clicked = await page.evaluate((n) => {
        const row = Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n));
        const box = row && row.querySelector('input[type="checkbox"]');
        if (!box) return false;
        box.click();
        return true;
      }, name);
      if (!clicked) return false;
      await sleep(800);
      if (!(await clickByText(page, 'button', /bulk actions|massenaktionen/i))) return false;
      await sleep(700);
      if (!(await clickByText(page, '[role="menuitem"]', /delete|entfernen|usuń/i))) return false;
      await sleep(1200);
      const dlg = await page.$('[role="dialog"]');
      if (!dlg) return false;
      return Boolean(await clickByText(page, '[role="dialog"] button', /^delete$|^(delete|entfernen|usuń)$/i));
    },
  },
};

// Entities covered by the default run. 'dashboards' exists below but is WIP:
// /dashboards/new opens the dashboard EDITOR (no title input; the title is set
// inside the editor), so its create() needs editor-specific handling.
const DEFAULT_ENTITIES = ['streams'];

(async () => {
  const which = process.argv[2] || 'default';
  const locale = ['en', 'de', 'fr', 'pl'].includes(process.argv[3]) ? process.argv[3] : 'en';
  const entities = which === 'all' ? Object.keys(ADAPTERS) : which === 'default' ? DEFAULT_ENTITIES : [which];

  const browser = await puppeteer.launch({ executablePath: resolveChrome(), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await login(page, { locale });

  let failed = false;
  for (const entity of entities) {
    const adapter = ADAPTERS[entity];
    if (!adapter) {
      console.error('UNKNOWN ENTITY', entity);
      failed = true;
      continue;
    }
    let created = false;
    try {
      await adapter.create(page, adapter.name);
      created = true;
      const visible = await adapter.verify(page, adapter.name);
      console.log(visible ? 'PASS' : 'FAIL', entity, 'created+visible:', adapter.name, visible);
      if (!visible) failed = true;
    } catch (e) {
      console.log('FAIL', entity, 'create threw:', e.message);
      failed = true;
    }
    // self-cleaning: always attempt removal, report loudly if leftovers remain
    try {
      const removed = created ? await adapter.remove(page, adapter.name) : false;
      const gone = created ? !(await adapter.verify(page, adapter.name)) : true;
      console.log(removed && gone ? 'PASS' : 'FAIL', entity, 'cleaned up:', adapter.name, { removed, gone });
      if (created && !(removed && gone)) {
        failed = true;
        console.log(`WARNING leftover entity: ${adapter.name} at ${BASE}${adapter.path} — delete manually`);
      }
    } catch (e) {
      failed = true;
      console.log('FAIL', entity, 'cleanup threw:', e.message, `WARNING leftover: ${adapter.name}`);
    }
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('CRUD FAILED:', e.message);
  process.exit(1);
});

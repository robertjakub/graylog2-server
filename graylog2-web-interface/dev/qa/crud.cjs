// Visual-QA CRUD driver: creates a clearly-named test entity, verifies it, then
// deletes it again (self-cleaning). Usage: node dev/qa/crud.cjs
// [streams|dashboards|inputs|searches|fleets|notifications|eventdefinitions|lookuptables|all] [locale]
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

/** page.goto with retries: webpack-dev-server live-reload (a lazy chunk compiling
 *  mid-run triggers a full page reload) can abort an in-flight navigation. */
async function gotoRetry(page, url, opts) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await page.goto(url, opts);
    } catch (e) {
      if (attempt >= 2 || !/ERR_ABORTED|ERR_CONNECTION|ERR_NETWORK/.test(e.message || '')) throw e;
      await sleep(2000);
    }
  }
}

const ADAPTERS = {
  streams: {
    path: '/streams',
    name: `qa-crud-stream-${STAMP}`,
    async create(page, name) {
      await gotoRetry(page, `${BASE}/streams`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      if (!(await clickByText(page, 'a, button', /create stream|utwórz strumień|stream erstellen|créer un flux/i))) {
        await dumpControls(page, 'streams list');
        throw new Error('no create-stream button');
      }
      // the create form is a lazy chunk: on a cold dev server it compiles for a while
      await page.waitForFunction(() => location.pathname !== '/streams', { timeout: 90000 }).catch((e) => {
        throw new Error(`streams: create trigger did not navigate to the form (${e.message})`);
      });
      // the create form is a lazy chunk: wait for its title input before querying
      await page.waitForFunction(() => Boolean(document.querySelector('input[name="title"]')), { timeout: 90000 }).catch((e) => {
        throw new Error(`streams: create form did not mount (${e.message})`);
      });
      const input = await firstTextInput(page, /common-search/i);
      if (!input) {
        await dumpControls(page, 'stream create form');
        throw new Error('no title input');
      }
      await input.type(name);
      // DOM click (not a real-mouse click): overlays on the list page can
      // intercept element-center clicks; this dispatches straight on the button
      const submitInfo = await page.evaluate(() => {
        const re = /create stream|save|create|stream erstellen|utwórz strumień|créer un flux/i;
        const matches = Array.from(document.querySelectorAll('button')).filter((x) => re.test(x.textContent || ''));
        const info = matches.map((b) => ({ t: (b.textContent || '').trim().slice(0, 30), d: b.disabled }));
        const btn = matches.find((b) => !b.disabled);
        if (btn) btn.click();
        return { clicked: Boolean(btn), info };
      });
      if (!submitInfo.clicked) {
        console.log('STREAM SUBMIT MATCHES:', JSON.stringify(submitInfo.info));
        await dumpControls(page, 'stream create form');
        throw new Error('no enabled submit button');
      }
      // creation navigates to the new stream's detail page
      await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 90000 }, name).catch((e) => {
        throw new Error(`streams: created stream never appeared (${e.message})`);
      });
    },
    async verify(page, name) {
      await gotoRetry(page, `${BASE}/streams`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      return page.evaluate((n) => document.body.innerText.includes(n), name);
    },
    async remove(page, name) {
      await gotoRetry(page, `${BASE}/streams`, { waitUntil: 'networkidle2', timeout: 60000 });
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
      if (!(await clickByText(page, 'button', /bulk actions|massenaktionen|akcje masowe|actions groupées/i))) return false;
      await sleep(700);
      if (!(await clickByText(page, '[role="menuitem"]', /delete|entfernen|löschen|usuń|supprimer/i))) return false;
      await sleep(1200);
      const dlg = await page.$('[role="dialog"]');
      if (!dlg) return false;
      return Boolean(await clickByText(page, '[role="dialog"] button', /^(delete|entfernen|löschen|usuń|supprimer)$/i));
    },
  },
  dashboards: {
    path: '/dashboards',
    name: `qa-crud-dashboard-${STAMP}`,
    async create(page, name) {
      await gotoRetry(page, `${BASE}/dashboards`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      if (!(await clickByText(page, 'a, button', /create dashboard|new dashboard|dashboard erstellen|utwórz panel|créer un tableau de bord/i))) {
        // icon-only split button: its textContent is the material ligature ('add')
        if (!(await clickByText(page, 'button', /^add/i))) {
          await dumpControls(page, 'dashboards list');
          throw new Error('no create-dashboard button');
        }
        await sleep(800);
        await clickByText(page, '[role="menuitem"], li, button, a', /dashboard|panel|tableau de bord/i);
      }
      // /dashboards/new opens the EDITOR (no title input); the toolbar is a lazy chunk.
      await page.waitForFunction(() => location.pathname !== '/dashboards', { timeout: 90000 });
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll('button')).some((b) => /save as|speichern unter|zapisz jako|enregistrer sous/i.test(b.textContent || '')),
        { timeout: 90000 },
      );
      // "Save" is DISABLED for new views; "Save as" opens DashboardPropertiesModal (Mantine portal).
      if (!(await clickByText(page, 'button', /save as|speichern unter|zapisz jako|enregistrer sous/i))) {
        await dumpControls(page, 'dashboard editor');
        throw new Error('no save-as button');
      }
      await page.waitForFunction(() => Boolean(document.getElementById('title')), { timeout: 30000 });
      await page.click('#title', { clickCount: 3 });
      await page.type('#title', name);
      await sleep(400);
      const submitted = await page.evaluate(() => {
        const m = Array.from(document.querySelectorAll('.mantine-Modal-content, [class*="Modal-content"]')).find((x) => x.querySelector('#title'));
        const btn = m && Array.from(m.querySelectorAll('button')).find((b) => /create dashboard|dashboard erstellen|utwórz panel|créer un tableau de bord/i.test(b.textContent || ''));
        if (!btn || btn.disabled) return false;
        btn.click();
        return true;
      });
      if (!submitted) throw new Error('no enabled create-dashboard submit');
      await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 60000 }, name);
    },
    async verify(page, name) {
      await gotoRetry(page, `${BASE}/dashboards`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      return page.evaluate((n) => document.body.innerText.includes(n), name);
    },
    async remove(page, name) {
      await gotoRetry(page, `${BASE}/dashboards`, { waitUntil: 'networkidle2', timeout: 60000 });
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
      if (!(await clickByText(page, 'button', /bulk actions|massenaktionen|akcje masowe|actions groupées/i))) return false;
      await sleep(700);
      if (!(await clickByText(page, '[role="menuitem"]', /delete|entfernen|löschen|usuń|supprimer/i))) return false;
      await sleep(1200);
      const dlg = await page.$('[role="dialog"]');
      if (!dlg) return false;
      return Boolean(await clickByText(page, '[role="dialog"] button', /^(delete|entfernen|löschen|usuń|supprimer)$/i));
    },
  },
  inputs: {
    path: '/system/inputs',
    name: `qa-crud-input-${STAMP}`,
    async create(page, name) {
      await gotoRetry(page, `${BASE}/system/inputs`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      // react-select needs a REAL mouse click (synthetic events never open the menu);
      // options are virtualized, so filter by typing before clicking. The type name
      // itself is locale-independent.
      const box = await page.evaluate(() => {
        const inp = document.querySelector('input[id^="react-select"]');
        const ctrl = inp && (inp.closest('[class*="control"]') || inp.parentElement);
        if (!ctrl) return null;
        const r = ctrl.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      if (!box) throw new Error('no input-type select on /system/inputs');
      // the portal menu can take a moment (and one retry) on a busy dev server — poll, don't sleep
      const openMenu = () => page.waitForFunction(() => Boolean(document.querySelector('[class*="MenuPortal"] [id*="option" i]')), { timeout: 15000 });
      await page.mouse.click(box.x, box.y);
      await openMenu().catch(async () => {
        await page.mouse.click(box.x, box.y);
        await openMenu();
      });
      await page.evaluate(() => document.querySelector('input[id^="react-select"]').focus());
      await page.keyboard.type('GELF UDP', { delay: 50 });
      await page.waitForFunction(() => Array.from(document.querySelectorAll('[id*="option" i]')).some((o) => (o.textContent || '').trim() === 'GELF UDP'), { timeout: 15000 });
      const optBox = await page.evaluate(() => {
        const o = Array.from(document.querySelectorAll('[id*="option" i]')).find((x) => (x.textContent || '').trim() === 'GELF UDP');
        if (!o) return null;
        const r = o.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      if (!optBox) throw new Error('GELF UDP option not found');
      await page.mouse.click(optBox.x, optBox.y);
      // confirm the selection landed before waiting on the (async) Launch button
      await page.waitForFunction(() => {
        const c = document.querySelector('[class*="common-select-control"]');
        return c && (c.textContent || '').includes('GELF UDP');
      }, { timeout: 10000 });
      // fetchInputType is async: Launch stays disabled until the definition loads
      await page.waitForFunction(
        () => {
          const b = Array.from(document.querySelectorAll('button')).find((x) => /launch new input|neuen input starten|uruchom nowe źródło|lancer une nouvelle entrée/i.test(x.textContent || ''));
          return b && !b.disabled;
        },
        { timeout: 30000 },
      );
      if (!(await clickByText(page, 'button', /launch new input|neuen input starten|uruchom nowe źródło|lancer une nouvelle entrée/i))) {
        await dumpControls(page, 'inputs overview');
        throw new Error('no Launch-new-input button');
      }
      // the configuration form renders inside a modal; its title field name is a
      // stable data key (configuration[title]). The id-suffix fallback guards
      // against builds with the localized-field-name bug (configuration[tytuł]).
      const TITLE_SELECTOR = 'input[name="configuration[title]"], input[id$="-title"]';
      await page.waitForFunction((sel) => Boolean(document.querySelector(sel)), { timeout: 30000 }, TITLE_SELECTOR);
      await page.evaluate((n, sel) => {
        const el = document.querySelector(sel);
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, n);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, name, TITLE_SELECTOR);
      await sleep(500);
      // exact text match: the de launch button ("Neuen Input starten") contains
      // the de submit text ("Input starten") as a substring
      if (!(await clickByText(page, 'button', /^(launch input|input starten|uruchom źródło|lancer l['’]entrée)$/i))) {
        await dumpControls(page, 'input create form');
        throw new Error('no Launch Input submit');
      }
      await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 30000 }, name);
      // the Input Setup Wizard opens automatically after creation (feature flag): close it
      await sleep(1500);
      const wizardOpen = await page.evaluate(() =>
        Array.from(document.querySelectorAll('.mantine-Modal-content, [class*="Modal-content"]')).some((m) => /input setup wizard/i.test(m.textContent || '')));
      if (wizardOpen) {
        await page.keyboard.press('Escape');
        await sleep(800);
      }
    },
    async verify(page, name) {
      await gotoRetry(page, `${BASE}/system/inputs`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      return page.evaluate((n) => document.body.innerText.includes(n), name);
    },
    async remove(page, name) {
      await gotoRetry(page, `${BASE}/system/inputs`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      const rowFound = await page.evaluate((n) => Boolean(Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n))), name);
      if (!rowFound) return false;
      // Stop first if running: state controls render late, and stricter backends
      // refuse to delete running inputs. Poll briefly, then proceed either way.
      const stopRe = "stop input|input stoppen|zatrzymaj źródło|arrêter l['’]entrée";
      const startRe = "start input|input starten|uruchom źródło|démarrer l['’]entrée";
      for (let i = 0; i < 10; i += 1) {
        const hasStop = await page.evaluate((n, re) => {
          const row = Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n));
          return row ? Array.from(row.querySelectorAll('button')).some((b) => new RegExp(re, 'i').test(b.textContent || '')) : false;
        }, name, stopRe);
        if (!hasStop) break;
        await page.evaluate((n, re) => {
          const row = Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n));
          const b = row && Array.from(row.querySelectorAll('button')).find((x) => new RegExp(re, 'i').test(x.textContent || ''));
          if (b) b.click();
        }, name, stopRe);
        for (let j = 0; j < 30; j += 1) {
          const nowStart = await page.evaluate((n, re) => {
            const row = Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n));
            return row ? Array.from(row.querySelectorAll('button')).some((b) => new RegExp(re, 'i').test(b.textContent || '')) : false;
          }, name, startRe);
          if (nowStart) break;
          await sleep(800);
        }
        break;
      }
      // row More menu -> Delete input -> ConfirmDialog (content-scoped: the
      // setup wizard may co-occupy the modal layer, and its confirm button is localized)
      const moreClicked = await page.evaluate((n) => {
        const row = Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n));
        if (!row) return false;
        const b = Array.from(row.querySelectorAll('button')).find((x) => /more|mehr|więcej|plus/i.test(x.textContent || ''));
        if (!b) return false;
        b.click();
        return true;
      }, name);
      if (!moreClicked) return false;
      await sleep(1000);
      const delClicked = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('[role="menuitem"], li, button, a')).filter((x) => /delete input|input löschen|usuń źródło|supprimer l['’]entrée/i.test((x.textContent || '').trim()));
        const el = els[els.length - 1];
        if (!el) return false;
        el.click();
        return true;
      });
      if (!delClicked) return false;
      await sleep(1200);
      const confirmed = await page.evaluate(() => {
        const modals = Array.from(document.querySelectorAll('.mantine-Modal-content, [class*="Modal-content"]'));
        const m = modals.find((x) => /deleting input|eingabe wird gelöscht|usuwanie źródła|suppression de l['’]entrée|do you really want to delete input|möchten sie das input|czy na pewno chcesz usunąć źródło|voulez-vous vraiment supprimer/i.test(x.textContent || ''));
        if (!m) return false;
        const btn = Array.from(m.querySelectorAll('button')).find((b) => /^(confirm|bestätigen|potwierdź|confirmer|delete|ok|yes)$/i.test((b.textContent || '').trim()));
        if (!btn) return false;
        btn.click();
        return true;
      });
      if (!confirmed) return false;
      for (let i = 0; i < 25; i += 1) {
        const gone = await page.evaluate((n) => !document.body.innerText.includes(n), name);
        if (gone) return true;
        await sleep(800);
      }
      return false;
    },
  },
  searches: {
    path: '/search',
    name: `qa-crud-search-${STAMP}`,
    async create(page, name) {
      await gotoRetry(page, `${BASE}/search`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      // SaveViewButton: the stable hook is its title attribute ("Save search", localized)
      const clicked = await page.evaluate(() => {
        const b = Array.from(document.querySelectorAll('button')).find((x) => /save search|zapisz wyszukiwanie|suche speichern|enregistrer la recherche/i.test(x.title || ''));
        if (!b) return false;
        b.click();
        return true;
      });
      if (!clicked) {
        await dumpControls(page, 'search page');
        throw new Error('no save-search button');
      }
      // the save popover is a Mantine portal with a stable id
      await page.waitForFunction(() => Boolean(document.getElementById('saved-search-popover')), { timeout: 30000 });
      await page.click('#saved-search-popover #title', { clickCount: 3 });
      await page.type('#saved-search-popover #title', name);
      await sleep(400);
      const submitted = await page.evaluate(() => {
        const pop = document.getElementById('saved-search-popover');
        const btn = pop && Array.from(pop.querySelectorAll('button')).find((b) => /create new|neu erstellen|utwórz nowy|créer/i.test(b.textContent || ''));
        if (!btn || btn.disabled) return false;
        btn.click();
        return true;
      });
      if (!submitted) throw new Error('no enabled Create-new submit in popover');
      await page.waitForFunction(() => /^\/search\/[a-f0-9]+/.test(location.pathname), { timeout: 45000 });
    },
    // There is no saved-searches overview route, so verify/remove go through the
    // same-origin views API (session cookie travels automatically; DELETE needs
    // the X-Requested-By CSRF header). Locale-independent by design.
    async verify(page, name) {
      return page.evaluate(async (n) => {
        const res = await fetch('/api/views?p=1&per_page=100');
        if (!res.ok) return false;
        const data = await res.json();
        return (data.views || []).some((v) => v.title === n);
      }, name);
    },
    async remove(page, name) {
      return page.evaluate(async (n) => {
        const res = await fetch('/api/views?p=1&per_page=100');
        if (!res.ok) return false;
        const data = await res.json();
        const v = (data.views || []).find((x) => x.title === n);
        if (!v) return true; // already gone
        const del = await fetch(`/api/views/${v.id}`, { method: 'DELETE', headers: { 'X-Requested-By': 'qa-crud' } });
        return del.ok || del.status === 204;
      }, name);
    },
  },
  fleets: {
    // Requires a configured collectors setup (signing cert); on unconfigured
    // instances /system/collectors/fleets redirects to the overview and the
    // create trigger is absent -> clear 'no create-fleet button' failure.
    path: '/system/collectors/fleets',
    name: `qa-crud-fleet-${STAMP}`,
    async create(page, name) {
      await gotoRetry(page, `${BASE}/system/collectors/fleets`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      // CreateButton renders an <a>; clicking navigates to /fleets/new, where the
      // page shows FleetFormModal (fully URL-driven). NOTE: FormikInput renders
      // id={name}, so the name field is input[name="name"], not the passed id.
      if (!(await clickByText(page, 'a, button', /create fleet|fleet erstellen|utwórz flotę|créer la fleet/i))) {
        await dumpControls(page, 'fleets list');
        throw new Error('no create-fleet button (collectors configured?)');
      }
      await page.waitForFunction(() => location.pathname.endsWith('/fleets/new'), { timeout: 30000 });
      // modal + collectors chunks are lazy: poll for the name field inside the modal
      const NAME_FIELD = '.mantine-Modal-content input[name="name"], [class*="Modal-content"] input[name="name"]';
      await page.waitForFunction((sel) => Boolean(document.querySelector(sel)), { timeout: 60000 }, NAME_FIELD);
      await page.evaluate((sel) => {
        const i = document.querySelector(sel);
        if (i) i.focus();
      }, NAME_FIELD);
      await page.keyboard.type(name, { delay: 30 });
      await sleep(400);
      const submitted = await page.evaluate((sel) => {
        const m = Array.from(document.querySelectorAll('.mantine-Modal-content, [class*="Modal-content"]')).find((x) => x.querySelector(sel));
        const btn = m && Array.from(m.querySelectorAll('button')).find((b) => /create fleet|fleet erstellen|utwórz flotę|créer la fleet/i.test(b.textContent || ''));
        if (!btn || btn.disabled) return false;
        btn.click();
        return true;
      }, NAME_FIELD);
      if (!submitted) throw new Error('no enabled create-fleet submit in modal');
      // saving navigates back to /fleets and the row appears
      await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 60000 }, name);
    },
    async verify(page, name) {
      await gotoRetry(page, `${BASE}/system/collectors/fleets`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      return page.evaluate((n) => document.body.innerText.includes(n), name);
    },
    async remove(page, name) {
      await gotoRetry(page, `${BASE}/system/collectors/fleets`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      const rowFound = await page.evaluate((n) => Boolean(Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n))), name);
      if (!rowFound) return false;
      // row More menu -> Delete -> ConfirmDialog (content-scoped, localized confirm)
      const moreClicked = await page.evaluate((n) => {
        const row = Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n));
        if (!row) return false;
        const b = Array.from(row.querySelectorAll('button')).find((x) => /more|mehr|więcej|plus/i.test((x.textContent || '') + (x.title || '')));
        if (!b) return false;
        b.click();
        return true;
      }, name);
      if (!moreClicked) return false;
      await sleep(1000);
      const delClicked = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('[role="menuitem"], li, button, a')).filter((x) => /^(delete|löschen|usuń|supprimer)$/i.test((x.textContent || '').trim()));
        const el = els[els.length - 1];
        if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
        el.click();
        return true;
      });
      if (!delClicked) return false;
      await sleep(1200);
      const confirmed = await page.evaluate(() => {
        const modals = Array.from(document.querySelectorAll('.mantine-Modal-content, [class*="Modal-content"]'));
        const m = modals.find((x) => /delete fleet|flotte löschen|usuń flotę|supprimer la flotte|do you really want to delete fleet/i.test(x.textContent || ''));
        if (!m) return false;
        const btn = Array.from(m.querySelectorAll('button')).find((b) => /^(confirm|bestätigen|potwierdź|confirmer|delete|ok|yes)$/i.test((b.textContent || '').trim()));
        if (!btn) return false;
        btn.click();
        return true;
      });
      if (!confirmed) return false;
      for (let i = 0; i < 25; i += 1) {
        const gone = await page.evaluate((n) => !document.body.innerText.includes(n), name);
        if (gone) return true;
        await sleep(800);
      }
      return false;
    },
  },
  notifications: {
    // Event notification (target): title + notification type + submit. The HTTP
    // type is the cheapest one that needs no backend infrastructure (Email
    // requires a configured SMTP transport). Its URL allowlist is a tag input:
    // typing + Enter commits the tag AND implicitly submits the form (there is
    // an enabled submit button), which navigates to the list. The type's
    // displayName comes from the backend and stays English in every locale.
    path: '/alerts/notifications',
    name: `qa-crud-notification-${STAMP}`,
    async create(page, name) {
      await gotoRetry(page, `${BASE}/alerts/notifications/new`, { waitUntil: 'networkidle2', timeout: 60000 });
      await page.waitForFunction(() => Boolean(document.querySelector('input[name="title"]')), { timeout: 90000 });
      const input = await page.$('input[name="title"]');
      if (!input) throw new Error('no title input on the notification form');
      await input.type(name);
      // react-select needs a REAL mouse click; options are filtered by typing.
      const box = await page.evaluate(() => {
        const inp = document.querySelector('#notification-type');
        const ctrl = inp && (inp.closest('[class*="control"]') || inp.parentElement);
        if (!ctrl) return null;
        const r = ctrl.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      if (!box) throw new Error('no notification-type select');
      const openMenu = () =>
        page.waitForFunction(() => Boolean(document.querySelector('[class*="MenuPortal"] [id*="option" i]')), { timeout: 15000 });
      await page.mouse.click(box.x, box.y);
      await openMenu().catch(async () => {
        await page.mouse.click(box.x, box.y);
        await openMenu();
      });
      await page.evaluate(() => document.querySelector('#notification-type').focus());
      await page.keyboard.type('HTTP', { delay: 50 });
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll('[id*="option" i]')).some((o) => (o.textContent || '').trim().includes('HTTP Notification')),
        { timeout: 15000 },
      );
      const optBox = await page.evaluate(() => {
        const o = Array.from(document.querySelectorAll('[id*="option" i]')).find((x) => (x.textContent || '').trim().includes('HTTP Notification'));
        if (!o) return null;
        const r = o.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      if (!optBox) throw new Error('HTTP Notification option not found');
      await page.mouse.click(optBox.x, optBox.y);
      // the type-specific form loads async; its URL allowlist entry is the marker
      await page.waitForFunction(() => Boolean(document.querySelector('input[name="url"]')), { timeout: 30000 });
      const urlInput = await page.$('input[name="url"]');
      await urlInput.type('http://qa.example.invalid/hook');
      await page.keyboard.press('Enter');
      // Enter commits the tag and implicitly submits the form -> navigates to the list
      const navigated = await page
        .waitForFunction(() => !location.pathname.endsWith('/new'), { timeout: 30000 })
        .then(() => true)
        .catch(() => false);
      if (!navigated) {
        // fallback: explicit submit-button click (localized)
        const submitted = await page.evaluate(() => {
          const re = /^(create notification|benachrichtigung erstellen|utwórz powiadomienie|créer une notification)$/i;
          const btn = Array.from(document.querySelectorAll('button')).find((b) => re.test((b.textContent || '').trim()));
          if (!btn || btn.disabled) return false;
          btn.click();
          return true;
        });
        if (!submitted) {
          await dumpControls(page, 'notification create form');
          throw new Error('implicit submit did not navigate and no enabled submit found');
        }
        await page.waitForFunction(() => !location.pathname.endsWith('/new'), { timeout: 30000 });
      }
      await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 60000 }, name);
    },
    async verify(page, name) {
      await gotoRetry(page, `${BASE}/alerts/notifications`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      return page.evaluate((n) => document.body.innerText.includes(n), name);
    },
    async remove(page, name) {
      await gotoRetry(page, `${BASE}/alerts/notifications`, { waitUntil: 'networkidle2', timeout: 60000 });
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
      if (!(await clickByText(page, 'button', /bulk actions|massenaktionen|akcje masowe|actions groupées/i))) return false;
      await sleep(900);
      if (!(await clickByText(page, '[role="menuitem"], li, button', /^(delete|löschen|usuń|supprimer)$/i))) return false;
      await sleep(1200);
      const dlg = await page.$('[role="dialog"], .mantine-Modal-content, [class*="Modal-content"]');
      if (!dlg) return false;
      return Boolean(
        await clickByText(
          page,
          '[role="dialog"] button, .mantine-Modal-content button, [class*="Modal-content"] button',
          /^(delete|löschen|usuń|supprimer)$/i,
        ),
      );
    },
  },
  eventdefinitions: {
    // Event definition: the 6-step wizard (event-details → condition →
    // additional-details → notifications → share → summary). The only condition
    // type on a bare instance is "Filter & Aggregation" (backend/plugin-provided,
    // English in every locale); its sub-form has no required fields beyond the
    // title, so the middle steps are walked with Next.
    path: '/alerts/definitions',
    name: `qa-crud-eventdef-${STAMP}`,
    async create(page, name) {
      const nextRe = /^(next|weiter|dalej|suivant)$/i;
      const clickNext = () =>
        page.evaluate((reSrc) => {
          const re = new RegExp(reSrc, 'i');
          const b = Array.from(document.querySelectorAll('button')).find((x) => re.test((x.textContent || '').trim()));
          if (!b || b.disabled) return false;
          b.click();
          return true;
        }, nextRe.source);
      await gotoRetry(page, `${BASE}/alerts/definitions/new`, { waitUntil: 'networkidle2', timeout: 60000 });
      await page.waitForFunction(() => Boolean(document.querySelector('#event-definition-title')), { timeout: 90000 });
      await (await page.$('#event-definition-title')).type(name);
      if (!(await clickNext())) throw new Error('no enabled Next on the event-details step');
      await sleep(2000);
      // condition step: select the Filter & Aggregation type (react-select)
      const box = await page.evaluate(() => {
        const inp = document.querySelector('#event-condition-type-select');
        if (!inp) return null;
        const ctrl = inp.closest('[class*="control"]') || inp.parentElement;
        const r = ctrl.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      if (!box) throw new Error('no condition-type select');
      await page.mouse.click(box.x, box.y);
      await page
        .waitForFunction(() => Boolean(document.querySelector('[class*="MenuPortal"] [id*="option" i]')), { timeout: 15000 })
        .catch(() => {});
      await sleep(600);
      const optBox = await page.evaluate(() => {
        const o = Array.from(document.querySelectorAll('[id*="option" i]')).find((x) => (x.textContent || '').includes('Filter & Aggregation'));
        if (!o) return null;
        const r = o.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      if (!optBox) throw new Error('Filter & Aggregation option not found (condition types changed?)');
      await page.mouse.click(optBox.x, optBox.y);
      // the sub-form marker is an id (inputId="filter-query"), not a name attr
      await page
        .waitForFunction(() => Boolean(document.querySelector('textarea#filter-query')), { timeout: 30000 })
        .catch(async (e) => {
          const st = await page.evaluate(() => ({
            url: location.pathname,
            selected: (document.querySelector('#event-condition-type-select')?.closest('[class*="control"]')?.textContent || '').slice(0, 60),
            fields: Array.from(document.querySelectorAll('input, textarea')).map((i) => `${i.type || i.tagName}:${i.name || i.id || ''}`.slice(0, 40)).slice(0, 12),
          }));
          console.log('EVENTDEF CONDITION DEBUG:', JSON.stringify(st));
          throw e;
        });
      // walk the remaining steps until the summary step's create button appears
      const createRe = /^(create event definition|ereignisdefinition erstellen|utwórz definicję zdarzenia|créer une définition d[’']événement)$/i;
      let onSummary = false;
      for (let i = 0; i < 6 && !onSummary; i += 1) {
        if (!(await clickNext())) throw new Error(`no enabled Next on wizard step ${i + 2}`);
        await sleep(1500);
        onSummary = await page.evaluate((reSrc) => {
          const re = new RegExp(reSrc, 'i');
          return Array.from(document.querySelectorAll('button')).some((b) => re.test((b.textContent || '').trim()) && !b.disabled);
        }, createRe.source);
      }
      if (!onSummary) throw new Error('wizard never reached the summary step');
      const submitted = await page.evaluate((reSrc) => {
        const re = new RegExp(reSrc, 'i');
        const btn = Array.from(document.querySelectorAll('button')).find((b) => re.test((b.textContent || '').trim()) && !b.disabled);
        if (!btn) return false;
        btn.click();
        return true;
      }, createRe.source);
      if (!submitted) {
        await dumpControls(page, 'event-definition summary step');
        throw new Error('no enabled Create-event-definition button');
      }
      await page.waitForFunction(() => /^\/alerts\/definitions$/.test(location.pathname), { timeout: 60000 });
      await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 60000 }, name);
    },
    async verify(page, name) {
      await gotoRetry(page, `${BASE}/alerts/definitions`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2000);
      return page.evaluate((n) => document.body.innerText.includes(n), name);
    },
    async remove(page, name) {
      await gotoRetry(page, `${BASE}/alerts/definitions`, { waitUntil: 'networkidle2', timeout: 60000 });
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
      if (!(await clickByText(page, 'button', /bulk actions|massenaktionen|akcje masowe|actions groupées/i))) return false;
      await sleep(900);
      if (!(await clickByText(page, '[role="menuitem"], li, button', /^(delete|löschen|usuń|supprimer)$/i))) return false;
      await sleep(1200);
      const dlg = await page.$('[role="dialog"], .mantine-Modal-content, [class*="Modal-content"]');
      if (!dlg) return false;
      // the definitions confirm dialog uses "Confirm" (not "Delete" like notifications)
      return Boolean(
        await clickByText(
          page,
          '[role="dialog"] button, .mantine-Modal-content button, [class*="Modal-content"] button',
          /^(delete|confirm|bestätigen|potwierdź|confirmer|löschen|usuń|supprimer)$/i,
        ),
      );
    },
  },
  lookuptables: {
    // Lookup table: 4-step wizard (lookup-table -> cache -> data-adapter ->
    // summary). Steps 2 and 3 have inline create modes (no dialogs): the cache
    // is created as "Node-local, in-memory" and the adapter as "CSV File" with
    // a tiny generated CSV uploaded through the real file input. Adapter/cache
    // type names are backend-provided and stay English in every locale.
    path: '/system/lookuptables',
    name: `qa-crud-lut-${STAMP}`,
    async create(page, name) {
      const nextRe = /^(next|weiter|dalej|suivant)$/i;
      const clickNext = () =>
        page.evaluate((reSrc) => {
          const re = new RegExp(reSrc, 'i');
          const b = Array.from(document.querySelectorAll('button')).find((x) => re.test((x.textContent || '').trim()));
          if (!b || b.disabled) return false;
          b.click();
          return true;
        }, nextRe.source);
      const clickButton = (reSrc) =>
        page.evaluate((src) => {
          const re = new RegExp(src, 'i');
          const b = Array.from(document.querySelectorAll('button')).find((x) => re.test((x.textContent || '').trim()) && !x.disabled);
          if (!b) return false;
          b.click();
          return true;
        }, reSrc);
      const pickOption = async (matchText) => {
        const box = await page.evaluate(() => {
          const inp = document.querySelector('input[id^="react-select"]');
          if (!inp) return null;
          const ctrl = inp.closest('[class*="control"]') || inp.parentElement;
          const r = ctrl.getBoundingClientRect();
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
        });
        if (!box) throw new Error(`no react-select visible for option ${matchText}`);
        await page.mouse.click(box.x, box.y);
        await page
          .waitForFunction(() => Boolean(document.querySelector('[class*="MenuPortal"] [id*="option" i]')), { timeout: 15000 })
          .catch(() => {});
        await sleep(600);
        const optBox = await page.evaluate((m) => {
          const o = Array.from(document.querySelectorAll('[id*="option" i]')).find((x) => (x.textContent || '').includes(m));
          if (!o) return null;
          const r = o.getBoundingClientRect();
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
        }, matchText);
        if (!optBox) throw new Error(`option ${matchText} not found`);
        await page.mouse.click(optBox.x, optBox.y);
        await sleep(1200);
      };
      await gotoRetry(page, `${BASE}/system/lookuptables/create`, { waitUntil: 'networkidle2', timeout: 60000 });
      await page.waitForFunction(() => Boolean(document.querySelector('input[name="title"]')), { timeout: 90000 });
      await (await page.$('input[name="title"]')).type(name);
      const nameInput = await page.$('input[name="name"]');
      if (nameInput) await nameInput.type(name.replace(/[^a-z0-9_]/gi, '_').toLowerCase());
      if (!(await clickNext())) throw new Error('no enabled Next on the lookup-table step');
      await sleep(2000);
      // cache step: inline create mode -> Node-local -> name -> Create cache
      if (!(await clickButton('^(create cache|cache erstellen|utwórz cache|créer un cache)$'))) throw new Error('no Create Cache button');
      await sleep(1500);
      await pickOption('Node-local');
      // the node-local form renders async; poll for its fields (CacheFormFields:
      // title AND name are required - an empty title keeps Create cache disabled)
      await page.waitForFunction(() => Boolean(document.querySelector('input[name="name"]')), { timeout: 20000 });
      const cacheTitle = await page.$('input[name="title"]');
      if (cacheTitle) await cacheTitle.type(name);
      const cacheName = await page.$('input[name="name"]');
      await cacheName.type(name.replace(/[^a-z0-9_]/gi, '_').toLowerCase());
      await sleep(600);
      if (!(await clickButton('^(create cache|cache erstellen|utwórz cache|créer un cache)$'))) {
        const st = await page.evaluate(() => ({
          buttons: Array.from(document.querySelectorAll('button')).map((b) => `${(b.textContent || '').trim().slice(0, 25)}${b.disabled ? '[X]' : ''}`).filter(Boolean).slice(6, 24),
          fields: Array.from(document.querySelectorAll('input[name], textarea[name]')).map((i) => `${i.name}=${(i.value || '').slice(0, 20)}`).slice(0, 12),
        }));
        console.log('CACHE SUBMIT DEBUG:', JSON.stringify(st));
        throw new Error('no enabled Create cache submit');
      }
      await sleep(1500);
      if (!(await clickNext())) throw new Error('no enabled Next on the cache step');
      await sleep(2000);
      // data-adapter step: inline create mode -> CSV File -> upload a tiny CSV
      if (!(await clickButton('^(create data adapter|data-adapter erstellen|utwórz adapter danych|créer un adaptateur de données)$'))) throw new Error('no Create Data Adapter button');
      await sleep(1500);
      await pickOption('CSV File');
      await sleep(1500);
      // The CSV adapter reads a path on the GRAYLOG SERVER's filesystem (no
      // upload input). The dev backend runs on the same host as this driver,
      // so a file written to os.tmpdir() is directly referenceable.
      const fs = require('fs');
      const path = require('path');
      const csvPath = path.join(require('os').tmpdir(), `${name}.csv`);
      fs.writeFileSync(csvPath, 'key,value\nqa_key,qa_value\n');
      await page.waitForFunction(() => Boolean(document.querySelector('input[name="path"]')), { timeout: 20000 });
      await page.evaluate((csv, title) => {
        const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const fill = (sel, val) => {
          const el = document.querySelector(sel);
          if (!el) return;
          set.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        };
        fill('input[name="title"]', title);
        fill('input[name="path"]', csv);
        fill('input[name="key_column"]', 'key');
        fill('input[name="value_column"]', 'value');
      }, csvPath, name);
      const adapterName = await page.$('input[name="name"]');
      if (adapterName) await adapterName.type(name.replace(/[^a-z0-9_]/gi, '_').toLowerCase());
      await sleep(600);
      if (!(await clickButton("^(create adapter|adapter erstellen|utwórz adapter|créer l[\u2019']adaptateur)$"))) {
        await dumpControls(page, 'LUT adapter CSV config');
        throw new Error('no enabled Create adapter submit');
      }
      await sleep(1500);
      if (!(await clickNext())) throw new Error('no enabled Next on the data-adapter step');
      await sleep(2000);
      // summary: Create Lookup Table
      const createRe = /^(create lookup table|lookup-tabelle erstellen|utwórz tabelę wyszukiwania|créer une table de lookup)$/i;
      const submitted = await page.evaluate((src) => {
        const re = new RegExp(src, 'i');
        const btn = Array.from(document.querySelectorAll('button')).find((b) => re.test((b.textContent || '').trim()) && !b.disabled);
        if (!btn) return 'missing or disabled';
        btn.click();
        return 'clicked';
      }, createRe.source);
      if (submitted !== 'clicked') {
        await dumpControls(page, 'LUT summary step');
        throw new Error(`Create Lookup Table ${submitted}`);
      }
      fs.unlinkSync(csvPath);
      await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 60000 }, name);
    },
    async verify(page, name) {
      await gotoRetry(page, `${BASE}/system/lookuptables`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      return page.evaluate((n) => document.body.innerText.includes(n), name);
    },
    async remove(page, name) {
      await gotoRetry(page, `${BASE}/system/lookuptables`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      // row action menu -> Delete -> BootstrapModalConfirm ("Delete Lookup Table")
      const menuOpened = await page.evaluate((n) => {
        const row = Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n));
        if (!row) return 'no row';
        const btns = Array.from(row.querySelectorAll('button'));
        const b = btns[btns.length - 1];
        if (!b) return 'no row button';
        b.click();
        return 'clicked';
      }, name);
      if (menuOpened !== 'clicked') {
        console.log('LUT REMOVE:', menuOpened);
        return false;
      }
      await sleep(1000);
      if (!(await clickByText(page, '[role="menuitem"], li, button, a', /^(delete|löschen|usuń|supprimer)$/i))) return false;
      await sleep(1200);
      const dlg = await page.$('.modal, [role="dialog"], .mantine-Modal-content, [class*="Modal-content"]');
      if (!dlg) return false;
      const tableRemoved = Boolean(
        await clickByText(
          page,
          '.modal button, [role="dialog"] button, .mantine-Modal-content button, [class*="Modal-content"] button',
          /^(delete|confirm|bestätigen|potwierdź|confirmer|löschen|usuń|supprimer)$/i,
        ),
      );
      if (!tableRemoved) return false;
      // The inline-created cache outlives its table: /system/lookuptables/caches
      // would otherwise accumulate qa_crud_lut_* leftovers after every run.
      const cacheName = name.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
      await gotoRetry(page, `${BASE}/system/lookuptables/caches`, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(2500);
      const cacheRow = await page.evaluate((n) => {
        const row = Array.from(document.querySelectorAll('tr')).find((tr) => (tr.textContent || '').includes(n));
        if (!row) return 'no row';
        const btns = Array.from(row.querySelectorAll('button'));
        const b = btns[btns.length - 1];
        if (!b) return 'no row button';
        b.click();
        return 'clicked';
      }, cacheName);
      if (cacheRow !== 'clicked') {
        console.log('LUT CACHE REMOVE:', cacheRow);
        return false;
      }
      await sleep(1000);
      if (!(await clickByText(page, '[role="menuitem"], li, button, a', /^(delete|löschen|usuń|supprimer)$/i))) return false;
      await sleep(1200);
      const cacheDlg = await page.$('.modal, [role="dialog"], .mantine-Modal-content, [class*="Modal-content"]');
      if (!cacheDlg) return false;
      return Boolean(
        await clickByText(
          page,
          '.modal button, [role="dialog"] button, .mantine-Modal-content button, [class*="Modal-content"] button',
          /^(delete( cache)?|confirm|bestätigen|potwierdź|confirmer|löschen|usuń|supprimer)$/i,
        ),
      );
    },
  },
};

// Entities covered by the default run: streams + dashboards are proven and
// self-cleaning. inputs (starts a real listener, self-cleaned) and searches
// are opt-in via explicit entity argument.
const DEFAULT_ENTITIES = ['streams', 'dashboards'];

(async () => {
  const which = process.argv[2] || 'default';
  const locale = ['en', 'de', 'fr', 'pl'].includes(process.argv[3]) ? process.argv[3] : 'en';
  const entities = which === 'all' ? Object.keys(ADAPTERS) : which === 'default' ? DEFAULT_ENTITIES : [which];

  const browser = await puppeteer.launch({ executablePath: resolveChrome(), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await login(page, { locale });

  // Toast capture: a read-only MutationObserver records toast/alert text the
  // moment it appears (toasts are transient); dumped and classified after
  // each entity's create step. Survives navigations via evaluateOnNewDocument.
  await page.evaluateOnNewDocument(() => {
    window.__qaToasts = [];
    const grab = () => {
      try {
        for (const el of document.querySelectorAll(
          '[role="alert"], .toast, .alert, [class*="toast"], [class*="Toast"], [class*="notification"], [class*="Notification"]',
        )) {
          const t = (el.textContent || '').trim();
          if (t && t.length >= 4 && t.length < 300 && !window.__qaToasts.includes(t)) window.__qaToasts.push(t);
        }
      } catch (e) {
        /* best-effort */
      }
    };
    const install = () => {
      grab();
      if (document.documentElement) {
        new MutationObserver(grab).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
    else install();
  });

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
      console.log('FAIL', entity, 'create/verify threw:', e.message);
      failed = true;
    }
    // toast harvest: classify everything the observer caught during create
    try {
      const fs = require('fs');
      const path = require('path');
      const msgDir = path.join(__dirname, '..', '..', 'src', 'i18n', 'messages');
      const dirTag = { en: 'en-US', de: 'de-DE', fr: 'fr-FR', pl: 'pl-PL' }[locale];
      const loadVals = (loc) => {
        const vals = new Set();
        for (const f of fs.readdirSync(path.join(msgDir, loc))) {
          if (!f.endsWith('.json')) continue;
          for (const v of Object.values(JSON.parse(fs.readFileSync(path.join(msgDir, loc, f), 'utf8')))) vals.add(v);
        }
        return vals;
      };
      const enVals = loadVals('en-US');
      const locVals = loadVals(dirTag);
      const KEY_RE = /^[a-z][a-z-]*(\.[a-z][a-z-]*){1,4}$/;
      const toasts = await page.evaluate(() => window.__qaToasts || []);
      const candidates = toasts.filter((t) => enVals.has(t) && !locVals.has(t) && !KEY_RE.test(t));
      if (toasts.length) {
        console.log('TOASTS', entity, toasts.length, 'captured;', candidates.length, 'candidate(s)');
        for (const c of candidates) console.log('  TOAST-CANDIDATE', JSON.stringify(c.slice(0, 80)));
      }
    } catch (e) {
      console.log('TOAST-HARVEST-FAIL', entity, String(e.message).slice(0, 60));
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

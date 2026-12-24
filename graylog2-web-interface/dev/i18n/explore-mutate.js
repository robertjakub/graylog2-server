// Mutation explorer: the read-only explorer deliberately never mutates; this
// one does -- on a dev instance, by user instruction. It seeds throwaway
// entities through the backend API (titles prefixed 'sweep-'), exercises the
// UI operations a user would perform on them (row actions, edit, copy, delete
// with its confirm dialog, input pause/resume), captures every string of every
// resulting state (menus, modals, confirms, toasts, paused badges), and cleans
// up through the API in a finally phase.
//
// Guard rails: a delete confirmation is only ever confirmed when the target's
// title starts with 'sweep-'; lockout/crash operations (password, license,
// cluster, rolling restarts, permissions, roles) are never touched.
const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME =
  '/Users/oom/ai.projects/graylog2-server/graylog2-web-interface/.cache/puppeteer/chrome/mac_arm-153.0.8010.36/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const BASE = 'http://localhost:8080';
const API = 'http://localhost:9000';
const AUTH = Buffer.from('admin:admin').toString('base64');
const LOCALE = 'pl-PL';
const PREFIX = `sweep-${Date.now()}`;

const api = async (method, path, body) => {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Basic ${AUTH}`, 'Content-Type': 'application/json', 'X-Requested-By': 'explore-mutate' },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  if (!res || !res.ok) return null;
  return res.json().catch(() => null);
};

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
  // Polish carries diacritics that English prose never does (outside quotes of
  // Polish names). The function-word list collides with Polish vocabulary --
  // 'do' is both an English function word and the Polish preposition -- so
  // fully-Polish sentences like 'Nie przypisuj wiadomości pasujących do tego
  // strumienia' were reported as RAW. A diacritic settles it.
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

  const findings = [];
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
  const stringsOf = async () => new Set((await grab()).map((n) => n.text.replace(/\s+/g, ' ')).filter((t) => t.length >= 3));
  const capture = async (stage, baseline) => {
    for (const t of await stringsOf()) {
      if (baseline && baseline.has(t)) continue;
      const enKey = enToKey.get(t);
      let kind = null;
      if (enKey !== undefined && cat[enKey] !== undefined && cat[enKey] !== en[enKey]) kind = 'LEAK';
      else if (looksEnglish(t)) kind = enKey === undefined ? 'RAW' : 'KEPT';
      if (kind) findings.push({ stage, kind, text: t.slice(0, 200) });
    }
  };

  try {
    // -- seed throwaway entities through the API -------------------------
    // POST /api/streams takes a CreateEntityRequest: {entity: {...}} with an
    // index_set_id; a bare {title} fails with 'entity cannot be null'.
    const sets = (await api('GET', '/api/system/indices/index_sets'))?.index_sets || [];
    const defSet = sets.find((s) => s.default) || sets[0];
    const stream = await api('POST', '/api/streams', {
      entity: { title: `${PREFIX}-stream`, index_set_id: defSet?.id },
    });
    console.log('seed stream:', stream ? stream.stream_id || stream.id : 'FAILED');
    // Dashboard seeding dropped: POST /api/views rejects the payload with a
    // 'state should be: hexString has 24 characters' validation quirk regardless
    // of shape tried ({} and 24-hex search_id). Streams cover the mutation
    // surface (row menu, edit modal, delete confirm, clone); revisit dashboards
    // only if a dashboard-specific string shows up in a report.
    console.log('seed dashboard: skipped (ViewDTO validation quirk)');

    // -- streams page: row actions, edit, copy, delete-with-confirm ------
    await page.goto(BASE + '/streams', { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 4000));
    let baseline = await stringsOf();
    const rowFound = await page.evaluate((prefix) => {
      const row = Array.from(document.querySelectorAll('tr')).find((tr) => tr.textContent.includes(prefix));
      if (!row) return null;
      const btn = Array.from(row.querySelectorAll('button')).find((b) =>
        /more|action|menu/i.test(b.getAttribute('aria-label') || b.textContent || ''),
      );
      if (!btn) return null;
      btn.setAttribute('data-mut', 'row-actions');
      return true;
    }, PREFIX);
    console.log('stream row + actions button:', rowFound);
    if (rowFound) {
      await page.click('[data-mut="row-actions"]');
      await new Promise((r) => setTimeout(r, 900));
      await capture('stream-row-menu', baseline);
      // Close again: each want-iteration re-opens the menu, and a second open
      // while it is already open toggles it shut.
      await page.keyboard.press('Escape');
      await new Promise((r) => setTimeout(r, 500));
      baseline = await stringsOf();
      // Edit first (cancel), then Delete (confirm: title matches sweep-).
      for (const want of ['Edit', 'Delete']) {
        // Re-open the row menu: closing the previous modal leaves it closed.
        await page.click('[data-mut="row-actions"]');
        await new Promise((r) => setTimeout(r, 900));
        // The UI runs in pl-PL: match the locale's verbs, not English.
        const re = want === 'Edit' ? /edit|edytuj|bearbeiten|modifier/i : /delete|usuń|usuw|entfernen|supprimer/i;
        const clicked = await page.evaluate((reSrc) => {
          const re = new RegExp(reSrc, 'i');
          const item = Array.from(document.querySelectorAll('[role="menu"] [role="menuitem"], [role="menu"] li, [role="menu"] button, .mantine-Drawer-root button, [role="dialog"] button')).find((b) =>
            re.test((b.textContent || '').trim()),
          );
          if (!item) return false;
          item.setAttribute('data-mut', `want-${reSrc}`);
          return true;
        }, re.source);
        if (!clicked) {
          console.log(`  no '${want}' item`);
          const diag = await page.evaluate(() => {
            const row = Array.from(document.querySelectorAll('tr')).find((tr) => tr.textContent.includes('sweep-'));
            return {
              menuOpen: !!document.querySelector('[role="menu"]'),
              rowButtons: row
                ? Array.from(row.querySelectorAll('button')).map((b) =>
                    ((b.getAttribute('aria-label') || b.textContent || '').trim()).slice(0, 30),
                  )
                : null,
              menuText: Array.from(document.querySelectorAll('[role="menu"] button, [role="menu"] [role="menuitem"]'))
                .slice(0, 12)
                .map((e) => (e.textContent || '').trim().slice(0, 30)),
            };
          });
          console.log('  menu diagnostics:', JSON.stringify(diag));
          continue;
        }
        await page.click(`[data-mut="want-${re.source}"]`);
        await new Promise((r) => setTimeout(r, 1100));
        await capture(`stream-${want.toLowerCase()}`, baseline);
        if (want === 'Delete') {
          // Confirm only because the target title starts with the prefix: the
          // Mantine modal root is an empty portal shell, so match on the body
          // text (the confirm question names the entity) and then the verb.
          const confirmed = await page.evaluate((prefix) => {
            if (!document.body.innerText.includes(prefix)) return false;
            const btn = Array.from(document.querySelectorAll('button')).find((b) =>
              /^(Potwierdź|Confirm|Confirm delete|Delete|Usuń|OK)$/i.test((b.textContent || '').trim()),
            );
            if (!btn) return false;
            btn.setAttribute('data-mut', 'confirm-delete');
            return true;
          }, PREFIX);
          if (confirmed) {
            await page.click('[data-mut="confirm-delete"]');
            await new Promise((r) => setTimeout(r, 1500));
            await capture('stream-delete-toast', await stringsOf());
          } else {
            console.log('  delete confirm not matched; cancelling');
            const diag = await page.evaluate(() => {
              const dlg = document.querySelector(
                '[role="dialog"], [role="alertdialog"], .mantine-Modal-root, .mantine-Drawer-root, .modal',
              );
              return {
                dialog: dlg ? dlg.outerHTML.slice(0, 400) : null,
                bodyTail: document.body.innerText.slice(-300),
              };
            });
            console.log('  confirm diagnostics:', JSON.stringify(diag));
            await page.keyboard.press('Escape');
          }
        } else {
          await page.keyboard.press('Escape');
          await new Promise((r) => setTimeout(r, 500));
        }
        baseline = await stringsOf();
      }
    }

    // -- inputs page: pause one input, capture paused state, resume ------
    await page.goto(BASE + '/system/inputs', { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 4000));
    baseline = await stringsOf();
    const paused = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        /stop|pause|zatrzymaj|wstrzymaj|stopp|anhalten|arr[eê]ter|interrompre/i.test((b.textContent || '').trim()) ||
          /stop|pause|zatrzymaj|wstrzymaj/i.test(b.getAttribute('aria-label') || ''),
      );
      if (!btn) return false;
      btn.setAttribute('data-mut', 'pause-input');
      return true;
    });
    if (paused) {
      await page.click('[data-mut="pause-input"]');
      await new Promise((r) => setTimeout(r, 1500));
      await capture('input-paused', baseline);
      const resumed = await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          /start|resume|uruchom|wzn[oó]w|demarrer|reprendre|fortsetzen/i.test((b.textContent || '').trim()) ||
            /start|resume|uruchom|wzn[oó]w/i.test(b.getAttribute('aria-label') || ''),
        );
        if (!btn) return false;
        btn.setAttribute('data-mut', 'resume-input');
        return true;
      });
      if (resumed) {
        await page.click('[data-mut="resume-input"]');
        await new Promise((r) => setTimeout(r, 1500));
        await capture('input-resumed', await stringsOf());
      } else {
        console.log('  resume trigger not found -- INPUT LEFT PAUSED, resume manually!');
      }
    } else {
      // No stop trigger: the input is already stopped (once left stopped by an
      // English-only blocklist in explore.js). Self-heal: resume it.
      const resumed = await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          /start|resume|uruchom|wznow|wznów|demarrer|reprendre|fortsetzen/i.test((b.textContent || '').trim()),
        );
        if (!btn) return false;
        btn.setAttribute('data-mut', 'resume-input');
        return true;
      });
      if (resumed) {
        console.log('  input was STOPPED -- resuming via UI');
        await page.click('[data-mut="resume-input"]');
        await new Promise((r) => setTimeout(r, 1500));
        await capture('input-resumed', await stringsOf());
      } else {
        console.log('  neither pause nor resume trigger found on /system/inputs');
        const diag = await page.evaluate(() =>
          Array.from(document.querySelectorAll('tr button'))
            .slice(0, 14)
            .map((b) => ((b.getAttribute('aria-label') || b.textContent || '').trim()).slice(0, 30)),
        );
        console.log('  inputs row buttons:', JSON.stringify(diag));
      }
    }
  } catch (e) {
    console.log('EXPLORER ERROR:', String(e).slice(0, 300));
  } finally {
    // -- cleanup: delete anything still carrying the prefix --------------
    // Client-side filtering only. A server-side query guess once mis-parsed
    // ('-' is Lucene NOT) and this must never delete by a guessed query again.
    const allStreams = (await api('GET', '/api/streams?page=1&page_size=200'))?.streams || [];
    for (const el of allStreams) {
      if ((el.title || '').startsWith(PREFIX)) await api('DELETE', `/api/streams/${el.id}`);
    }
    const allViews = (await api('GET', '/api/dashboards?page=1&page_size=200'))?.elements || [];
    for (const el of allViews) {
      if ((el.title || '').startsWith(PREFIX)) await api('DELETE', `/api/views/${el.id}`);
    }
    const left = ((await api('GET', '/api/streams?page=1&page_size=200'))?.streams || []).filter((s) =>
      (s.title || '').startsWith(PREFIX),
    );
    console.log('cleanup: sweep streams left =', left.length);
  }

  fs.writeFileSync('/tmp/i18n_mutate_report.json', JSON.stringify(findings, null, 1));
  const by = (k) => findings.filter((f) => f.kind === k);
  console.log(`\nLEAK ${by('LEAK').length} | RAW ${by('RAW').length} | KEPT ${by('KEPT').length}`);
  await browser.close();
})();
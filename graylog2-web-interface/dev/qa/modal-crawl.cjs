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

// Discovery mode: node dev/qa/modal-crawl.cjs discover <route> [locale]
// Enumerates the page-level controls of a route, clicks each non-destructive
// one, and reports which open a modals (with harvest), navigate, or do
// nothing. Output is a promotion list for TRIGGERS above: take the DISCOVERED
// lines, find the catalog key of the trigger text, add the entry.
// State-changing verbs in all four harness locales — a localized control
// that slips past an English-only blacklist once hung the renderer (the pl
// "Wstrzymaj przetwarzanie wiadomości" node-pause button). Over-blocking is
// fine: a skipped control is logged, never an error.
const DESTRUCTIVE_RE =
  /delete|remove|launch|stop|start|pause|resume|terminate|purge|destroy|logout|save|submit|close|sign out|wstrzymaj|zatrzymaj|wznów|wznow|uruchom|uruchamiaj|disable|enable|wyłącz|włącz|entfernen|löschen|starten|beenden|deaktivier|aktivier|stoppen|supprimer|démarrer|demarrer|arrêter|arretez|désactiver|desactiver|activer|redémarrer|redemarrer/i;

async function discoverMode(route, locale) {
  const en = loadCatalog('en-US');
  const dirTag = { en: 'en-US', de: 'de-DE', fr: 'fr-FR', pl: 'pl-PL' }[locale];
  const cat = loadCatalog(dirTag);
  const whitelist = new Set(WHITELIST[locale] || []);
  const browser = await puppeteer.launch({
    executablePath: resolveChrome(),
    headless: 'new',
    protocolTimeout: 300000,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await login(page, { locale });
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(3000);

  const controls = await page.evaluate(() => {
    const visible = (el) => el.getClientRects().length > 0;
    const out = [];
    for (const el of document.querySelectorAll('button, a[role="button"], a')) {
      if (el.closest('header') || !visible(el) || el.disabled) continue;
      // External / new-tab links (e.g. documentation) are not in-page
      // surfaces: clicking them opens a tab that pollutes the run, and their
      // "menus" are other sites — exclude from the control set.
      if (el.tagName === 'A' && (el.target === '_blank' || (el.href && !el.href.startsWith(location.origin)))) continue;
      const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50);
      if (!text || text.length < 3) continue;
      if (/^[a-z_]+$/.test(text)) continue; // material ligature icons
      if (/^\d+$/.test(text)) continue; // pagination
      out.push(text);
    }
    return Array.from(new Set(out));
  });
  console.log('DISCOVER', route, locale, '-', controls.length, 'page-level controls');

  const findings = { discovered: [], navigates: [], noModal: [], skipped: [] };
  // classify what happened after clicking a control: modal (harvest +
  // candidates + Escape), navigation (goBack), or nothing.
  const classifyAfterClick = async (label, urlBefore) => {
    await sleep(1300);
    const modalInfo = await page.evaluate(() => {
      // Mantine keeps empty .mantine-Modal-root portal containers in the DOM
      // on some pages (visible rects, no text) — require actual content so
      // they don't false-positive every classification.
      const root = Array.from(document.querySelectorAll('.mantine-Modal-root, [role="dialog"], .modal')).find(
        (el) => el.getClientRects().length > 0 && (el.textContent || '').trim().length > 0,
      );
      if (!root) return null;
      const visible = (el) => {
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0;
      };
      const texts = [];
      const attrs = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const t = walker.currentNode.textContent.trim();
        if (!t || t.length < 4) continue;
        const el = walker.currentNode.parentElement;
        if (!el || !visible(el)) continue;
        const ctl = el.closest('button, a');
        if (ctl && (ctl.textContent || '').trim() === t) continue;
        texts.push(t);
      }
      for (const attr of ['title', 'aria-label', 'placeholder']) {
        for (const el of root.querySelectorAll(`[${attr}]`)) {
          const v = (el.getAttribute(attr) || '').trim();
          if (v && v.length >= 4 && visible(el)) attrs.push(v);
        }
      }
      return { texts, attrs };
    });
    if (modalInfo) {
      const candidates = Array.from(new Set([...modalInfo.texts, ...modalInfo.attrs]))
        .filter((t) => !whitelist.has(t) && !KEY_RE.test(t) && en.byValue[t] && !cat.values.has(t));
      findings.discovered.push({ trigger: label, candidates });
      console.log('DISCOVERED', JSON.stringify(label), '-> modal;', candidates.length, 'candidate(s)');
      for (const c of candidates) console.log('  CANDIDATE', JSON.stringify(c.slice(0, 80)));
      // validation-error harvest: focus+blur each input — the touched pattern
      // renders field errors without any submit, so this is side-effect-safe
      // on every form. (The earlier empty-submit approach could never fire on
      // disabled-submit forms — FleetFormModal gates its submit on isValid —
      // and carried a side-effect risk on marker-less forms; blur removes
      // both problems.)
      try {
        const touchedCount = await page.evaluate(() => {
          const dlg = Array.from(document.querySelectorAll('.mantine-Modal-root, [role="dialog"], .modal')).find(
            (el) => el.getClientRects().length > 0 && (el.textContent || '').trim().length > 0,
          );
          if (!dlg) return 0;
          let n = 0;
          for (const el of dlg.querySelectorAll('input, textarea')) {
            if (el.getClientRects().length === 0 || el.disabled || el.type === 'hidden') continue;
            el.focus();
            el.blur();
            n += 1;
          }
          return n;
        });
        console.log('  VALIDATION-CHECK', JSON.stringify(label), 'inputs-touched=' + touchedCount);
        if (touchedCount > 0) {
          await sleep(900);
          const errors = await page.evaluate(() => {
            const dlg = Array.from(document.querySelectorAll('.mantine-Modal-root, [role="dialog"], .modal')).find(
              (el) => el.getClientRects().length > 0 && (el.textContent || '').trim().length > 0,
            );
            if (!dlg) return [];
            const out = [];
            for (const el of dlg.querySelectorAll('[class*="error"], [class*="invalid"], [role="alert"], .has-error')) {
              const t = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 100);
              if (t && t.length >= 4) out.push(t);
            }
            return Array.from(new Set(out));
          });
          const valCandidates = errors.filter((t) => !whitelist.has(t) && !KEY_RE.test(t) && en.byValue[t] && !cat.values.has(t));
          console.log('  VALIDATION', errors.length, 'error string(s);', valCandidates.length, 'candidate(s)');
          for (const c of valCandidates) console.log('  CANDIDATE', JSON.stringify(c.slice(0, 80)));
          if (valCandidates.length) findings.discovered.push({ trigger: `${label} (validation)`, candidates: valCandidates });
        }
      } catch (e) {
        console.log('  VALIDATION-FAIL', String(e.message).slice(0, 60));
      }
      await page.keyboard.press('Escape');
      await sleep(700);
      // make sure the modal actually closed before the next control: a
      // lingering modal would false-positive every subsequent classification
      const stillOpen = await page
        .waitForFunction(
          () => {
            const r = Array.from(document.querySelectorAll('.mantine-Modal-root, [role="dialog"], .modal')).find(
              (el) => el.getClientRects().length > 0 && (el.textContent || '').trim().length > 0,
            );
            return !r;
          },
          { timeout: 3000 },
        )
        .then(() => false)
        .catch(() => true);
      if (stillOpen) {
        console.log('  NOTE modal still open after Escape; forcing close');
        await page.evaluate(() => {
          const r = Array.from(document.querySelectorAll('.mantine-Modal-root, [role="dialog"], .modal')).find(
            (el) => el.getClientRects().length > 0 && (el.textContent || '').trim().length > 0,
          );
          const btn = r && Array.from(r.querySelectorAll('button')).find((b) => /cancel|close|abbrechen|annuler|anuluj|schlie/i.test((b.textContent || '').trim()) || (b.getAttribute('aria-label') || '').match(/close/i));
          if (btn) btn.click();
        });
        await sleep(700);
      }
      if (page.url() !== urlBefore) console.log('  NOTE url changed after Escape:', page.url());
    } else if (page.url() !== urlBefore) {
      findings.navigates.push(label);
      console.log('NAVIGATES', JSON.stringify(label));
      // harvest the navigated surface too: tab pages and sub-pages are where
      // leaks hide (e.g. the node-detail tabs) — scan body text + attributes
      try {
        await sleep(1500);
        const { texts, attrs } = await page.evaluate(() => {
          const visible = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0; };
          const texts = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const t = walker.currentNode.textContent.trim();
            if (!t || t.length < 4) continue;
            const el = walker.currentNode.parentElement;
            if (!el || !visible(el)) continue;
            const ctl = el.closest('button, a');
            if (ctl && (ctl.textContent || '').trim() === t) continue;
            texts.push(t);
          }
          const attrs = [];
          for (const attr of ['title', 'aria-label', 'placeholder']) {
            for (const el of document.querySelectorAll(`[${attr}]`)) {
              const v = (el.getAttribute(attr) || '').trim();
              if (v && v.length >= 4 && visible(el)) attrs.push(v);
            }
          }
          return { texts, attrs };
        });
        const candidates = Array.from(new Set([...texts, ...attrs]))
          .filter((t) => !whitelist.has(t) && !KEY_RE.test(t) && en.byValue[t] && !cat.values.has(t));
        if (candidates.length) {
          findings.discovered.push({ trigger: `${label} (navigated)`, candidates });
          console.log('  NAV-SURFACE', JSON.stringify(label), '->', candidates.length, 'candidate(s)');
          for (const c of candidates) console.log('  CANDIDATE', JSON.stringify(c.slice(0, 80)));
        } else {
          console.log('  NAV-SURFACE', JSON.stringify(label), '-> clean');
        }
      } catch (e) {
        console.log('  NAV-HARVEST-FAIL', String(e.message).slice(0, 60));
      }
      await page.goBack({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      await sleep(1500);
    } else {
      findings.noModal.push(label);
      console.log('NO-MODAL', JSON.stringify(label));
      // dropdown contents: a menu that opened without a modal still carries
      // labels (column pickers, page-size menus, "more" menus) — harvest them.
      // Wait for a popover/menu to appear first; NO-POPOVER means the click
      // never opened one (timing or click-target issue).
      try {
        // Wait for NEW menu-like content — the harvest condition itself — so
        // NO-POPOVER means the click genuinely opened nothing (the old wait
        // matched pre-existing menus and was always true). Evaluate-based
        // polling, not waitForFunction: after a re-navigation waitForFunction
        // proved unreliable (bisected 2026-12-26 — timed out on elements a
        // direct evaluate finds immediately).
        let newMenuUp = false;
        for (let i = 0; i < 6 && !newMenuUp; i++) {
          newMenuUp = await page.evaluate(() => {
            const inMenu = (el) => {
              for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                if (/popover|dropdown|menu/i.test((p.className || '').toString())) return true;
              }
              return false;
            };
            return Array.from(document.querySelectorAll('button, li, [role="option"], [role="menuitem"]')).some(
              (el) => el.getClientRects().length > 0 && !el.closest('header') && !el.hasAttribute('data-qa-pre') && inMenu(el),
            );
          });
          if (!newMenuUp) await sleep(500);
        }
        if (!newMenuUp) {
          console.log('  NO-POPOVER after click');
          const diag = await page.evaluate(() => {
            const inMenu = (el) => {
              for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                if (/popover|dropdown|menu/i.test((p.className || '').toString())) return true;
              }
              return false;
            };
            const all = Array.from(document.querySelectorAll('button, li, [role="option"], [role="menuitem"]')).filter(
              (el) => el.getClientRects().length > 0 && !el.closest('header'),
            );
            const menus = Array.from(
              document.querySelectorAll('[class*="Menu-dropdown"], [role="menu"], [class*="dropdown-menu"], [class*="popover"], [class*="Popover"]'),
            );
            return {
              menuContainers: menus.map((m) => ({
                cls: (m.className || '').toString().slice(0, 40),
                btns: m.querySelectorAll('button').length,
                marked: m.querySelectorAll('button[data-qa-pre]').length,
                h: m.offsetHeight,
              })),
              visibleInteractive: all.length,
              unmarkedInMenu: all.filter((el) => !el.hasAttribute('data-qa-pre') && inMenu(el)).length,
              markedInMenu: all.filter((el) => el.hasAttribute('data-qa-pre') && inMenu(el)).length,
            };
          });
          console.log('  DIAG', JSON.stringify(diag));
        }
        // menu/dropdown content renders differently per widget: role-based
        // menuitems (Bootstrap), and BUTTONs inside Mantine popovers (the
        // column picker) — match by container class (case-insensitive) too
        const menuItems = await page.evaluate(() => {
          const inMenu = (el) => {
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
              if (/popover|dropdown|menu/i.test((p.className || '').toString())) return true;
            }
            return false;
          };
          const out = [];
          for (const el of document.querySelectorAll('button, li, [role="option"], [role="menuitem"]')) {
            if (el.getClientRects().length === 0 || el.closest('header')) continue;
            if (el.hasAttribute('data-qa-pre')) continue; // marked pre-click: not new
            if (!inMenu(el)) continue;
            const t = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60);
            if (t && t.length >= 4) out.push(t);
          }
          const uniq = Array.from(new Set(out));
          document.querySelectorAll('[data-qa-pre]').forEach((el) => el.removeAttribute('data-qa-pre'));
          return uniq;
        });
        const menuCandidates = menuItems.filter((t) => !whitelist.has(t) && !KEY_RE.test(t) && en.byValue[t] && !cat.values.has(t));
        if (menuItems.length) {
          console.log('  MENU-ITEMS', menuItems.length, menuCandidates.length ? `(${menuCandidates.length} candidate(s))` : '(clean)', JSON.stringify(menuItems.slice(0, 8)));
          for (const c of menuCandidates) console.log('  CANDIDATE', JSON.stringify(c.slice(0, 80)));
          if (menuCandidates.length) findings.discovered.push({ trigger: `${label} (menu)`, candidates: menuCandidates });
        }
      } catch (e) {
        console.log('  MENU-HARVEST-FAIL', String(e.message).slice(0, 60));
      }
      await page.keyboard.press('Escape').catch(() => {});
      await sleep(400);
    }
  };
  // --bulk: this UI's row-action idiom is bulk selection (checkbox ->
  // "Bulk actions" -> menu), not per-row dropdowns. Select the first row,
  // open the bulk menu, and classify its non-destructive items.
  if (process.argv.includes('--bulk')) {
    const hasBox = await page.evaluate(() => {
      const box = document.querySelector('tbody tr input[type="checkbox"]');
      if (!box) return false;
      box.click();
      return true;
    });
    if (!hasBox) {
      console.log('NO-CHECKBOXES', route, '- nothing to bulk-select');
    } else {
      await sleep(900);
      const bulkOpened = await page.evaluate(() => {
        const re = /bulk actions|massenaktionen|akcje masowe|actions groupées/i;
        const b = Array.from(document.querySelectorAll('button')).find((x) => x.getClientRects().length > 0 && !x.disabled && re.test((x.textContent || '').trim()));
        if (!b) return false;
        b.click();
        return true;
      });
      if (!bulkOpened) {
        console.log('NO-BULK-BUTTON', route);
      } else {
        await sleep(900);
        const items = await page.evaluate(() =>
          Array.from(
            new Set(
              Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] li'))
                .filter((el) => el.getClientRects().length > 0)
                .map((el) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50))
                .filter((t) => t && t.length >= 3),
            ),
          ),
        );
        console.log('BULK-MENU', route, '-', items.length, 'item(s):', items.join(' | ') || '(none)');
        for (const item of items) {
          if (DESTRUCTIVE_RE.test(item)) {
            findings.skipped.push(item);
            console.log('SKIP-DESTRUCTIVE(bulk)', JSON.stringify(item));
            continue;
          }
          // the menu closes when an item is clicked; reopen it only when the
          // item is not currently visible (clicking the toggle while open
          // would close it and lose the item)
          const itemVisible = await page.evaluate((t) =>
            Boolean(
              Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] li')).find(
                (x) => x.getClientRects().length > 0 && (x.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50) === t,
              ),
            ),
            item,
          );
          if (!itemVisible) {
            const reopened = await page.evaluate(() => {
              const re = /bulk actions|massenaktionen|akcje masowe|actions groupées/i;
              const b = Array.from(document.querySelectorAll('button')).find((x) => x.getClientRects().length > 0 && !x.disabled && re.test((x.textContent || '').trim()));
              if (!b) return false;
              b.click();
              return true;
            });
            if (!reopened) {
              console.log('NO-REOPEN(bulk) — selection likely cleared');
              break;
            }
            await sleep(900);
          }
          const urlBefore = page.url();
          const ok = await page.evaluate((t) => {
            const el = Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] li')).find(
              (x) => x.getClientRects().length > 0 && (x.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50) === t,
            );
            if (!el) return false;
            el.click();
            return true;
          }, item);
          if (!ok) {
            console.log('GONE(bulk)', JSON.stringify(item));
            continue;
          }
          await classifyAfterClick(`bulk > ${item}`, urlBefore);
        }
        await page.keyboard.press('Escape');
        await sleep(500);
      }
    }
    console.log('SUMMARY(bulk)', route, 'discovered:', findings.discovered.length, 'navigates:', findings.navigates.length, 'no-modal:', findings.noModal.length, 'skipped-destructive:', findings.skipped.length);
    await browser.close();
    return;
  }

  let firstControl = true;
  for (const text of controls) {
    if (DESTRUCTIVE_RE.test(text)) {
      findings.skipped.push(text);
      console.log('SKIP-DESTRUCTIVE', JSON.stringify(text));
      continue;
    }
    // one misbehaving control must not kill the run (a hung evaluate once
    // took down the whole node-page sweep)
    try {
    // State isolation: the modal cycle can pollute the page so later
    // dropdown clicks don't open popovers — re-navigate between controls.
    if (!firstControl) {
      await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      // Settle: the control poll can catch elements in React's first render
      // pass (pre-hydration) — clicking a half-mounted tree does nothing.
      // A short settle lets the tree finish mounting before we touch it
      // (bisected 2026-12-26: settle+pre-mark+click works, poll-only fails).
      await sleep(2500);
    }
    firstControl = false;
    // Control freshness: the control-set varies with load timing — poll for
    // THIS control's button before clicking. Evaluate-based polling, not
    // waitForFunction: with an argument after a re-navigation, waitForFunction
    // timed out on elements a direct evaluate finds (bisected 2026-12-26).
    let controlPresent = false;
    for (let i = 0; i < 20 && !controlPresent; i++) {
      controlPresent = await page.evaluate((t) =>
        Array.from(document.querySelectorAll('button, a[role="button"], a')).some(
          (x) =>
            !x.closest('header') && x.getClientRects().length > 0 && !x.disabled &&
            (x.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50) === t,
        ),
        text,
      );
      if (!controlPresent) await sleep(1000);
    }
    if (!controlPresent) {
      console.log('GONE(control)', JSON.stringify(text));
      continue;
    }
    // Pre-mark truly visible menu-like elements so the NO-MODAL harvest can
    // diff: only NEWLY visible items (the dropdown the click opened) are
    // harvested. checkVisibility (not just rects): Mantine keeps closed
    // dropdown content mounted with visibility:hidden — rects exist, so a
    // rects-only check marks the pre-rendered items and the open-menu diff
    // then finds nothing (bisected 2026-12-26: mantine-Menu-dropdown, 18
    // items, all pre-marked before the click).
    await page.evaluate(() => {
      document.querySelectorAll('[role="menuitem"], li, button, [role="option"]').forEach((el) => {
        if (el.getClientRects().length > 0 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) {
          el.setAttribute('data-qa-pre', '1');
        }
      });
    });
    const urlBefore = page.url();
    const clicked = await page.evaluate((t) => {
      const el = Array.from(document.querySelectorAll('button, a[role="button"], a')).find(
        (x) => !x.closest('header') && x.getClientRects().length > 0 && !x.disabled &&
          (x.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50) === t,
      );
      if (!el) return false;
      el.click();
      return true;
    }, text);
    if (!clicked) {
      console.log('GONE', JSON.stringify(text));
      continue;
    }
    await classifyAfterClick(text, urlBefore);
    } catch (e) {
      console.log('CONTROL-FAIL', JSON.stringify(text), String(e.message).slice(0, 70));
      await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      await sleep(2000);
    }
  }

  // Row-level icon actions: table rows carry icon buttons whose labels are
  // material ligatures (skipped in the page-level enumeration). Probe the
  // first 2 rows' icons; destructive ligature names are never clicked.
  // after goBack cycles the table re-mounts asynchronously — wait for it
  await page
    .waitForFunction(() => document.querySelectorAll('tbody tr').length > 0, { timeout: 8000 })
    .catch(() => {});
  const iconRowCount = await page.evaluate(() => Math.min(document.querySelectorAll('tbody tr').length, 2));
  const ICON_DESTRUCTIVE_RE = /delete|remove|trash|stop|pause|close|disable|delet|entfernen|löschen|usuń|usun|supprimer|stoppen|arrêter|wstrzymaj|zatrzymaj/i;
  for (let r = 0; r < iconRowCount; r++) {
    // row action buttons are often hidden until the row is hovered
    await page.hover(`tbody tr:nth-child(${r + 1})`).catch(() => {});
    await sleep(400);
    const icons = await page.evaluate((idx) => {
      const tr = document.querySelectorAll('tbody tr')[idx];
      if (!tr) return [];
      return Array.from(
        new Set(
          Array.from(tr.querySelectorAll('button'))
            .filter((b) => b.getClientRects().length > 0 && !b.disabled)
            .map((b) => (b.textContent || '').trim())
            .filter((t) => /^[a-z_]+$/i.test(t)),
        ),
      );
    }, r);
    console.log('ROW-ICONS', r, JSON.stringify(icons));
    for (const icon of icons) {
      if (ICON_DESTRUCTIVE_RE.test(icon)) {
        console.log('SKIP-DESTRUCTIVE(icon)', JSON.stringify(icon));
        findings.skipped.push(icon);
        continue;
      }
      const urlBefore = page.url();
      const ok = await page.evaluate((idx, name) => {
        const tr = document.querySelectorAll('tbody tr')[idx];
        if (!tr) return false;
        const b = Array.from(tr.querySelectorAll('button')).find((x) => (x.textContent || '').trim() === name && x.getClientRects().length > 0 && !x.disabled);
        if (!b) return false;
        b.click();
        return true;
      }, r, icon);
      if (!ok) {
        console.log('GONE(icon)', JSON.stringify(icon));
        continue;
      }
      await classifyAfterClick(`row[${r}] icon:${icon}`, urlBefore);
    }
  }

  // v2: row action menus. Table rows expose a trailing menu button; open the
  // menu of up to 6 rows and classify each item like a page-level control.
  // Items are classified once per unique text (row menus repeat per row);
  // destructive items are never clicked.
  const rowCount = await page.evaluate(() => document.querySelectorAll('tbody tr').length);
  const menuItemsSeen = new Set();
  for (let r = 0; r < Math.min(rowCount, 6); r++) {
    // Pre-mark the menu-ish elements that are VISIBLE before opening the row
    // dropdown, so the enumeration below can diff: only items that NEWLY
    // became visible (the dropdown) are classified. Marking only the visible
    // ones keeps hidden pre-rendered dropdown items unmarked; header/nav and
    // row-content lists are excluded from enumeration anyway.
    await page.evaluate(() => {
      document
        .querySelectorAll('[role="menuitem"], [role="menu"] li, [class*="menu"] li, ul li')
        .forEach((el) => {
          if (el.getClientRects().length > 0 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) {
            el.setAttribute('data-qa-pre', '1');
          }
        });
    });
    const opened = await page.evaluate((idx) => {
      const tr = document.querySelectorAll('tbody tr')[idx];
      if (!tr) return false;
      const btns = Array.from(tr.querySelectorAll('button')).filter((b) => b.getClientRects().length > 0 && !b.disabled);
      if (!btns.length) return false;
      btns[btns.length - 1].click();
      return true;
    }, r);
    if (!opened) {
      await page.evaluate(() => document.querySelectorAll('[data-qa-pre]').forEach((el) => el.removeAttribute('data-qa-pre')));
      continue;
    }
    await sleep(900);
    const items = await page.evaluate(() =>
      Array.from(
        new Set(
          Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] li, [class*="menu"] li, ul li'))
            .filter((el) => el.getClientRects().length > 0 && !el.hasAttribute('data-qa-pre') && !el.closest('header') && !el.closest('nav'))
            .map((el) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50))
            .filter((t) => t && t.length >= 3 && !/^[a-z_]+$/.test(t)),
        ),
      ),
    );
    await page.evaluate(() => document.querySelectorAll('[data-qa-pre]').forEach((el) => el.removeAttribute('data-qa-pre')));
    for (const item of items) {
      if (menuItemsSeen.has(item)) continue;
      menuItemsSeen.add(item);
      if (DESTRUCTIVE_RE.test(item)) {
        findings.skipped.push(item);
        console.log('SKIP-DESTRUCTIVE(row)', JSON.stringify(item));
        continue;
      }
      // re-open this row's menu and click the item
      const ok = await page.evaluate((idx) => {
        const tr = document.querySelectorAll('tbody tr')[idx];
        if (!tr) return false;
        const btns = Array.from(tr.querySelectorAll('button')).filter((b) => b.getClientRects().length > 0 && !b.disabled);
        if (!btns.length) return false;
        btns[btns.length - 1].click();
        return true;
      }, r);
      if (!ok) continue;
      await sleep(900);
      const urlBefore = page.url();
      const itemClicked = await page.evaluate((t) => {
        const el = Array.from(document.querySelectorAll('[role="menuitem"], [role="menu"] li, [class*="menu"] li, ul li')).find(
          (x) => x.getClientRects().length > 0 && !x.closest('header') && !x.closest('nav') &&
            (x.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50) === t,
        );
        if (!el) return false;
        el.click();
        return true;
      }, item);
      if (!itemClicked) {
        console.log('GONE(row)', JSON.stringify(item));
        await page.keyboard.press('Escape').catch(() => {});
        await sleep(400);
        continue;
      }
      await classifyAfterClick(`row[${r}] > ${item}`, urlBefore);
    }
    await page.keyboard.press('Escape');
    await sleep(500);
  }
  console.log('SUMMARY', route, 'discovered:', findings.discovered.length, 'navigates:', findings.navigates.length, 'no-modal:', findings.noModal.length, 'skipped-destructive:', findings.skipped.length);
  await browser.close();
}

(async () => {
  if (process.argv[2] === 'discover') {
    const locale = ['en', 'de', 'fr', 'pl'].includes(process.argv[4]) ? process.argv[4] : 'en';
    await discoverMode(process.argv[3] || '/streams', locale);
    return;
  }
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

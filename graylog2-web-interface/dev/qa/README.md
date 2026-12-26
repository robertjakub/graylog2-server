# Visual-QA harness

Headless-Chrome tools that smoke-test the running dev stack's UI. They complement
the jest/RTL suites (which cover component behavior): these cover *rendered*
behavior — dead routes, crash boundaries, untranslated texts, and create/delete
round-trips against real backend state.

## Prerequisites

- The dev stack up (`../../dev-start.md`): containers, backend on `:9000`,
  frontend dev server on `:8080`. Override with `QA_BASE_URL`.
- Chrome for Testing: `npx puppeteer browsers install chrome` (lands in
  `.cache/puppeteer/`, git-ignored). `PUPPETEER_EXECUTABLE_PATH` overrides
  resolution. **No Edge on purpose** (maintainer preference).

## Tools

| script | what it does |
| --- | --- |
| `yarn qa:crawl` / `yarn qa:crawl:pl` | visit every route harvested from the live nav menus; screenshot each; report crashes. For non-en locales also flag untranslated texts (see below) |
| `yarn qa:crud` | create → verify → delete a `qa-crud-*` stream; self-cleaning, warns loudly on leftovers. Other entities: `node dev/qa/crud.cjs <streams\|dashboards\|all>` (dashboards WIP, see below) |

Direct invocation: `node dev/qa/crawl.cjs [en|de|fr|pl]`, `node dev/qa/crud.cjs [streams|dashboards|all] [locale]`.

## Untranslated detection

For non-en locales, visible text nodes that exactly match an **en-US catalog
value** while the target locale's catalog has no value equal to it are reported
as candidates (`untranslated-candidates.json` in the output dir). Key-like
strings (`streams.delete.title`) are reported separately. Two filters keep the
signal clean:

- `KEY_RE` only matches dot-separated purely-alphabetic words, so data values
  (hostnames, `org.graylog.*` FQCNs, sizes, UUIDs) are not flagged as keys;
- a per-locale `WHITELIST` in `crawl.cjs` holds product names (`Content Packs`,
  maintainer decision 2026-12-25) and loanwords awaiting reviewer ratification
  (pl `Load balancer`) — drop an entry once the catalog value changes.

### Reading the candidate list

Candidates are *leads*, not verdicts. The 2026-12-26 pl-PL crawl's 26
candidates decomposed into: backend-provided content (the Graylog Security
demo dashboard's titles and feature bullets, collector input-type titles,
index-set names), library-formatted strings (`seconds`/`days` come from
moment's `humanize()`, see `src/i18n/IDEAs.md`), marketing/product names, and
icon ligatures (since filtered). Spot-check each candidate against the source
before whitelisting or fixing; never bulk-whitelist, because the list also
carries genuine signals.

Known false positive to ignore: `/api-browser` fails with `Unexpected token '<'`
(dev-server SPA fallback serves `index.html` for the auxiliary entry's missing
lazy chunk — pre-existing, see the `dev-start.md` cheat-sheet).

## CRUD driver contract

Entities are created with a unique `qa-crud-<entity>-<stamp>` name, verified,
then deleted through the real UI (bulk-select → Bulk actions → Delete →
ConfirmDialog). Cleanup always runs; a leftover entity prints a `WARNING` with
its name and URL and makes the run exit non-zero. Adding an entity = one entry
in `ADAPTERS` (`create` / `verify` / `remove`); selector failures dump the URL,
buttons, inputs and a body snippet to make iteration fast.

Coverage: **streams** works end-to-end. **dashboards**, **inputs** and
sources/fleets are WIP; probe findings from 2026-12-26 headless runs:

- **dashboards**: `/dashboards/new` opens the dashboard *editor* — no title
  input anywhere; the title shows in the breadcrumb as "Unsaved Dashboard".
  The toolbar has `Save` / `Save as` buttons, but a headless click on `Save`
  produced no dialog and no inputs within the wait window (possibly disabled
  until the dashboard has widgets, or a portal modal). Interactive
  investigation needed before `create()` can work.
- **inputs**: clicking `Launch new input` on `/system/inputs` produced neither
  a modal nor a route change within the wait window; the page's
  `react-select-*` input is the table's type *filter*, not a wizard select.
  Row actions are `Stop input` / `More`. Re-probe with longer waits and a
  `[role="dialog"]` check before writing the adapter.
- **sources/fleets**: not probed yet.

These are documented leads, not silently skipped gaps: each needs one more
probe cycle before an adapter lands.

Dev-server note: create forms and editors are lazy chunks; on a cold dev server
they compile for seconds to minutes, so the driver waits on route/input
conditions with 90 s timeouts rather than fixed sleeps.

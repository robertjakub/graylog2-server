# Visual-QA harness

Headless-Chrome tools that smoke-test the running dev stack's UI. They complement
the jest/RTL suites (which cover component behavior): these cover *rendered*
behavior — dead routes, crash boundaries, untranslated texts, and create/delete
round-trips against real backend state.

## Prerequisites

- The dev stack up: MongoDB + OpenSearch containers running, backend on
  `:9000`, frontend dev server on `:8080` (it proxies `/api` to the backend).
  Setup: `../../../dev/README.md`. Override the base URL with `QA_BASE_URL`.
- Chrome for Testing: `npx puppeteer browsers install chrome` (lands in
  `.cache/puppeteer/`, git-ignored). `PUPPETEER_EXECUTABLE_PATH` overrides
  resolution. **No Edge on purpose** (maintainer preference).

## Tools

| script | what it does |
| --- | --- |
| `yarn qa:crawl` / `yarn qa:crawl:pl` | visit every route harvested from the live nav menus; screenshot each; report crashes. For non-en locales also flag untranslated texts (see below) |
| `yarn qa:crud` | create → verify → delete a `qa-crud-*` stream **and** dashboard (default run); self-cleaning, warns loudly on leftovers. Other entities: `node dev/qa/crud.cjs <streams\|dashboards\|inputs\|searches\|fleets\|all>` |

Direct invocation: `node dev/qa/crawl.cjs [en|de|fr|pl]`, `node dev/qa/crud.cjs [streams|dashboards|inputs|searches|fleets|all] [locale]`.

## Untranslated detection

For non-en locales, visible text nodes that exactly match an **en-US catalog
value** while the target locale's catalog has no value equal to it are reported
as candidates (`untranslated-candidates.json` in the output dir). Key-like
strings (`streams.delete.title`) are reported separately. Since 2026-12-26 the
harvest also covers **attributes** — `title`, `aria-label`, `placeholder` on
visible elements — through the same whitelist / `KEY_RE` / catalog-value
pipeline, because strings that never render as text (tooltips, sr-only labels,
search boxes) are invisible to the text walker: `InteractableModal`'s raw
`title="Close"` sat on 45 routes unseen until this pass. Candidates carry their
provenance in a `via` field (`text`, `attr`, or both). Attribute literals that
match no en-US catalog value stay invisible — the `byValue` gate is what keeps
dynamic values (timestamps, ids) out of the list — so source-level detection
plus recon still cover that class.

Two filters keep the signal clean:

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

The 2026-12-26 attribute-harvest triage (21 candidates) decomposed into four
classes: **backend-provided** (index-set and input-type names, dashboard
widget titles, node lifecycle states, security demo statuses and nine raw demo
keys — nothing the web UI can fix); **module-scope label constants** rendered
raw (`security/bindings.ts` tab descriptions, `ClusterConfigurationNodes`
node-type labels — the documented raw-constants class, queued as a sweep
batch); **interpolated JSX text** (the datanode-migration intro — a raw
sentence split by `{productName}` children, invisible to R1/R2 and now
documented in the detector header; fixed 2026-12-26); and **transient
mid-render residue** (the four former leads — "Authentication", "User",
"Security", "Node" — report `NOT-FOUND` from the crawler's own `where` pass:
present during harvest, gone milliseconds later; not leaks).
Genuine frontend leaks found by the same pass and fixed: `Pagination`'s six
raw a11y strings and `InteractableModal`'s `title="Close"`. Since the
2026-12-26 instrumentation pass every candidate also carries a `where`
descriptor (element tag/class per route, text or attribute), so triage reads
the answer instead of probing by hand.

Known false positive to ignore: `/api-browser` fails with `Unexpected token '<'`
(the dev-server SPA fallback serves `index.html` for the auxiliary entry's
missing lazy chunk — pre-existing).

## Modal sweep (interaction-gated surfaces)

`node dev/qa/modal-crawl.cjs [locale]` opens create surfaces that only exist `sweepSections` mode (2026-12-26) discovers the 13 /system/configurations sub-routes at runtime and harvests each section modal. An `autoOpen` trigger type covers routes that mount the modal on load (e.g. /system/index_sets/create). A `discover <route> [locale]` mode enumerates a route's page-level controls and classifies them (modal / navigate / no-op) as a TRIGGERS promotion list. v2 also enumerates table row action menus and harvests navigated surfaces (NAV-SURFACE); the destructive blacklist covers all four harness locales. Row menus: this UI uses bulk selection instead, so the row path stays dormant on probed pages. `--bulk` exercises the bulk-action menu directly (select first row -> Bulk actions -> classify items). Discover also harvests dropdown contents (menu items of NO-MODAL controls — proven 2026-12-26: /streams Columns picker 18 items, More menu 9, all clean; the discover-context click needs evaluate-polling, a post-re-navigation settle, and exclusion of external/target=_blank links), validation errors (focus+blur touched-field triggers on modals with detectable required fields), and row-level icon actions; crud runs capture toasts via a read-only MutationObserver.
after a click — the class that escaped every static gate (the
CreateEventDefinitionModal leak was found by hand). For each curated trigger
it clicks the trigger (text resolved per locale from the catalog via
`loadCatalog().byKey`), waits for the modal (Mantine portal /
`[role=dialog]`), harvests its visible text and title/aria-label/placeholder
attributes through the same whitelist / KEY_RE / en-US-catalog-value pipeline
as the crawler, then closes with Escape.

Triggers are added only after a CRUD/probe cycle has proven the flow
end-to-end; the pilot covers `/system/collectors/fleets` → "Create fleet"
(FleetFormModal). Lessons baked in: the trigger may render as `<a>` rather
than `<button>` depending on breakpoint, and async pages need a
`waitForFunction` on the trigger instead of a fixed sleep. The WHITELIST is
mirrored from crawl.cjs — keep the two in sync.

## CRUD driver contract

Entities are created with a unique `qa-crud-<entity>-<stamp>` name, verified,
then deleted through the real UI (bulk-select → Bulk actions → Delete →
ConfirmDialog). Cleanup always runs; a leftover entity prints a `WARNING` with
its name and URL and makes the run exit non-zero. Adding an entity = one entry
in `ADAPTERS` (`create` / `verify` / `remove`); selector failures dump the URL,
buttons, inputs and a body snippet to make iteration fast.

Coverage: **streams**, **dashboards**, **inputs**, **searches**, **fleets**,
**notifications**, **event definitions** and **lookup tables** all work
end-to-end (2026-12-26 probe cycles — the first five verified 10/10 under en,
pl, de and fr; the last three 4/4 the same day). The default run covers streams + dashboards; inputs (starts a real
GELF UDP listener, self-cleaned), searches and fleets (requires a configured
collectors setup — signing cert; unconfigured instances redirect away and fail
loudly) are opt-in. Trigger regexes carry de/pl/fr variants taken from the
catalogs, so the driver runs under any locale; the input *type* name
(`GELF UDP`) and the `configuration[title]` field are locale-independent.
**sources** have no standalone CRUD: `SourceFormModal` lives inside the fleet
detail page only (sources are fleet-scoped), so the crawl covers their
rendering and the fleets adapter covers the create/delete path that contains
them.

More 2026-12-26 lessons from the notifications/event-definitions adapters:

- **Notification types have hidden backend prerequisites**: the Email type
  fails validation with "Email transport is not configured" (plus required
  sender/recipients) on an instance without SMTP — use **HTTP Notification**
  (no infrastructure needed). Its URL allowlist is a tag input where **Enter
  commits the tag and implicitly submits the form** (an enabled submit button
  exists), which navigates to the list; the adapter falls back to an explicit
  localized submit click if that doesn't navigate.
- **Confirm-dialog buttons differ per entity**: notifications confirm with
  "Delete", event definitions with "Confirm" — read each container's
  `btnConfirmText` from the catalog instead of assuming.
- **`inputId` props render ids, not names**: the Filter & Aggregation sub-form's
  query field is `textarea#filter-query` (`inputId="filter-query"`), with no
  `name` attribute — a `[name=…]` selector silently never matches. The control
  dump (`${type}:${name || id}`) hides this ambiguity; check the source.
- **The event-definition wizard's middle steps are skippable**: only the title
  (step 1) and the condition type (step 2 — "Filter & Aggregation" is the only
  type on a bare instance, and its sub-form has no required fields) are needed;
  walk additional-details/notifications/share with Next. The summary step's
  submit button was an untranslated raw constant until 2026-12-26
  (`EventDefinitionFormControls`' `submitText` — now `translate()`-wrapped with
  `Create/Update Event Definition` keys in `server.json`).

More 2026-12-26 lessons from the lookup-tables adapter (4-step wizard):

- **Inline create modes, not dialogs**: the cache and data-adapter steps have
  "Create Cache" / "Create Data Adapter" buttons that flip the step into a
  create mode *in place* (no `[role=dialog]` ever appears).
- **Required fields hide behind disabled submits**: the cache form needs BOTH
  `title` and `name` — an empty title keeps "Create cache" disabled with no
  visible error. Same pattern for the adapter form.
- **The CSV data adapter is a server path, not an upload**: there is no
  `input[type="file"]`; the config takes `path` (+ `key_column`/`value_column`)
  pointing at the Graylog server's filesystem. On a same-host dev stack the
  driver writes the CSV to `os.tmpdir()` and references it directly.
- **Wizard buttons are translated** (Create Cache/Data Adapter/adapter/Lookup
  Table — catalog values in pages/common), so every button regex needs de/pl/fr
  variants; watch for the fr U+2019 inside single-quoted regex strings (use a
  `"…[\u2019']…"` double-quoted string or the file won't parse).

Probe lessons (why earlier headless runs produced false negatives — keep these
in mind when adding entities):

- **react-select needs a real mouse click** (`page.mouse.click` on the control's
  bounding box); synthetic `dispatchEvent` never opens the menu. Options are
  virtualized (react-window), so type a filter into the select's input first,
  then click the option by its `react-select-N-option-K` id.
- **Save dialogs are portal popovers/modals** (Mantine), not in-place forms:
  detect them by *content* (e.g. the modal containing `#title` or the expected
  body text), never as "the first `[role=dialog]`" — another modal (like the
  auto-opening Input Setup Wizard) may co-occupy the modal layer.
- **`Save` is disabled on new views** (search popover aside, the dashboard
  editor's `SaveDashboardButton` has `disabled={… || isNewView || …}`); the
  working path is `Save as` → `DashboardPropertiesModal` → `Create dashboard`.
- The input configuration form renders **inside a Mantine modal**, and its
  `Launch new input` button stays disabled until the async `fetchInputType`
  resolves — poll for `!disabled`, don't fixed-sleep.
- **Form field names/ids are data keys, never UI text**: a 2026-12-26 pl-PL
  probe caught `TitleField` deriving `name`/`id` from `t('title')`, so the
  field rendered as `configuration[tytuł]` / `…GELFUDPInput-tytuł` under pl
  (fixed in `TitleField.tsx` — stable literal; label stays translated via
  `optionableLabel`). The adapter selects the title field with a
  locale-independent fallback (`input[id$="-title"]`) as a guard.
- **`FormikInput` renders `id={name}`** (the passed `id` prop is overridden by
  the post-spread `id={name}`), so form fields must be targeted via
  `input[name="…"]`, not the id the caller passed (`id="fleet-name"` never
  reaches the DOM). The label association stays consistent (both sides get the
  field name), so it is a dead-prop wart, not an a11y break.
- **Input Setup Wizard opens automatically** after input creation when the
  feature flag is on; close it with `Escape` before touching row actions.
- **Localized matching needs typographic apostrophes**: the fr-FR catalog uses
  U+2019 (`Lancer l’entrée`, `Supprimer l’entrée`), not a straight quote —
  trigger regexes must use a `['’]` character class, or fr runs silently miss
  the button (the 2026-12-26 fr probe failed on exactly this).
- **Localized button text can collide by substring**: the de-DE launch button
  is `Neuen Input starten`, which *contains* the de-DE submit text
  `Input starten` — a loose regex clicked the launch button a second time
  instead of submitting the form (30 s timeout, no error). Anchor submit
  regexes with `^…$` exact matches.
- **Never guess trigger words — read them from the catalog**: the de-DE
  bulk-delete menu item and ConfirmDialog confirm button are `Löschen` (the
  catalog value of `Delete`), not `entfernen`; a wrong guess made every de
  cleanup fail and left entities behind. Derive trigger text from
  `src/i18n/messages/<locale>/` before writing the regex.
- **ConfirmDialog's confirm button is localized** (`translate('Confirm')`
  default, or a call-site `btnConfirmText`): match en/de/pl/fr variants
  (`confirm|bestätigen|potwierdź|confirmer|delete|…`), scoped to the
  content-matched modal.
- searches have **no overview route**: the adapter verifies/deletes through the
  same-origin views API (`/api/views`, `DELETE` needs the `X-Requested-By`
  CSRF header) — the UI create flow is the regression-sensitive part anyway.

Dev-server note: create forms and editors are lazy chunks; on a cold dev server
they compile for seconds to minutes, so the driver waits on route/input
conditions with 90 s timeouts rather than fixed sleeps.

# i18n ideas & decisions log

Durable notes for the react-intl migration (`en-US`, `de-DE`, `pl-PL`).
Companion to `STATUS.md` (state + gates) — this file records *decisions taken*
and *ideas not yet acted on*.

## Decisions

### Natural-language time range is English-only (2026-12-23)

The keyword time-range tab parses free text like "last week since monday"
through `com.joestelmach.natty` on the backend (`NaturalDateParser.java` via
`NaturalDateTesterResource`). Natty has **no Polish or German grammar support** —
only English dates are parsed.

Decision: state the limitation in the UI instead of implying the feature works
in every locale. The English source of the help text was amended to
`Specify the time frame for the search in natural language (English only).`
and translated with the caveat in `de-DE` / `pl-PL`.

- Follow-up (backend, out of scope for the web UI): add Natty language support
  or swap the parser for a locale-aware one, then drop the caveat.

### Polish number formatting follows the selected locale

`util/NumberFormatting.ts` and `InputThroughputUtils.formatCount` use
`getCurrentLocale()` from `i18n/translate.ts` instead of the browser locale,
so `1,234,567` renders as `1.234.567` (de) / `1 234 567` (pl) regardless of
the OS setting. ICU `#` in plural messages gets the same treatment for free.

### Server-provided strings are translated at render-site chokepoints

Field labels/descriptions from the server (`requested_configuration` of input
and output types) go through `configurationforms/FieldHelpers.tsx`
(`optionableLabel`, `fieldDescription`) and `EntityDataTable/TableHead.tsx`.
Unknown ids fall through to the English source via `translate()`'s id
fallback, so chokepoints are safe for arbitrary server data. New server-provided
text only needs catalog keys for the locales we ship, not code changes.

## Ideas / open work



### Dialog-render tests — EXTENDED (2026-12-25)

`StreamDeleteModal.test.tsx` is the worked-out pattern (render in
`AppIntlProvider`, force locale via localStorage, assert against
`document.body.textContent`, check for leaked `{placeholder}`). Extended to
token delete, template delete and index-set deletion (2026-12-25, see
`HISTORY.md`); the writes immediately paid for themselves with three
prop-level leaks. Stream-rule delete followed the same day (a fourth leak,
`FilterDeleteButton`); the "extractor/template import" candidates turned out
to be one target — extractor delete, which used a raw `window.confirm` (see
the section below).

### Raw-string backlog surfaced by the new detector (2026-12-25)

`dev/i18n/rawStrings.js` (TypeScript-AST scanner, rules R1/R2/R3 — see
`dev/i18n/README.md`) ran over `src` for the first time. **318 findings** —
the shape that produced all six prop-level leaks of 2026-12-25 was never
gated, and the old "long-tail drained" AST scan evidently filtered single-word
labels and template literals out of scope:

- **R1 raw-jsx-text: 142** — e.g. `<Button>Edit</Button>`, `<Button>Previous</Button>`
  (Wizard.tsx, a core shared component), `<DeleteMenuItem>Delete</DeleteMenuItem>`
  (FleetActions — the raw child *overrides* DeleteMenuItem's translated
  default). Verified real by inspection. Spread: views/ 42, pages/ 40,
  components/common/ 25, sidecars/ 24, content-packs/ 16, event-definitions/ 16,
  indices/ 15, datanode/ 13, streams/ 12, … Most labels' keys already exist
  (Edit, Close, Delete, Cancel, Next, Previous, Remove, Clear, Show, Details);
  `Reset`, `Add`, `Apply`, `View` do not.
- **R2 raw-prop-literal: 151** — dominated by `title` (97), then `aria-label`
  (15), `submitButtonText` (10), `help` (7). Mix of real leaks
  (ViewHeader's `` title={`Edit ${typeText} ${view.title} metadata`} ``,
  MoveWidgetToTabModal's ternary submit button) and borderline a11y helper
  text (AbsoluteTimeInput's `` title={`${range} hours label`} ``) — needs
  per-finding adjudication, not a bulk fix.
- **R3 native-dialog: 25** — `window.confirm`/`alert` whose argument is NOT a
  `t()`/`translate()` call. ~20 are raw strings/templates (real leaks +
  native-chrome UX in one fix); ~5 are false positives where a local helper
  (`confirmMessage(...)`) wraps translate — adjudicate, don't fix.

**Burn-down plan** (the detector is the metric; `--strict` promotes to a CI
gate once findings reach zero or an adjudicated allowlist exists):

1. ~~R3 real raw-argument dialogs first~~ — **DONE 2026-12-25**: all raw
   arguments translated in place (18 components, 24 keys — see `HISTORY.md`).
   R3 now flags only the helper false positives (`confirmMessage`).
2. ~~R1 mechanical batch per directory~~ — **DONE (mechanical) 2026-12-25**:
   batch 1 wrapped 106 labels (codemod, catalog-as-allowlist), batch 2 added
   28 keys + re-ran the codemod (25 more) + fixed 3 split-text-node fragments
   manually (Pause/Resume processing, Force Enabled/Disabled, queued for).
   **R1: 142 → 8.** Remaining 8 findings: 4 non-prose (`&nbsp;`, `&emsp;`,
   `JSON`, `OS` — skip by decision) + one `cluster` label (IndexerClusterHealth,
   deferred pending pl/fr terminology check). `Debug`/`OK` are identity keys.
   The codemod is idempotent and re-runnable; it also catches future R1
   regressions once the allowlist grows.
3. ~~R2 per-finding review~~ — **DONE 2026-12-25**: batches 1–3 + 4a/4c
   (shared 28/25k; pages+inputs+permissions 46/38k; feature dirs 52/62k;
   long-forms 9/10k + MetricCell 1/4k — see `HISTORY.md`), then the three
   deferred groups closed the same day: **batch B** (11 runtime-English
   interpolations — per-type/per-side keys, decisions 1–4 in `HISTORY.md`),
   **enum vocabulary** (2 — translate the aria-label wrapper, keep the enum
   identity) and the **upstream leak** (RightSidebar titles translated at
   render). **R2: 0 findings.** The batch B tracking worksheet was dropped
   after close-out; its native-review queue lives in `STATUS.md` → *Open items*.
   - DONE 2026-12-25: the 7 non-prose R1 skips are adjudicated in an
     `ADJUDICATED` allowlist in `rawStrings.js`, and `--strict` is promoted
     to a CI gate (`src/i18n/rawStrings.test.ts`). One cosmetic source
     cleanup remains parked for the native-review pass: the
     `Toggle validation error explanation` rename (decision C in
     `HISTORY.md`).
4. R3 — **CLOSED 2026-12-25**: 0 findings (all raw-argument native dialogs
   translated; detector sees through ternaries and the `confirmMessage`
   wrapper allowlist). The 46-site `ConfirmDialog` conversion remains the
   separate UX project above.

### Native `window.confirm` dialogs — recorded follow-up (2026-12-25)

`ExtractorsListItem`'s raw `window.confirm` was converted to `ConfirmDialog`
(see `HISTORY.md`). **Corrected inventory: 46 call sites, not the 9 first
recorded** (the initial grep was truncated — see the rawStrings backlog
above). Of those: 25 passed a raw string/template — **all 25 are now
translated in place** (2026-12-25, `HISTORY.md`; ~5 were helper false
positives), and the remaining 21 already passed `t()`/`translate()` text.
None of the 46 is an English leak anymore; what remains is the UX item: native
dialogs render OK/Cancel in the **browser's** language, not the app locale,
and can't be styled.

Conversion is a UX change with real regression surface: several tests stub
`window.confirm` **and assert on it** (e.g. streams `BulkActions.test.tsx`
expects the exact confirm string; RuleListEntry, HighlightingRule, DataNodePage,
DashboardsOverview, saved-search, roles, EntityShareModal, UsersOverview do the
same) — every converted site needs its test rewritten to the dialog-click
flow. Batch plan, safest first:

1. ~~indices/ (IndexDetails ×2, ClosedIndexDetails, ProfileActions,
   AllIndicesMaintenanceDropdown)~~ — **DONE 2026-12-25** (no confirm-stubbing
   tests found, as expected; delete dialogs use `btnConfirmStyle="danger"` per
   the component's documented convention — first use in the codebase)
2. ~~grok/systemjobs/outputs (GrokPatterns class + multi-line message needs a
   display decision for the second sentence)~~ — **DONE 2026-12-25** (the
   multi-line message keeps its `\n` key and renders in the dialog body under
   `white-space: pre-line`)
3. ~~streams/ (StatusCell, StreamActions, BulkActions + test rewrite)~~ —
   **DONE 2026-12-25** (BulkActions.test.tsx's two confirm assertions became
   dialog-flow assertions; `useWindowConfirmMock` still lives on for wave 4)
4. ~~sidecars/, collectors/, authentication/, users/, roles/, permissions/~~ —
   **DONE 2026-12-25** (sidecars in 4a; collectors had no sites; 4b converted
   the eight auth/users/roles/permissions sites and rewrote the three
   confirm-stubbing tests)
5. views/ legacy + common/ — split:
   - **5a DONE 2026-12-25**: saved-search + dashboards BulkActions,
     HighlightingRule, DecoratorSummary (3 test rewrites)
   - **5b DONE 2026-12-25**: SearchActions, DataTable ×2, KeyValueTable
     (5b-partial commit); ConfirmLeaveDialog + DashboardActions (5b-ii);
     ConfirmDeletingDashboardPage + QueryBar + AdaptableQueryTabsConfiguration
     (5b-iii)
   - **5c** (stragglers the original list missed): **5c-i DONE 2026-12-25** —
     StreamRule, ContentPacksPage, RulesPage, ShowContentPackPage,
     RestartConfigurationButton; **5c-ii DONE 2026-12-25**: SchedulingCell,
     event-notifications BulkActions, Pipeline, ProcessingTimelineComponent,
     ResumeStartupButton

### translate(variable) ids are gated (2026-12-25)

`dev/i18n/variableIds.js` + `src/i18n/variableIds.test.ts` close the
"Known tooling limits" hole: constant-referenced ids (`translate(CONST)`,
`CONST[key]`, declarations in `src`) are now checked against the en-US
catalog in CI. First run found `More actions` (MoreActions dropdown
aria-label) missing in all locales — fixed. Limits: runtime-built initializers
and `${…}` template members are out of scope; see the script header.

### Natty language support (backend)

See decision above — tracked here so the UI caveat can be removed once the
backend parser supports more locales.


### Locale tiers — roadmap (2026-12-24, maintainer-approved)

Tier 1 is fixed and shipped: **en-US** (source), **de-DE**, **pl-PL**, **fr-FR**.
Tiers are order-of-attack, not cost: a cheap locale in a low tier waits, an
expensive one in a high tier needs its gate first.

- **Tier 2 — no engineering gate, clear demand:** en-GB, es, pt-BR, nl, tr, ro
- **Tier 3 — engineering gate (CJK fonts/line-break; Cyrillic), derived-on-demand
  or conditional:** ja, ko, uk, it, pt-PT (derived), ru (conditional)
- **Tier 4 — separate catalogs / political-compliance decisions:** zh-CN, zh-TW
- **Tier 5 — engineering gates beyond catalog work:** ar, he, fa (RTL); hi, id

**Adjustments applied 2026-12-24 (maintainer):** pt-BR up from Tier 3 (Latin
script, simple plurals, BR market size); it down to Tier 3 (weaker ops-tool
UI-demand evidence); **nl, tr, ro added to Tier 2** on market evidence; pt-PT
added in Tier 3 as a *derived* catalog (like en-GB), on demand only;
**ru skipped** — political and market-policy decision — but it can be added to
Tier 3 **if the product owner asks for it**.

Notes per tier:

- **en-GB** is a *derived* catalog (spelling + date order only; terminology = the
  en-US column): the cheapest locale on the roadmap, pull-forwardable as a quick
  win at any time. — **DONE 2026-12-25**, pulled forward: derived with
  `dev/i18n/deriveCatalog.js` (23 value differences, placeholder-safe), registered
  in `locales.ts`, date-fns mapped to `enGB`; see `HISTORY.md`.
- **es**: pick neutral / Latin-American wording or tag it `es-419`; the locale
  fallback already maps `es-419 → es`.
- **pt-BR before pt-PT** (BR market size + SaaS localisation norms); pt-PT is a
  derived catalog off pt-BR, on demand only.
- **CJK (ja/ko/zh)**: single plural category, no spaces between words, font and
  line-break QA is the gate; **zh-TW cannot be derived from zh-CN** — two
  independent catalogs (幹/干/乾, 發/発/发).
- **Nordics (sv/fi/no) deliberately skipped** — high English proficiency, weak
  UI demand.
- **Tier 5 gate — RTL mirroring:** ar/he/fa require layout mirroring
  (direction, icons, sliders, charts) as prerequisite engineering — far bigger
  than a catalog. **Nobody budgets these as catalog-only work.**
- **Tier 5 gate — complex script:** hi needs Devanagari shaping and line-break
  QA; id is Latin script (catalog-only once requested) but carries no demand
  evidence yet — which is why both sit in the last tier.

Supersedes the locale *list* in "Multi-locale expansion" below; the feasibility
analysis there still stands.

### Multi-locale expansion to 12 languages — POSTPONED (2026-12-23)

Proposal: support en, de, es, fr, it, ja, pl, ko, pt-BR, uk, zh-CN, zh-TW
(9 new on top of the shipped en-US/de-DE/pl-PL). User decision: postpone;
recorded so the feasibility analysis is not lost. The locale list itself is
superseded by "Locale tiers" above.

**Feasibility (verified against the codebase):** the plumbing scales
almost for free — `SUPPORTED_LOCALES` is a plain array; no hardcoded locale
lists found outside `src/i18n/` (grep spot-check); TypeScript enforces a
catalog + display name per locale (`Record<SupportedLocale, …>` makes a
half-added language a compile error); `LanguageSelect` adapts automatically;
`normalizeLocale`'s language-subtag fallback already covers `es-419→es`,
`pt-PT→pt-BR`, `uk-UA→uk`, `ko-KR→ko`. The cost is content + QA, not code:
~41k translations (9 × 4,550 keys); bundle grows ~1.35 MB → ~5.4 MB of
JSON (all locales bundle even though one renders — wants per-locale
lazy-loading; the domain split, `e2825b2861`, is the prerequisite and is
done); plural categories differ per locale (pl/uk: one/few/many/other;
es/fr/it/pt ≈ 2–3; ja/ko/zh: single category — render check catches
mismatches).

**Landmines specific to this list:**

- zh-CN vs zh-TW are two independent catalogs (Traditional cannot be
derived from Simplified: 幹/干/乾, 發/髮/发), and the current subtag
  fallback mis-routes `zh-HK`/`zh-MO`/bare-`zh` Traditional users to
  Simplified → `normalizeLocale` needs region-aware zh handling.
- CJK: verify the theme font stack renders ja/ko/zh (tofu risk); these
  scripts have no spaces → line-breaking/overflow QA does not transfer
  from the de-DE clipping test. Korean honorifics are a style-guide
  problem, not just translation.
- None of the 12 are RTL → no RTL layout work.
- The chart-axis fix (above) should land *first*: `%b %d` would show
  English month names in 11 of 12 locales.

**Phasing if revived:**

0. Decide sourcing & quality bar per language (MT+review vs community vs
   professional) — the gating decision. Unreviewed MT for ja/ko/zh/uk risks
   repeating the Natty lesson (a polished translation implying quality or
   functionality that isn't there is worse than English).
1. Scaling infra: per-locale lazy-loaded catalogs; moment locale imports
   for all 12 (`momentLocale.ts` currently imports de/pl only);
   region-aware `normalizeLocale` (zh); CJK font fallback; chart-axis fix.
2. Waves by risk: es/fr/it/pt-BR (Latin script, MT+review viable) →
   uk (Slavic plurals, still Latin) → ja/ko/zh-CN/zh-TW (scripts, fonts,
   register).

**Interactions:** the glossary becomes per-language structured data at 12
locales (a 12-column table doesn't fit in one MD file); the runtime
sweep's English-prose heuristic needs non-Latin-script handling (detecting
Latin characters inside CJK/Cyrillic text works, the function-word list
does not).

### Chart hover tooltips show English dates (plotly's vendored d3) — parked (2026-12-25)

The axis ticks are localized (moment-computed `tickvals`/`ticktext`, two lines
via `<br>` — see `HISTORY.md` "two-line chart ticks"), but the **hover tooltip
date** ("Dec 25, 2026, 02:00" in a pl-PL UI) still renders English. Root cause
is in the vendored library, verified against plotly.js 4.3.1 source:

- Hover labels format the x value through `Axes.hoverLabelText`
  (`components/fx/hover.js`) → d3-time-format, which plotly bundles with a
  fixed English locale; `xaxis.hoverformat` is a d3 strftime string too.
- `fullLayout._d3locale` (`plots/plots.js`) only parameterizes **number**
  separators for text/template strings — it does not touch date hover.
- `lib/localize.js` translates plotly's own UI strings (modebar etc.), not
  dates.

The only instance-level lever is a per-trace `hovertemplate` with a moment
formatted `customdata` date line — but hovertemplate replaces the **entire**
hover content (value/name lines differ per trace type), so it is fragile and
would need visual verification on the running UI. Parked as a vendored-library
limitation; revisit if plotly grows a locale hook for date hovers, or if the
maintainer accepts the hovertemplate surgery.

## Decisions recorded 2026-12-24 (maintainer: proceed with all open items)

### Quality bar & sourcing (phasing step 0) — RESOLVED

- Tier-1 locales (en-US, de-DE, pl-PL, fr-FR): catalogs are MT-assisted and
  gate-verified (parity, script purity, ICU, render sweep). Quality bar: a
  native-speaker review pass must complete before a locale is advertised as
  supported; shortlists come from `termAudit.js` plus the adjudicated
  non-bugs list in STATUS.md.
- Future Tier-1 locales: same pipeline (MT + gates + human review).
  Professional translation only when a locale carries revenue-critical
  surface and budget exists.
- Community sourcing: out of scope; there is no community channel yet.

### Third-party a11y strings — RESOLVED (leave as-is)

react-aria / table-library announcements ("To pick up a draggable item...",
"Sort title descending") stay untranslated in-product. Override points live
inside library internals and would be fragile across upgrades; the correct
path is an upstream contribution, which is out of scope here. They remain in
the RAW tail by decision, not by oversight.

### Natty language support — SCOPED follow-up (backend)

`NaturalDateParser.java` uses `com.joestelmach.natty`, whose grammars are
English-only; pl/de natural-language ranges mis-parse silently. Options, in
preference order:

1. Contribute pl/de grammar files upstream (cleanest, slowest).
2. Interim (current): the UI caveat tells users natural-language dates are
   English-only; keep it until (1) lands.
3. Do NOT swap parsers mid-release: date parsing is load-bearing for every
   time-range control.

Recorded as a backend-team item; no web-UI action until the parser changes.

## Duration units come from moment's locale, not the catalog

`readableDuration` (`src/util/DateTime.ts`) renders units via
`moment.duration(...).humanize()`, which prints English units ("7 days",
"30 seconds") unless moment's locale is set. The pl-PL crawl flagged the
index-set retention editor's `seconds`/`days` labels for this reason: the
catalog *does* carry `sekundy`/`dni`, but the control bypasses it. Same family
as the plotly hover-tooltip dates (vendored library formatting, no app locale
hook). Options, in preference order:

1. Set moment's locale alongside the app locale at boot (and on language
   switch); cheap, covers every humanize() call site at once.
2. Replace humanize() at the few user-visible call sites with catalog-backed
   unit strings; more invasive, but independent of moment locale plumbing.

Option 1 is the better default; verify no call site depends on English output
(e.g. tests asserting "7 days") before switching.

**RESOLVED (2026-12-26) — option 1 shipped and verified.** `i18n/momentLocale.ts`
imports the de/pl/fr moment locales and `AppIntlProvider` calls
`setMomentLocale(locale)` from its render body (before any child formats, and
re-synced on every language switch). Verified: `moment.duration(86400,
'seconds').humanize()` → "a day" / "1 dzień" / "ein Tag" / "un jour" per
locale, and humanize output is display-only — no call site parses it, no test
asserts English units — so every `readableDuration`/`humanize()` site
(retention editor, shard meter, onboarding timeline, MoveRange tooltips)
follows the UI language. Option 2 (catalog-backed unit strings) is not needed:
the catalog's `sekundy`/`dni` keys serve their own controls, moment's locale
data serves humanize.

### `readableDifference` prints English units — moment-precise-range-plugin is locale-blind (parked 2026-12-26)

`util/DateTime.ts`'s `readableDifference` (the MoveRange tooltip duration —
its only production call site) formats through `moment.preciseDiff`, which
comes from `moment-precise-range-plugin` — its unit names are **hardcoded
English** (`year/years`, `month/months`, `day/days`, no locale hook), and its
sub-second branch returns a raw `${ms} milliseconds` literal. So the MoveRange
tooltip in a pl UI reads "Pokaż poprzednie 5 minutes" — surrounding words
localized (2026-12-26 fix), duration still English. Same family as the plotly
hover dates above: vendored formatting, no app-locale hook. Options:

1. Swap the call site to `moment.duration(...).humanize()` (locale-aware, the
   proven path) — but preciseDiff's compound output ("1 year, 1 month") would
   collapse to a single unit ("1 year"), a display-semantics change needing
   maintainer sign-off; ranges under a month render identically either way.
2. Keep as-is: record as a known vendored limitation (plotly precedent).

Parked with the plotly hover dates; decide together.

## Raw label/marketing constants bypass t() and value-based crawlers

Two leak classes escaped every gate in the i18n migration:

1. **Module-scope label constants** (`editableUserSegments` in
   `components/users/UserDetails/UserDetails.tsx`) hold raw ids that only get
   translated if a render site wraps them. Fixed there by mapping labels
   through `t()`/`translate()` at the `SegmentedControl` usage. Audit queue of
   the same shape: threatintel adapter fieldsets (`AbuseChRansomAdapterFieldSet`
   `Domain/URL/IP blocklist`, `OTXAdapterFieldSet` `IP Auto-Detect` …) — check
   their render sites before assuming they leak. Audit done 2026-12-26: they were module-scope raw constants like the
users case — wrapped at the render sites, 12 keys added (provisional in the
review packets).
2. **Raw marketing/copy strings that are not catalog values** (security teaser
   feature bullets in `TeaserPageLayout`, `UserActivity` page descriptions).
   The `dev/qa` crawler matches displayed text against en-US catalog values,
   so strings absent from the catalog are invisible to it; the JSX raw-string
   gate does not scan array/constant literals. Translating marketing copy is a
   product decision — queue for the maintainer, do not auto-translate.

## CI wiring for the QA harness — parked idea (2026-12-26)

The detector is already CI-gated (`src/i18n/rawStrings.test.ts` runs in the
Frontend Tests job), but the browser-side harness (crawl.cjs, crud.cjs,
modal-crawl.cjs) needs a live stack and only runs locally. The maintainer
parked CI wiring on 2026-12-26 ("without the CI wiring") — recorded here so
the idea is not lost, not scheduled:

1. A `workflow_dispatch` job that boots mongo + opensearch containers, builds
   and runs the backend jar, starts the frontend dev server, then runs
   `node dev/qa/crawl.cjs all` + `node dev/qa/modal-crawl.cjs` per locale +
   `node dev/qa/crud.cjs all`, with leftover entities as job failures. Every
   step is documented in dev/README.md already.
2. A nightly scheduled variant of (1) so locale-matrix regressions surface
   without a human.
3. Cheaper intermediate: a `yarn qa:all` script chaining crawl-all +
   modal-crawl + crud-all so one local command covers the matrix.

Decision: parked; revisit when the harness has survived a release cycle.

## Static-rule blind spots, round two (2026-12-26)

Two leak classes caught only by manual pl screenshots + the new modal-crawl
sweepSections mode, after the configurations-dialog batch:

1. `help=`/`description=` props: rawStrings.js R2 harvests raw string-literal
   props for title/aria-label/placeholder, not help=/description=/label=.
   Extending the attribute list would surface a new backlog — decide
   report-only vs outright fix.
2. Raw template literals assigned to consts (e.g. the cluster-health summary
   sentence `${distribution} cluster ${name} is ${status}.`): R4 covers
   interpolated JSX *text*, not string assembly in code. A rule for
   template literals containing spaces + `${` passed to render would catch
   these.

Also recorded: the runtime crawler's exact-match catalog comparison cannot
see interpolated strings at all (rendered text never equals a catalog value),
and backend-provided content (processor descriptions, index-set template
names/descriptions, preset labels) renders as English data by design — both
the static rules and the crawler correctly ignore them; they need a
dataflow/runtime-harvest answer or acceptance, not more rules.

## Ternary children + never-cataloged strings (2026-12-26, concrete example)

IndexSetTemplateCard's `{isSelected ? 'Selected' : 'Select'}` shows both
limits at once: the static rules do not scan ternary children (blind spot
#1), and the runtime crawler's filter requires the rendered text to be an
en-US catalog value — a raw string that was never cataloged cannot be
flagged by either layer. A static pass for quoted string literals inside
JSX ternaries (an R1 extension) would close the first half; the second half
needs the dataflow/runtime-harvest answer recorded above.

## liveKeys coverage (2026-12-26)

The runtime live-key harvest visits menu-harvested routes only; modals and
deeper sub-routes are outside it (the alive " - checking every few seconds" id
is itself unobserved because its collector-onboarding surface is not visited).
Extending the harvest to the modal-crawl trigger surfaces (fleets,
configurations sections, index-set create) would close most of that gap before
any future dead-key delete pass.

## discover row-menu positive case + remaining liveKeys gap (2026-12-26)

The row-action-menu enumeration in discover mode is implemented and
noise-free but has not yet classified a real row menu: fleets and streams do
not expose the assumed trailing-button structure. Probe a page with genuine
row menus (e.g. /system/outputs or /dashboards) to prove the path, then the
promotion list covers menu-triggered modals too. Remaining liveKeys coverage
gap after --modals: non-modal, non-menu surfaces (e.g. the collector
onboarding flow, where " - checking every few seconds" renders).

## Bulk-action menus (2026-12-26)

The UI's row-action idiom is bulk selection (checkbox -> "Bulk actions" ->
menu), not per-row dropdowns — streams/dashboards/fleets all follow it. A
discover variant could select the first row, open the bulk menu, and classify
its non-destructive items; marginal value today (bulk menus are mostly
delete/export), so it stays parked. The node page's own body is also outside
every automatic harvest (not a menu route; discover harvests modals and
navigated targets, not the origin page) — a liveKeys seed for
/system/cluster/node/{id} with a runtime-resolved node id would close that.

## Bulk-action menus + node seed: IMPLEMENTED (2026-12-26)

Supersedes the parked note above: discover --bulk now exercises the
bulk-selection menu (conditional reopen — the toggle closes an open menu),
and liveKeys resolves node-detail pages deterministically from
/system/cluster. Remaining idea from that note: nothing — both closed.

## Render-site probes for the round-2 candidates (2026-12-26)

Two candidates need a render-site probe (the `where` descriptor technique
from the attribute-harvest work): (1) `Default index set` renders in English
under pl inside the create-stream modal although the pl catalog carries
`Domyłny zestaw indeksów` and the string is not raw in frontend source —
suspect backend-provided label or a non-t() render path; (2) `stream` in the
person-add (dashboard share) modal under pl. Also: the dropdown-content
harvest under-reports Mantine popover items (ancestor-class match); a
portal-rooted selector or a before/after DOM diff would fix the count.

## Round-2 candidates: resolved (2026-12-26)

`Default index set` = backend index-set title rendered as data (not a leak;
the catalog key is literal-dead but dynamic-id consumption via
translate(indexSet.title) elsewhere is unproven — deletion only after a
dynamic-id sweep). `stream` in the person-add modal = non-reproducible
discover-sequence artifact (re-probe: share modal fully translated).
Remaining #3 follow-ups: popover ancestor-match gap (dropdown clean verdicts
provisional), validation-harvest + toast positive cases (stack-dependent —
need a required-marked modal / a toast-emitting flow, e.g. input launch).

## Validation-harvest + popover follow-ups (2026-12-26)

1. Validation harvest: log the silent path (hasRequired && !submitted) so a
   skipped modal is visible; consider matching Mantine's withAsterisk label
   (trailing '*') as a required marker — asterisks correlate with Formik
   required rules, and a server-side 400 still creates nothing.
2. Popover harvest: the discover context's modal cycle appears to pollute
   state so later dropdown clicks don't open popovers (the probe on a fresh
   page sees all 15 column items; discover sees none). A re-navigate between
   controls (or closing all overlays before each click) would isolate it.

## Round-3 follow-ups (2026-12-26)

1. R5 burn-down: 18 findings across 9 files (report-only). Burn to zero,
   then promote (R4 precedent). 'Name is required' x3 can reuse the existing
   lookup-tables key; the rest need new keys x4 locales.
2. Popover harvest timing: verify the popover opened before harvesting
   (longer post-re-navigation wait, or waitForSelector on the popover root);
   the fresh-page probe collects all 15 column items, discover collects none
   of them yet.
3. R5 walker scope: .tsx only — .ts validation modules (pure logic files)
   are uns scanned; widening the walker would also surface R1-R4 .ts findings
   (larger backlog decision).

## Round-3 follow-up status (2026-12-26)

R5 burn-down: DONE (18/18, promoted). Popover harvest: the NO-POPOVER
diagnostic landed but the discover-context click issue persists — next
attempt: coordinate clicks (page.click at the control's box), re-enumerate
controls per iteration (the control-set varies run-to-run with load timing),
and tighten the popover-wait selector to exclude pre-existing menus.

## Popover harvest: RESOLVED (2026-12-26)

The discover-context dropdown issue is fixed — on /streams the Columns
picker harvests 18 items, More 9, the add split-button 3, row menus 11,
all clean (no i18n candidates — expected, the migration is complete).
Three overlapping root causes, each confirmed by bisect probes:

1. **`waitForFunction` with an argument is unreliable after re-navigation**
   — it timed out on elements a direct `evaluate` finds immediately
   (bisected: same predicate, evaluate sees the element, waitForFunction
   never resolves). Fix: evaluate-based polling loops for both the
   control-presence check and the new-menu wait (`newMenuUp`).
2. **Clicks landing mid-hydration** — the control poll can catch the
   element in React's first render pass; clicking a half-mounted tree
   does nothing. Fix: a 2.5s settle after each re-navigation, before
   poll/pre-mark/click (settle+pre-mark+click proven; poll-only fails).
3. **External links counted as controls** — the streams documentation
   link (`<a target=_blank>` to go2docs.graylog.org) was enumerated as a
   control; clicking it opens a new tab that pollutes the run, and its
   NO-POPOVER is expected (it is not a popover). Fix: exclude
   `target=_blank` / cross-origin links from control enumeration.

Also: the pre-mark now uses `checkVisibility({visibilityProperty, opacityProperty})`
instead of rects-only (belt-and-braces — Mantine unmounts closed menus, so
pre-rendered items were never actually marked, but rects-only was the wrong
tool). The `DIAG` dump on NO-POPOVER stays as a permanent diagnostic
(menu-container count, marked/unmarked in-menu item counts).

The earlier "coordinate clicks / re-enumerate controls / tighten the
popover-wait selector" follow-up list is superseded — none of those were
the cause.

Generalization confirmed on /dashboards (2026-12-26): Columns 10 items,
More 1 (Delete — listed read-only; the destructive blacklist gates
clicking controls, not harvesting their text), add 3, person_add icon ->
modal, all clean. One benign quirk: the page-size selector ("10 Rows" /
"20 Rows") yields neither MENU-ITEMS nor NO-POPOVER — newMenuUp matches
(a menu opens) but the harvest's `length >= 4` char minimum filters the
short numeric items ("20", "50", "100"). Not a bug, not a leak; do not
re-debug.

## Raw-strings walker widened to .ts + quick-jump nav-description leak (2026-12-26)

The detector walker (dev/i18n/rawStrings.js) now scans .ts as well as .tsx
(excluding .test/.spec/.d.ts), parsing .ts with ScriptKind.TS so `<Type>`
casts are not misread as JSX. It scans 3,444 files (1,242 .ts + 2,202
.tsx). Result: ZERO new findings — there are no R5 validation strings in
.ts files (validation lives in .tsx forms/components) and no R3 native
dialogs in .ts. The ".ts validation modules uns scanned" gap is therefore
closed (there was nothing to find); the widening future-proofs the
detector and covers R3/R5 in .ts logic files.

The .ts files DO carry raw display strings, but they are the recorded
object-constant-indirection class (a literal in a const object reaching a
display prop) — invisible to R1-R5 by design. Tracing one surfaced a REAL
leak: the plugin pageNavigation descriptions (bindings.ts — 'Lookup
Tables', 'Data Adapters', 'Users Overview', …; these HAVE catalog keys,
e.g. fr "Tables de lookup", de "Lookup-Tabellen") flow raw through the
quick-jump chain:

```
bindings.ts            description: 'Lookup Tables'   (raw literal)
  -> useNavItems.ts      title: item.description        (no translate)
  -> useQuickJumpSearch  feeds the search results
  -> SearchResultEntry.tsx:149  {item.title}            (raw render)
```

so the quick-jump (Ctrl+K) palette shows English nav labels under de/fr.
The crawl harness never opens quick-jump, so this escaped every gate.

NOT fixed here — it is the object-constant-indirection class (not R5), and
the fix has architectural subtleties: SearchResultEntry renders BOTH nav
catalog-ids AND entity data-names (stream/dashboard titles), so a blanket
translate() at the render site would mistranslate entity names. The
surgical fix is translate() in useNavItems (nav/menu titles only) plus
handling the compound `${group} / ${page}` titles (useNavItems ~204/226).

DONE (2026-12-26): fixed at the source in useNavItems — page-nav + main-nav
compound titles translate each part, help-menu descriptions, 'Welcome', and
the scratchpad toggle (the `Hide/Show Scratchpad` template literal →
translate()). 2 new scratchpad catalog keys (server.json ×4 locales, en-GB
derived); 'Welcome' + the nav descriptions reuse existing keys. Fixed at the
source, not the SearchResultEntry render site (which also renders entity
data-names). translate() on a non-catalog id is safe (onIntlError only warns
in development; jest runs test mode). Plugin-provided descriptions that are
not catalog-ids render as-is (dev warning) — a plugin-side catalog-id concern,
not a core leak. See STATUS item 27.

## Classification proof + R5 syntax gap: R5 object-literal validation leaks (2026-12-26)

Gap B (validation/toast positive case) — RESOLVED at the logic level: the
harvest classification (`en.byValue[t] && !cat.values.has(t) && !KEY_RE.test(t)`,
shared by the modal-crawl validation harvest and the crud toast capture) was
proved against the real catalogs with a scratch script (since removed): a
correctly-translated string (German under de-DE) classifies clean; the same
string rendered raw-English classifies as a CANDIDATE; an identical en/de
string ("Host") does not false-positive. The DOM-collection half was already
proven (the /streams VALIDATION run harvested an error string). So the
positive case is trustworthy: any rendered English catalog value missing from
the locale is flagged. No real leak existed to observe end-to-end (migration
complete) — until the .ts walker widening surfaced the following.

DISCOVERY — the R5 rule has a syntax gap hiding 11 raw validation leaks.
R5 (rawStrings.js ~329) only matches a PropertyAccess LHS — `errors.title =
'...'`. It does NOT match the object-literal/spread assignment form
`errors = { ...errors, title: '...' }` / `errors = { index_set_id: '...' }`,
where the LHS is a plain identifier and the RHS an object literal. Grepping
that blind spot found 11 raw validation strings (the FleetFormModal class,
just a different syntax):

```
logic/alerts/AggregationExpressionValidation.ts:69        error={message:'Function must be set'}  (.ts!)
indices/IndexSetTemplates/TemplateForm.tsx:189            shards:'Index Shards is required'
indices/IndexSetTemplates/TemplateForm.tsx:204            retention_strategy_class:'Please select a retention strategy'
indices/IndexSetTemplates/TemplateForm.tsx:208            rotation_strategy_class:'Please select a rotation strategy'
datanode/DataNodeConfiguration/CAUpload.tsx:85            files:'Please upload a file.'
datanode/DataNodeConfiguration/CAUpload.tsx:89            files:'Please upload only a single file.'
streams/StreamDetails/output-filter/FilterRuleForm.tsx:42 title:'The "Title" field is required.'
streams/StreamDetails/output-filter/FilterRuleForm.tsx:46 rule:'Rule needs to contain at least one condition.'
streams/StreamDetails/routing-destination/IndexSetUpdateForm.tsx:50  index_set_id:'Index set is required'
streams/StreamsOverview/BulkActions/AssignIndexSetModal.tsx:72       index_set_id:'Index set is required'
users/UserEdit/SettingsSection.tsx:61                     startpage:'Please select an entity.'
```

'Index set is required' and 'Title is required' ARE in the catalog
(common.json) — used raw, so they are leaks. 'The "Title" field is required.'
is NOT in the catalog (raw + no key). These surfaces (output-filter,
routing-destination, bulk-actions, templates, CA-upload, user-settings) are
deeper than the discover crawl's create surfaces, so the validation harvest
never visited them either — a coverage gap on top of the R5 syntax gap.

Fix — DONE (2026-12-26, maintainer go "all of it"): R5 extended to the
object-literal assignment + variable-declaration forms (recursive scan; nested
object literals like TemplateForm's index_set_config handled); the 13 findings
burned down across 7 files (FilterRuleForm, IndexSetUpdateForm,
AssignIndexSetModal, TemplateForm x5, CAUpload x2, SettingsSection,
AggregationExpressionValidation). The burn-down also surfaced extra
AggregationExpressionValidation RETURN-form messages the extended detector
still does not catch ('Threshold must be a valid number', 'Field must be set'
x2, 'Condition must be set') — wrapped manually. Final: 12 new catalog keys
(indices x5, streams x2, users-auth x1, events x4) + 3 reused existing keys,
x4 locales, en-GB derived; catalog gates + jest src/i18n 42/42 + tsgo +
eslint green.

RETURN-FORM HEURISTIC — CLOSED (2026-12-26): R5 now also scans object
literals in a return position (directly or via a conditional/parenthesized
branch) for message/error props with raw literal values. A repo-wide sweep
found ZERO remaining instances (AggregationExpressionValidation's five were
the only ones, already wrapped), so this is future-regression protection,
verified with a temporary canary (direct + conditional forms both caught;
canary removed; detector back to 18 adjudicated / 0 unadjudicated).

VALIDATION-HARVEST COVERAGE — RESOLVED by the static layer: the extended R5
scans every .ts/.tsx file, so the deeper edit/bulk surfaces (FilterRuleForm,
IndexSetUpdateForm, AssignIndexSetModal, TemplateForm, CAUpload,
SettingsSection) are now covered for the realistic leak class — raw
validation-string literals in any of the four forms. The runtime harvest's
unique remaining value there is DYNAMIC/backend-constructed error text, and
reaching those surfaces needs entity-aware navigation (/streams/{id},
/system/users/{id}/edit, datanode config) — disproportionate for the marginal
value, so it stays a scoped future option (e.g. extend --bulk to open +
validation-harvest each bulk modal) rather than built now.

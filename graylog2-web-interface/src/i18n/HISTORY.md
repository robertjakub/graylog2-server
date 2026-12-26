# HISTORY — resolved & done i18n work

Kept as an audit trail. Current state lives in `STATUS.md`; standing terminology
rules in `GLOSSARY.md`; decisions and open ideas in `IDEAs.md`.

## Resolved open items (1–6)

## Open items

### 1. Chart axis dates render English ("Dec 21") in a Polish UI — RESOLVED (`a0b183cbb3`)

`TrafficGraph.tsx` set `xaxis.tickformat: '%b %d'`. That is a **strftime**
specifier resolved by `d3-time-format`, a different stack from moment — so
`moment.locale()` (already wired via `setMomentLocale`) has no effect.

**Registering a d3 locale does not work.** Verified: the mechanism is correct
in isolation (`gru 21`), but `plotly.js` bundles its **own** copy of
`d3-time-format` (it is in plotly's dependencies and its `dist`), so the app's
default locale never reaches Plotly's formatter. An attempt along those lines
was reverted rather than left as dead code.

**The fix that shipped:** `tickvals` + `ticktext` computed with moment, which
_is_ locale-aware. `getXTicks()` in `trafficGraphLayout.ts` derives them from
the **visible** range, fed by `GenericPlot`'s existing `onZoom` — deriving from
the full data extent instead would leave a zoomed-in chart with no ticks at
all. Step size widens with the visible span (1/2/7/14/30/90 days) so a year of
data does not produce hundreds of overlapping labels.

**The trap worth remembering:** `layout`'s `useMemo` dependency array was
missing `xTicks`. Without it the axis freezes at its first value — neither
zooming nor switching language redraws it — and both `tsc` and a single render
test stay green. When adding a memo input, check the memo's dep array.

**Deliberate non-fix:** `hoverformat` is still strftime. Plotly exposes no hook
to localise tooltips, and dropping the specifier lets milliseconds back in.

### 2. "Natural language" help text — RESOLVED (2026-12-23)

Decision taken: the English source now reads
`Specify the time frame for the search in natural language (English only).`,
translated with the caveat in de-DE/pl-PL. Rationale, the backend follow-up
(Natty language support), and the other recorded decisions live in
`src/i18n/IDEAs.md`.

### 3. Two untranslated blocks seen visually — RESOLVED (`80778ce314`)

- The **"Utwórz nowe wyjście"** modal body: fixed via a render-site chokepoint
  in `configurationforms/FieldHelpers.tsx` (`optionableLabel` / `fieldDescription`
  translate server-provided field labels and descriptions; unknown ids fall
  through to English). `Writing message:` is a server `default_value` (data),
  deliberately not translated.
- The **indexer failures page**: description translated; the count sentence is
  now an ICU plural with a locale-aware `#`.

### 4. Long-tail strings — RESOLVED (`80778ce314`); new detector in place

All 58 user-facing prose strings found by the regenerated AST scan are wrapped
(rescan: 0 remaining). The **runtime English-prose sweep** (the runtime sweep, `dev/i18n/sweep.js`,
15 routes × de-DE/pl-PL) is now the standing detector: LEAK = rendered text
equals an `en-US` catalog value that *has* a translation; PROSE = English
function-word heuristic. First run found ~26 distinct LEAK strings plus PROSE
clusters, all in known bug classes:

- **Constants/bindings rendered raw** (`EntityDataTable/Constants.ts`
  `MORE_ACTIONS_TITLE`, `sidebarSections.tsx`, `configurations/bindings.ts`,
  `events/Constants.ts`, view-switch `Default`/`Configuration` labels,
  `Pagination.tsx` aria labels, `ConfigurationFieldInput.tsx` source/restart
  descriptions),
- **Template literals** (`MoveRange`, `WidgetHeader` drag handle,
  `EditableTitle`, `ActionsCell`, `ConfigurationFieldInput` "About the value
  for …", `CollectorsOverviewPage` H1 + description, `CreateFilterDropdown`
  `buttonTitle` — an attribute the AST scan's allowlist misses),
- **Not fixable in the web UI**: react-aria library strings, server-provided
  descriptions (stream/index-set/role).

Fixes are the next work item; the sweep writes its report to
`/tmp/i18n_sweep_report.json` (transient — re-run `yarn i18n:sweep` to refresh).

### 5. fr-FR as fourth Tier-1 locale — RESOLVED (`ed717ac78e`)

**Complete and activated.** All 18 domain catalogs are authored (4,550 keys,
full key-order and placeholder parity vs en-US) and fr-FR is wired into the
runtime: `SUPPORTED_LOCALES` + `'Français'` display name, `moment/locale/fr`
+ the `fr` language mapping, and the 18 `fr_*` imports/merge entry in
`messages/index.ts`.

Two things worth recording for the next locale:

- **`src/@types/moment/locales.d.ts` is part of the plumbing.** moment ships
  its locale bundles as plain JS with no per-locale typings, and the repo
  carries hand-written side-effect module declarations for `de`/`pl`. Forgetting
  `declare module 'moment/locale/fr';` fails `tsc` with `TS2882`.
- **Existing tests used a soon-to-be-supported locale as the "unsupported"
  sentinel.** `locales.test.ts` and `AppIntlProvider.test.tsx` used `fr-FR` to
  mean "not supported", so activating it inverted six assertions. They now use
  `es-ES`/`ja-JP`. Pick a sentinel that is not on the roadmap.

`messages.test.ts` iterates `SUPPORTED_LOCALES`, so the catalog parity,
empty-value, domain-file-set and duplicate-key checks now enforce fr-FR
automatically — no per-locale test edits were needed.

Conventions and terminology: `GLOSSARY.md` §2.5 (signed off 2026-12-23,
decision 8). Remaining fr work is quality-only — it has never had a human
reviewer pass, which is the gap no gate can close.

### 6. fr-FR fragment composition produces ungrammatical sentences — RESOLVED

Found by driving the running app in fr-FR (`FavoriteItemsList.tsx`), after all
four locale gates were green. The empty-state sentence was assembled from four
fragments plus two shared keys:

```jsx
{t('Make any')} <Link>{t('Search')}</Link> {t('or')} <Link>{t('Dashboard')}</Link> {t('favorite to show up here.')}
```

`Search` is a **shared navigation key** whose fr translation is the infinitive
*Rechercher*, so the sentence rendered "Marquez n'importe quel **Rechercher** ou
Tableau de bord favori…" — an infinitive used as a noun, plus singular agreement
across two items of different gender.

This is bug class 13 and it is **not detectable statically**: each fragment was
individually correct, placeholders interpolated, and react-intl threw nothing.
It only shows up when the composed sentence is read.

**Fixed** per GLOSSARY decision 9: the composition is collapsed into one whole
ICU message with the links passed as interpolated elements, reusing the existing
lowercase entity-noun keys (`search`, `dashboard`) instead of the nav keys.
`LastOpenList.tsx` had the identical shape and was fixed the same way.

The sweep for the same class found **two more instances**, both fixed:

- `DashboardActions.tsx` composed "…collaborator on this ⟨ViewTypeLabel⟩." from
  an untranslated enum label. Whole-message keys for both variants already
  existed in the catalog and were simply not being used.
- de-DE and pl-PL had **inlined** the `{shareText}` fragment in
  `4. {share} {shareText} {reuse} by using parameters` rather than interpolating
  it, so that placeholder never rendered. Both now interpolate.

**Residual, same class:** pl `{reuse}` is nominative (*ponowne użycie*) but the
surrounding sentence needs the genitive ("przygotuj go do…"), so the
interpolation cannot inflect. Fixing it means re-wording the sentence, not the
shared key.

**Lesson recorded:** any fragment that interpolates a *shared nav/label key* is
a suspect. De-DE/pl-PL were never swept for this before fr-FR made it visible.

## 2026-12-26 — R4 burn-down, slice 7: backlog 17 → 8

Slice 7 fixes nine findings across seven files: CloudTrailApp, SkipHealthCheck
(two runs), GreyNoiseAdapterDocumentation (two runs), DataNodePage (whole
sentence), DataNodeUpgradePage (four runs around the <b>/<Button> decoration),
IndexSetPage (two runs), StreamEditPage (reuses the existing
"Rules of Stream {title}" key — the &quot; quotes were decorative).
Twelve new common.json keys ×5 locales (en-GB re-derived), provisional ⚠.

## 2026-12-26 — R4 burn-down, slice 6: backlog 25 → 17

Slice 6 fixes eight findings across four files: StepReview ("Setting up
CloudWatch"/"Setting up Kinesis" subheaders), TelemetryInfoText (three runs
around the productName/conditional fragments), ExtractorsPage (the long help
sentence around <em>http_response_code</em> plus its tail run),
ImportExtractorsPage (whole sentence). Eight new common.json keys ×5 locales
(en-GB re-derived), provisional ⚠.

## 2026-12-26 — R4 burn-down, slice 5: backlog 33 → 25

Slice 5 fixes eight findings across six pages: the node-header sentence
family (NodeInputs, ProcessBufferDump, ShowMetrics, ThreadDump — "…of node
{shortNodeId} / {hostname}", the first two reusing keys that already lived in
pages.json) plus ShowMetrics' "This node is reporting a total of {count}
metrics.", ShowNodePage's intro sentence and TokenManagementPage's subtitle
(both whole-sentence {placeholder} messages). Six new common.json keys ×5
locales… minus three: the cross-domain duplicate trap — the three "…of node"
keys already existed in pages.json in every locale, so adding them to
common.json created duplicates the merge collapses and the key-count gate
caught; they were removed from common.json and the components read the keys
from pages.json. Net new keys: three ×5 locales, provisional ⚠.

## 2026-12-26 — R4 burn-down, slice 4: backlog 39 → 33

Slice 4 fixes six findings across five components: LiveSettingsErrorAlert
(two runs around the conditional ' below' / ' in <Link>' fragment),
InputInUseAlert (whole sentence), IndexMaintenanceStrategiesConfiguration
("{name} strategy was deactivated…" whole sentence), MessageFieldDescription
("Field terms:" with the &nbsp; entity replaced by an explicit {'\u00A0'}),
Automatic ("For more information, check out the" run before the docs link).
Six new common.json keys ×5 locales (en-GB re-derived), provisional ⚠.

## 2026-12-26 — R4 burn-down, slice 3: backlog 46 → 39

Slice 3 fixes seven findings across five components: JournalDetails (four
prose runs around the <strong> numerals, incl. the one-word "segments."
run), JvmHeapUsage (the three segmented runs around the Blob/strong
decoration — the showcase for the segmented method), StageForm (rules help
run), CollectorsAdministration ("No collectors compatible with {os}"),
StartStreamAfterRuleCreateDialog (two runs). Eleven new common.json keys ×5
locales (en-GB re-derived), provisional ⚠. ExtractorsListItem's dump came
back empty at the probed path and is deferred to slice 4.

## 2026-12-26 — R4 burn-down, slice 2: backlog 54 → 46; ICU plurals enter the toolkit

Slice 2 fixes eight findings across seven components: SourceStatusSection
("Not applicable on {os}"), IngestEndpointStatus (two strings, both rebuilt as
ICU {count, plural} messages — the first plural blocks in the catalog for this
shape), RestartGraylog (segmented run), StopMessageProcessing ("{product}
processing is stopped."), AggregationForm (four prose runs around the inline
<code>/<em> decoration), MetricsComponent and RuleBuilderBlock (modal title
with {type}/{order}). Eleven new common.json keys ×5 locales (en-GB
re-derived), provisional ⚠.

Decision recorded: the EventSummaryTemplateHelp example output
("… failed to login … times") stays English by intent — it illustrates the
rendered event-summary shape, whose variables resolve to backend values; it
remains in the report-only backlog as a known keep-EN string rather than a
leak to burn.

## 2026-12-26 — R4 burn-down, slice 1: seven keys, backlog 60 → 54

First slice of the interpolated-text burn-down: RolesOverview ("Found {total}
roles on the system."), SharedWithOthersSection (two strings incl. the error
state), IndexDetails (the segments/contexts/deleted run rebuilt as ONE
three-placeholder message), BulkEventReplay, SupportSources and
DependenciesWarning. Seven new common.json keys ×5 locales (en-GB re-derived),
all provisional ⚠ for the review queues.

Two method notes for the remaining 54: (1) where inline decoration (Blob,
<strong>, links) interleaves the prose — e.g. JvmHeapUsage — a whole-sentence
message cannot preserve the decoration, so contiguous prose runs get segmented
t() messages whose translations must respect the run boundaries; where the
interpolation is a plain value, the whole sentence becomes one {placeholder}
message (IndexDetails precedent). (2) Gendered adjectives are dodged with
neutral frames in de/pl/fr ("Das Element …" / "Ten element …" / "L'élément
…") until native review ratifies the grammar per entityTypeTitle.

## 2026-12-26 — R4: the interpolated-JSX-text blind spot gets a rule (report-only, 60-finding backlog)

The third documented blind spot (a sentence split by {expression} children —
the datanode-migration class) now has a detector rule: R4 flags prose-like
JSX text (>=3 word-like tokens, no code punctuation, printable charset) whose
element interleaves {expression} children. Measurement first: 60 candidates,
all real fragments ("Not applicable on…", "not visible due to permissions.",
"Correct or remove the value…").

The rule ships REPORT-ONLY: adjudicate() routes R4 findings to a reportOnly
channel that never gates, mirroring the promotion pattern that took R2/R3 to
--strict once their backlogs emptied. The summary line now reports gated vs
report-only counts; --strict stays green at 10 adjudicated / 0 / 0. Promotion
to the gate is the burn-down completion gate: each of the 60 needs a
sentence-level message (like DataNodesIntro), not fragment wrapping, so the
burn-down is queued as a batch in STATUS.

## 2026-12-26 — R2's unbraced-string gap closed; the attribute leaks fixed at source

The detector's R2 string branch required a JsxExpression initializer, but
unbraced attributes (`title="Close"`) carry a StringLiteral directly — so
plain string props were never checked, and every attribute leak of the
2026-12-26 session (InteractableModal, MoveRange, Pagination) survived the
gate until the crawler's attribute harvest caught them in a browser. R2 now
reads unbraced string attributes for title/aria-label/placeholder, and
aria-label joined DISPLAY_PROPS; the header documents the gap.

The fixed rule surfaced 22 findings, triaged 8 / fixed 14:

- adjudicated (non-prose): the dynamic locale-code title, the stable `title`
  data key, and six format/example placeholders (ARN, AK mask, date format,
  regex ×2, field list) — reasons inline in ADJUDICATED;
- fixed: 4 findings reuse existing keys (Copy ID, Select extractor type ×2),
  the rest get 10 new common.json keys ×5 locales (en-GB re-derived): Show
  surrounding messages, server input select, input type select, Remove
  matches from ‘Default Stream’, cache details, adapter details, Hex color,
  Main, Utility, Type a metric name to filter… — provisional ⚠, queued for
  native review. SetupRoutingStep's visible `label=` prop carried the same
  raw string and is wired too.

`crawl.cjs` gained an all-locale mode (`node crawl.cjs all`) so the matrix
runs in one invocation. Gates: detector strict 10/0/0, tsgo 0, eslint 0,
full jest green.

## 2026-12-26 — Security teaser bullets, the shared DataNodesIntro, and crawler candidate context

Three closers from the sweep remainder and the leads.

- **Security teaser bullets**: the demo modal's feature lists rendered their
  raw module constants (`<span>{item}</span>`); 'Archiving' was the one that
  happened to match a catalog value and get flagged. Both lists are now
  `t(item)`-wrapped — the flagged string is fixed via its existing pl key and
  the rest fall back to the id until native input lands (marketing copy; no
  provisional keys invented). The other "security tab" candidates turned out
  to be backend demo-dashboard widget titles (the nav breadcrumb renders
  "Przegląd"), closing the renderer hunt.
- **DataNodesIntro**: the datanode intro sentence now lives in one component
  (`components/datanode/DataNodesIntro.tsx`) used by the migration, upgrade,
  cluster-management and certificate-management pages — the expression-bodied
  pages render it without calling hooks, so the queued block-body conversion
  became unnecessary.
- **Crawler candidate context**: every candidate now records a `where`
  descriptor (element tag/class, text or attribute) per route via a single
  in-page pass, so future triage reads the answer instead of probing by hand.

Gates: tsgo 0, eslint 0, targeted + full jest green.

## 2026-12-26 — Sweep-remainder disposition: BuffersMetricsCell fixed; the rest re-queued with reasons

The raw-constants sweep remainder closed out as far as it can without product
decisions:

- **Fixed**: the node-table buffer metrics labels (`Input`/`Process` in
  `BuffersMetricsCell`) are now `t()`-wired (keys already existed).
- **Resolved as non-issues**: the cluster section headers were already
  translated (`title={t('OpenSearch Nodes')}`); the unflagged
  `humanName="OpenSearch Nodes"` prop renders nowhere visible.
- **Re-queued with reasons**: the security tab descriptions — the nav
  (`NavigationItem`), `SecurityPage`, `TeaserPageLayout` and
  `CollapsedMainNavbar` all translate their labels, so the English render
  must come from the enterprise-plugin entity path (`securityPagePlugins`);
  and the sibling-page sentence tails — their components are expression-bodied
  (`() => (`), so adding the `productName` param needs a block-body
  conversion; the routes are unflagged and uncrawled, deferred to avoid diff
  churn for zero reported leaks.
- **Closed as leads**: the four unattributed crawl strings did not reproduce
  under text probes, attribute-aware probes, 6 s waits, the crawl's own
  per-route screenshots, or a 1440×900 viewport probe. The remaining
  difference vs the crawl is its accumulated session state (the scratchpad
  stays open across routes) and its 2.5 s sampling window, which can catch
  mid-transition DOM that settles before the screenshot — suspected
  transient-residue artifacts, not leaks; keep as leads.
- **Fixed (second pass)**: the remaining `OpenSearch Nodes` candidate was the
  plugin-supplied search-backend option label
  (`searchNodesConfig.label`); now wrapped in `t()`, which falls back to the
  id when the string is not a catalog key — safe for arbitrary plugin labels.

Gates: tsgo 0, eslint 0, detector strict 2/0/0, targeted + full jest green.

## 2026-12-26 — Datanode migration intro, cluster filter labels, and the interpolated-text blind spot

The triage's render-path lead resolved differently than hypothesized: the
datanode-migration page's English intro is not a `translate()` fallback at
all — `DataNodesMigrationPage` rendered the whole sentence as **raw JSX text
split by `{productName}` children**, a third blind-spot shape (interpolated
JSX text) that R1/R2 cannot see. The crawler's text harvest caught it; the
detector header now documents the shape. Fixed with one new datanode.json
sentence key (`{product}` ×3) and `t()` at the call site; the sibling pages
(DataNodeUpgradePage et al.) keep their `ProductName` components and still
carry raw sentence tails — queued with the sweep batch.

The cluster node-type filter (`ClusterConfigurationNodes`) rendered four raw
labels; three are now `t()`-wired ('All Nodes' and '{product} Nodes' are new
keys, 'MongoDB Nodes' already existed; the plugin-supplied `searchNodesConfig`
label stays as-is). The flagged instance (the select's option label) is
translated; the section headers and the Input/Process metric labels stay in
the sweep batch, as do the security bindings' tab descriptions (renderer not
located).

The four unattributed crawl leads ('Authentication', 'User', 'Security',
'Node') did not reproduce under 6 s direct visits nor in the crawl's own
per-route screenshots — they stay recorded as leads. Gates: tsgo 0, eslint 0,
full jest green.

## 2026-12-26 — Pagination a11y strings, MoveRange dead code, and the 21-candidate triage

Two fixes and one triage pass.

**Pagination** rendered six raw English strings: the `Active page` title, the
`Open page {page}` aria-label template, and the four `controlAriaLabels`
constants (first/previous/next/last page). All six are now catalog keys
(common.json, ×5 locales, en-GB re-derived) wired through `t()`; the existing
test queries (`getByLabelText('Open next page')` …) keep passing because en
renders identically. The hook sits above the component's early returns.

**MoveRange** lost a dead computation: `readableDifference(...)` was called in
an `if` block whose result was discarded (a leftover); the value it feeds
(`readableDuration`) is computed above, so the block was pure waste.

**Triage of the 21 pl-PL candidates** (probe-attributed; the QA README's
candidate-list section carries the classes): backend-provided content
(index-set and input-type names, dashboard widget titles, node lifecycle
states, security demo statuses and nine raw demo keys), module-scope label
constants (`security/bindings.ts`, `ClusterConfigurationNodes` — the
raw-constants sweep batch), one render-path bug (the datanode-migration
sentence: `translate()` falls back to English when `currentIntl` is unset in
that page's context, pl key present — a dive is queued), and four unattributed
strings needing interaction-aware probes. Gates: tsgo 0, eslint 0, full jest
green.

## 2026-12-26 — Crawler attribute harvest: first catch is InteractableModal's raw title="Close"

The crawler only harvested visible text nodes, so strings that never render as
text — tooltips, sr-only labels, search boxes — were invisible to it (the
MoveRange class). The harvest now also walks `title`, `aria-label`, and
`placeholder` on visible elements through the same whitelist / `KEY_RE` /
catalog-value pipeline, and candidates carry a `via` field (`text`/`attr`) for
triage.

First run under pl-PL: one attr-only candidate, `Close`, on 45 of 46 routes —
`InteractableModal`'s close button carried a raw `title="Close"` (the
Scratchpad uses the modal and sits open on every page). The `Close` key
already exists in all five catalogs, so the fix is a one-line `t()` wiring;
the re-crawl confirms the candidate gone (22 → 21). The remaining 21 are the
pre-existing triage queue: security demo content and tab labels (5,
text+attr), backend-provided strings (collector input-type names on the node
page), and a few real leads ("Default index set" on /streams/new, "Sources"
on a dashboard). Attribute literals that match no en-US catalog value stay
invisible by design (the `byValue` gate keeps timestamps/ids out) — source
detection plus recon cover that class; the QA README documents the boundary.

## 2026-12-26 — MoveRange tooltip leak: the ternary-literal blind spot, fixed

The recon flagged the last known instance of the detector's documented blind
spot (raw literals in JSX-expression ternaries): `MoveRange.tsx`'s move-range
arrows built their tooltips as `'Show previous' : \`Show previous
${readableDuration}\`` — raw English in every locale, invisible to R1/R2
(attribute ternary, not a child). Fixed with 4 new `search.json` keys ×5
locales ("Show previous"/"Show next" + the `{duration}` variants; en-GB
re-derived, 24 diffs held) and `t()` wiring at the two call sites. Values
provisional ⚠ for the review queues.

DOM-verified under pl-PL on the running dev stack: the arrows' titles read
"Pokaż poprzednie 5 minutes" / "Pokaż następne 5 minutes" — words localized,
duration English. The latter is `moment.preciseDiff`'s doing (the
moment-precise-range-plugin hardcodes English units — verified in its
source), a vendored limitation in the plotly family; recorded as a new parked
IDEAs note rather than swapped mid-flight (the `humanize()` replacement
changes compound→single-unit display, a product decision). Gates: tsgo 0,
eslint 0, targeted + full jest green.

## 2026-12-26 — Un-parking the last two items: decision C rename applied; duration-units question closed

The maintainer un-parked the final two deferred items ahead of the review pass.

**Decision C applied** (rationale in the 2026-12-25 entry): the
`QueryValidationDisplay` error-state tooltip key `Toggle validation error
explanation` — a pre-migration leftover, not parallel with its siblings — is
renamed in place to `Toggle validation error` across the 4 source catalogs
(en-US `search.json:610`, key-order preserved) + 1 call site, with the lighter
values pre-approved there: de *Validierungsfehler umschalten*, pl *Przełącz
błąd walidacji*, fr *Basculer l’erreur de validation* (U+2019). en-GB
re-derived (still 24 diffs). The component test queries `/Toggle validation/`
(a prefix regex) and survives unchanged. Two ⚠ review flags cleared; the new
values enter the review queues for sign-off (`STATUS.md`, the three REVIEW
packets).

**Duration units closed** (IDEAs note "Duration units come from moment's
locale, not the catalog"): option 1 was already implemented —
`i18n/momentLocale.ts` imports the de/pl/fr moment locales and
`AppIntlProvider` calls `setMomentLocale(locale)` from its render body (before
any child formats, re-synced on switch). Verified: `moment.duration(86400,
'seconds').humanize()` → "a day" / "1 dzień" / "ein Tag" / "un jour" per
locale; humanize output is display-only (no call site parses it, no test
asserts English units), so every `readableDuration`/`humanize()` call site
(retention editor, shard meter, onboarding timeline, MoveRange tooltips) follows
the UI language. The IDEAs note is marked resolved; option 2 (catalog-backed
unit strings) is not needed.

## 2026-12-26 — Visual-QA gaps A/B/C: decisions and fixes

The pl-PL visual-QA crawl (48 routes, menus DOM-harvested) flagged three
untranslated texts; maintainer decisions and outcomes:

- **Gap A `Content Packs`** — product name, kept English in every locale. No code
  change; GLOSSARY §2.2 note + crawler whitelist entry.
- **Gap B wizard `Next`** — `MigrationStepTriggerButtonToolbar` rendered
  `MIGRATION_ACTIONS[step]?.label || 'Next'` as plain strings; now a literal
  `t()` switch per step (variableIds-gate safe) covering the four action labels
  plus the `Next` fallback (de *Weiter*, fr *Suivant*, pl *Dalej* already in
  catalog). Four new datanode.json keys ×4 locales for the labels (provisional,
  queued for review); the en source typo "compatibilty" was corrected to
  "compatibility" in the key id. The switch uses
  `SHOW_DIRECTORY_COMPATIBILITY_CHECK` (the `MigrationActions` union member)
  because `MIGRATION_ACTIONS`'s object key `RUN_DIRECTORY_COMPATIBILITY_CHECK`
  is unreachable from typed `nextSteps` — a pre-existing mismatch, left alone.
- **Gap C `Load balancer`** — two defects: `GraylogNodeActions` used
  `t('Load Balancer')` (case-mismatched key → raw-key fallback in every locale),
  fixed to `t('Load balancer')`; the remaining visible node is the entity-table
  column header, which already goes through `t(columnLabel)` — the pl-PL value is
  the English loanword, a terminology question (review queue), not a code leak.
  The crawler whitelists the string until a pl term is ratified.

Re-crawl: untranslated candidates 3 → 0 (fixes + whitelist); full jest 946/946.

## 2026-12-25 — Known-noise cleanup: eslint adjudications + the DataNode "flakes"

Two corrections and fixes. (1) The four pre-existing eslint errors are gone:
AdaptableQueryTabsConfiguration's `import/order` pair was a misplaced
`i18n/translate` import (moved into its group); BackendWizard's two
`react-hooks/refs` errors are render-time *passing* of handler-only callbacks
(`_prepareSubmitPayload` / `wizardSteps` receive `_getUpdatedFormsValues`,
which reads `formRefs` but is only invoked from submit handlers) — now
adjudicated with documented `eslint-disable-next-line react-hooks/refs`, the
same spirit as the detector allowlist, since a structural rewrite would ripple
through the wizard-steps contract. (2) The "flaky" DataNodePage /
DataNodeConfigurationPage failures seen under full jest were **not** load
flakes: four draft/navigation tests still drove the pre-5b-ii native
`window.confirm` leave-guard. They now assert the ConfirmLeaveDialog
(`Discard your unsaved configuration changes?`) and click its Confirm/Cancel
scoped via `within(dialog)` (the config form has its own Cancel button). The
'unit without a suffix' watermark test got a `waitFor` on the input value
before Apply (genuine timing sensitivity). Full jest back to 946/946.

## 2026-12-25 — ConfirmDialog batch, wave 5b-iii: ConfirmDeletingDashboardPage + callers

The last native-dialog slice. `ConfirmDeletingDashboardPage` no longer owns a
module-level native `defaultConfirm`; the default ask is injected by the
callers as a promise-settled confirmation. QueryBar closes the loop: its tab
delete opens a ConfirmDialog (body: the existing unsaved-changes rollback
message, which the tree-work test rewrite pins) whose buttons settle the
hook-chain promise. AdaptableQueryTabsConfiguration treats page removal as a
local draft operation (the configuration is only saved on submit), so it
injects a silently-proceeding default while plugin hooks can still interpose —
matching its rewritten test, which expects removal without a dialog. New key:
`Delete dashboard page` (common.json ×4 locales). Also in this wave: the
catalog dedup — `Unsaved changes` existed in both common.json and search.json
after the 5b-partial fold-in (the search.json copy is the original from the
react-intl foundation); the common.json copies are removed, which was what
kept `messages.test` red. QueryBar's import groups fixed en route; the two
AQT import/order errors are pre-existing (verified against HEAD).

## 2026-12-25 — ConfirmDialog batch, wave 5b-ii: ConfirmLeaveDialog + DashboardActions

Two structural conversions. ConfirmLeaveDialog's react-router `useBlocker`
predicate used to call a native `window.confirm` synchronously; the component
now holds the Blocker handle (react-router-dom 6.30) and renders a
ConfirmDialog against it — `proceed()` on confirm, `reset()` on cancel. The
beforeunload handler stays for full reloads (browser-level prompt,
unavoidable). DashboardActions' module-level `defaultDashboardDeletionHook`
(native confirm) became a promise-settled request injected into the hook
chain; the dialog's state first sat in DashboardDeleteAction, but **MoreActions
unmounts its children when the menu closes**, taking the dialog and its state
with it — so the state and dialog live in the outer DashboardActions and the
inner component receives a `requestDeleteConfirmation` prop. DataTable's
pendingRollback state type got corrected (resolve/reject as rest-args): jest
never typechecks, so the tree's earlier conversion had slipped past tsc. New
keys: `Leave page?`, `Delete dashboard` ×4 locales, en-GB re-derived.
DashboardActions.test rewritten to the dialog flow (incl. the two hook-chain
fallbacks); ConfirmLeaveDialog.test untouched (it only covers beforeunload).

## 2026-12-25 — ConfirmDialog batch, wave 5b-partial: DataTable, KeyValueTable, SearchActions

Three conversions (DataTable sort/pin rollback asks via a promise-settled
`pendingRollback`, KeyValueTable's class-component delete, SearchActions' module
helper confirm) plus the QueryBar / AdaptableQueryTabsConfiguration /
SavedSearchesModal test rewrites and the `Unsaved changes` / `Delete property` /
`Delete saved search` title keys were present in the working tree, uncommitted,
at wave-5b start — not produced by the committed waves. Verified (eslint 0,
detector 7/7, last full jest covered exactly that tree) and folded in as their
own commit.

## 2026-12-25 — ConfirmDialog batch, wave 5c-ii: stragglers (events, pipelines, preflight)

Wave 5c-ii converts the five remaining mechanical stragglers: SchedulingCell
(clear queued notifications), event-notifications BulkActions (bulk delete),
Pipeline (stage delete), ProcessingTimelineComponent (pipeline delete — the
second `TODO: Replace with ConfirmDialog components` comment retired) and
ResumeStartupButton (resume-startup ask). ResumeStartupButton's confirm was a
`dataNodes?.length || window.confirm(…)` short-circuit: with a data node the
action proceeds without asking, so the dialog now only opens on the no-data-node
path, and its handler order flipped (`_resumeStartup` defined first) to satisfy
use-before-define. Four new title keys: `Clear queued notifications` and
`Delete event notifications` (events.json), `Delete stage` and `Delete
pipeline` (pipelines-rules.json) ×4 locales, en-GB re-derived; `Resume startup`
reused the existing button-label key. Structural slips fixed en route: two
dialogs inserted after the root closing tag (needed to move inside), a
conditional `useState` in SchedulingCell (moved above the early return) and
one import-group placement. Areas 54 suites green.

## 2026-12-25 — ConfirmDialog batch, wave 5c-i: stragglers (pages, streamrule, preflight)

Wave 5c-i converts five `window.confirm` sites the original wave list missed:
StreamRule (delete rule), ContentPacksPage (delete pack), RulesPage (delete
rule), ShowContentPackPage (delete revision) and RestartConfigurationButton
(restart ask). Two of them carried `TODO: Replace with custom confirmation
dialog` comments — the batch retires both TODOs. ContentPacksPage keeps one
useCallback whose gate compares the argument to `pendingDeletePackId` (the
dialog's onConfirm re-invokes it with the pending id), avoiding a second
chain copy. Three new title keys: `Delete content pack` and `Delete content
pack revision` (content-packs.json), `Restart configuration` (preflight.json)
×4 locales, en-GB re-derived; `Delete stream rule` and `Delete rule` already
existed. No stub tests in these areas. Observed along the way:
DataNodeConfigurationPage.test's "selects a unit without a suffix…" is
flaky in single-file runs (passes in suite runs with all batch changes
applied; the form test is disjoint from everything this wave touches).

## 2026-12-25 — ConfirmDialog batch, wave 5a: views/ mechanical sites

Wave 5a of the native-dialog conversion: saved-search and dashboards
BulkActions (bulk delete), HighlightingRule (sidebar delete) and
DecoratorSummary (class component) leave `window.confirm` for controlled
`ConfirmDialog`s — the two BulkActions mirror wave 3's streams pattern
(`onDelete` becomes the dialog opener, the bulkDelete chain moves to a
`_delete…` callback). Four new title keys: `Delete highlighting`
(common.json), `Delete decorator`, `Delete dashboards`, `Delete saved
searches` (search.json) ×4 locales, en-GB re-derived. DecoratorSummary has an
explicit `State` type, so the new flag had to be declared there. Test
rewrites: the two BulkActions tests and HighlightingRule.test drop
`useWindowConfirmMock` and assert the dialog message then click its button
(the BulkActions dialogs label their confirm button `Delete`, so the tests
click `Delete`, not `Confirm`); HighlightingRule's cancelled/acknowledged
tests now click Cancel/Confirm in the dialog. Areas 49 suites green.

## 2026-12-25 — ConfirmDialog batch, wave 4b: auth/users/roles/permissions

Wave 4b of the native-dialog conversion: the eight `window.confirm` sites in
UsersOverview ActionsCell (disable/delete), BackendsOverviewItem ActionsCell
(activate/deactivate/delete), RolesOverview ActionsCell (delete role),
EntityShareModal (orphan-grantee ask) and BackendWizard (group-sync removal
ask) become controlled `ConfirmDialog`s. Eight new title keys (users-auth.json
×4 locales): Disable/Delete user, Delete role, Activate/Deactivate/Delete
authentication service, Continue anyway, Remove group synchronization config.

Structural notes: the roles delete helper and the BackendWizard `_onSubmitAll`
confirm lived in module-level helpers — the roles logic moved into the
component (message built after the assigned-users check, rendered under
`pre-line`), and the wizard gate now calls an injected `requestGroupSyncConfirm`
and re-runs the submit with a `skipGroupSyncConfirm` bypass on confirm, so
step validation still runs before the ask. EntityShareModal's save body moved
into `_saveShare` (defined above `_handleSave`) because both the dialog
confirm and the plain path call it.

Test rewrites (the batch's second and third stub-test passes): UsersOverview
and RolesOverview assert the dialog message then click its Confirm button;
the roles multi-line message needs a regex matcher because testing-library
collapses the `\n\n` before comparing. EntityShareModal's test only asserts
the dialog appears: clicking Confirm inside a second mantine modal stacked on
BootstrapModalConfirm hangs `userEvent.click` (focus-trap conflict), and the
original test never proceeded past the ask anyway. BackendWizard.tsx keeps
two pre-existing `react-hooks/refs` eslint errors (verified against HEAD);
this batch adds none. Areas 33/33 green.

## 2026-12-25 — ConfirmDialog batch, wave 4a: sidecars/

Wave 4a of the native-dialog conversion: ConfigurationRow and CollectorRow
(delete configuration/collector) and ConfigurationForm (default-template ask)
leave `window.confirm` for controlled `ConfirmDialog`s. The row dialogs sit
inside the `<tr>` next to each row's existing modal (CopyConfigurationModal
precedent). ConfigurationForm's confirm was a mid-async-flow choice, not a
destructive confirm: the ask now parks `{nextId, defaultTemplate}` in state and
both dialog outcomes re-clone `formData` and run the same validate+apply tail
(the dialog blocks interaction, so the snapshot is equivalent). Three new title
keys (sidecars.json ×4 locales): `Delete configuration`, `Delete collector`,
`Use default template` — noun/verb forms mined from the already-translated
messages. Sidecars suites 4/4 green.

## 2026-12-25 — ConfirmDialog batch, wave 3: streams/

Wave 3 of the native-dialog conversion: StatusCell and StreamActions (pause
stream) and BulkActions (bulk delete) leave `window.confirm` for controlled
`ConfirmDialog`s. Pause dialogs reuse the existing `Pause stream` title key;
bulk delete gets a new `Delete streams` title (streams.json ×4 locales) with a
`Delete` confirm button and danger style. StatusCell's badge return is wrapped
in a fragment for the dialog; StreamActions' dialog joins its existing in-toolbar
modals (StreamDeleteModal precedent); BulkActions' `onDelete` is now just the
dialog opener, the delete chain lives in `_deleteStreams`. First wave with
confirm-stubbing tests: BulkActions.test.tsx's two `window.confirm` assertions
become dialog-flow assertions (message visible → click the Delete button);
the `useWindowConfirmMock` import/call drop out there (the shared helper stays
for wave 4). Streams suites 21/21 green.

## 2026-12-25 — ConfirmDialog batch, wave 2: grok/systemjobs/outputs

Wave 2 of the native-dialog conversion: GrokPatterns (class component),
SystemJob and OutputsComponent (×2) leave `window.confirm` for controlled
`ConfirmDialog`s. The multi-line grok-pattern delete message keeps its `\n`
key and renders in the dialog body under `white-space: pre-line` — the
display decision the wave plan parked. OutputsComponent shares one
`pendingRemoval` state (`{outputId, streamId?, kind}`) between its two
actions. Four new title keys (`Delete grok pattern` in search.json;
`Cancel system job`, `Terminate output`, `Remove output from stream` in
common.json) ×4 locales, en-GB re-derived. SystemJob's cancel handler was
pointlessly curried (`onClick={_onCancel()}`); now passed directly. None of
the three components had a confirm-stubbing test; their suites 6/6 green.

## 2026-12-25 — ConfirmDialog batch, wave 1: indices/

First wave of the native-dialog conversion (IDEAs.md "Native `window.confirm`
dialogs — recorded follow-up"): the five `window.confirm` sites in IndexDetails
(×2), ClosedIndexDetails, ProfileActions and AllIndicesMaintenanceDropdown
become controlled `ConfirmDialog`s (precedent: ExtractorsListItem) — buttons in
the app locale instead of the browser's, styled, and testable via the
dialog-click flow. Titles reuse the existing action labels (`Delete index`,
`Recalculate index ranges`, `Cleanup & recalculate all index ranges`); the
destructive ones get `btnConfirmStyle="danger"` per the component's documented
convention (first use in the codebase). One new key: `Delete profile`
(common.json ×4 locales, en-GB re-derived). None of the four components had a
confirm-stubbing test; indices suites 38/38 green, tsc/eslint/detector clean.

## 2026-12-25 — two-line chart ticks: `<br>`, not `\n`

The sub-day tick labels in `trafficGraphLayout.getXTicks` already intended to
mirror Plotly's default two-line tick (time over date) — but the separator was
`\n`, which Plotly's `buildSVGText` replaces with a plain space
(svg_text_utils.js: "Chrome and FF display \n, \r, or \r\n as a space"), so the
ticks rendered on one line ("04:00:00 25 gru 2026"). The tspan line-break token
is `<br>` (`BR_TAG` → `newLine()`), the same token Plotly's own two-line date
ticks inject (`axes.js formatDate`: `dateStr += '<br>' + headStr`). Separator
switched; the three test assertions updated. Affects every `getXTicks` consumer
(TrafficGraph axis, XYPlot axis).

Still open, not this change: the hover tooltip date line goes through Plotly's
bundled English d3 (default strftime / `hoverformat`), so a Polish UI tooltip
shows "Dec 25, 2026" while the axis says "25 gru 2026". Plotly has no locale
hook for it; localizing would need hovertemplate/customdata surgery that
replaces the whole hover content — parked pending a maintainer decision.

## 2026-12-25 — SharedEntitiesOverview i18n batch (manual sweep) + GRNType sync

The permissions "Shared entities" table (User details → Shared entities) leaked
English in five shapes that are **invisible to the static detectors** — found by
manual sweep while proposing the parked items:

1. **Entity Type column** rendered the raw backend string (`sigma_rule`, …).
2. **Capability column** and **filter dropdown labels** rendered `mocked.ts`'s
   English values ('Owner', 'Saved Search', 'Viewer', …).
3. **`TABLE_HEADERS`** was a module-level raw English array (R1 scans JSX text,
   R2 scans display props — a plain array is neither).
4. **`Found {total} entities … shared with the {entityType}.`** interpolated the
   raw type key into a translated frame — a Batch-B-class half-translation
   *inside* `t()` (German rendered "…die mit user geteilt werden").
5. The filter option lists were built at **module level** — translating them
   there would freeze the locale at import time.

**Fix** (decision-2 pattern): a shared `SHARED_ENTITY_LABELS` (10 backend
types) + `CAPABILITY_LABELS` (own/view/manage) map in
`components/permissions/sharedEntityLabels.ts`, read as indexed `translate()`
call sites so the **variableIds gate validates every value against the
catalog**; unknown backend types fall back to the raw string (same graceful
degradation as `VIEWABLE_ENTITY_KEYS`). Options moved inside the component;
option *values* stay raw (they are backend query params). `mocked.ts` is
untouched — the feature is half-stubbed, so the UI layer owns display labels.

9 new keys × 5 locales (`users-auth.json`; 5,289 → 5,298, en-GB re-derived,
still 24 diffs). Entity nouns reuse the ratified GLOSSARY §2 / decision-2 terms
(de *Gespeicherte Suche*, pl *Zapisane wyszukiwanie*, fr *Recherche
enregistrée*, de *Sigma-Regel* ✅ …). New term **Viewer**: de/pl loanword,
fr *Lecteur* (Google-Docs read-only precedent) — ⚠ provisional. The
Found-sentence interpolation is grammatically imperfect (pl instrumental case,
fr/de articles) and en-US now reads "the User" (capitalized label) — all
queued for native review (`STATUS.md`).

**GRNType sync** (minimal option): added `event_procedure`, `report`,
`sigma_rule` — the union was missing exactly the backend's three newest
shareable types; kept `team`/`global` (GRN scope types, not entities) and a
comment documents the manual-sync source of truth. Type-only change: the
union's single use is an unchecked cast in `GRN.ts`.

**Detector lesson (variableIds):** its call-site regex scans comments too
(a documented limit) — an explanatory `translate(MAP[key])` example in the new
module's header comment created a phantom unresolved constant "MAP" and failed
the gate on the first run. Reworded the comment; the module now carries a NOTE
warning about the shape. (The rawStrings gate was unaffected.)

Gates: tsc clean, eslint clean, i18n 6 suites / 42 tests, detector 7/7
adjudicated (`--strict` exit 0), full jest 946 suites / 5,388 passed / 2
skipped.

## 2026-12-25 — `Toggle validation error explanation` rename parked for the review pass (decision C)

Investigated the last deferred half of decision 3 (the en-US source cleanup).
The oddity is real but small: `QueryValidationDisplay`'s error-state tooltip
key `Toggle validation error explanation` is not parallel with its siblings
(`… warning`, `… information`), and the distinction it implies does not exist
— all three states open the same explanations popover, and the popover header
renders the bare capitalized status ("Error"), so "explanation" is a leftover
of the pre-migration `Toggle validation ${…}` template. It also makes the
translations heavy (de *Validierungsfehlererklärung umschalten*, pl
*Przełącz wyjaśnienie błędu walidacji* — both already ⚠ in the review queue).

**Decision C (maintainer):** don't rename now — bundle it with the native
review pass, since these three strings are in the review queue anyway. If the
reviewer signs off on the current wording, nothing changes; if they prefer the
parallel form, the rename is mechanical: `Toggle validation error` across the
5 catalogs (in place, key-order gate) + 1 call site + en-GB re-derivation; the
test query `/Toggle validation/` is a prefix regex and survives any suffix.
Likely lighter values then: de *Validierungsfehler umschalten*, pl *Przełącz
błąd walidacji*, fr *Basculer l’erreur de validation* — clearing two ⚠ flags.

## 2026-12-25 — rawStrings detector promoted to a CI gate

The raw-string detector is no longer report-only. With the backlog adjudicated and
burned down (R2: 151 → 0, R3 → 0, R1: 142 → 7 non-prose), it gained an adjudication
mechanism:

- **`ADJUDICATED` allowlist** — the 7 remaining R1 findings (5 whitespace-entity
  spacers, `JSON`, `OS`), keyed `rule|file|snippet` (line-number-free, so entries
  survive edits).
- **`adjudicate(findings)`** splits results into `{ unadjudicated, stale }`:
  unadjudicated = a finding with no matching allowlist entry; stale = an entry that
  matched nothing.
- **`--strict`** now exits 1 only on unadjudicated findings or stale entries. The
  stale check doubles as the "scan is not silently empty" canary (a broken detector
  returns 0 findings → all 7 entries go stale → the gate fails).
- **`src/i18n/rawStrings.test.ts`** enforces both in CI — the same `yarn test` path
  as the other jest gates ("Frontend Tests" job), no workflow change needed.

New leaks must be translated or explicitly adjudicated with a reason; the allowlist
can only shrink.

## 2026-12-25 — Batch B worksheet dropped after close-out; review queue migrated to STATUS.md

With Batch B complete (all 11 findings ✅, R2 empty), `REVIEW-batchB-worksheet.md`
had no tracking job left and was removed. Nothing is lost:

- The **native-review queue** (5 open ⚠ items + the `collectors.json:202` note)
  moved to `STATUS.md` → *Open items*.
- **Decisions 1–4** were already journaled in the entries below.
- The **RelativeRangeValueInput adjudications** existed only in the worksheet and
  are preserved here: the `fieldName` union is {range, from, to}, but **`range` is
  dead** — no caller passes it (`TabRelativeTimeRange` uses `from`/`to` only), so
  it was skipped, not translated. The tooltips name the fields by their **localized
  field labels** (pl Od/Do, de Von/Bis, fr De/Jusqu'à) rather than translating
  "from"/"to" as prepositions. The en-US source interpolates the raw `fieldName`
  ("Set the **from** value"), which is awkward; de/fr inherit that — flagged ⚠ for
  native review (especially fr *Définir la valeur De / Jusqu'à*, de *Wert für Von/Bis
  festlegen*). The two keys ("Set the from value" / "Set the to value") are live in
  `search.json`.
- The per-finding translation tables duplicated the catalogs + the decision entries
  below; the catalogs are the source of truth.

## 2026-12-25 — Batch B closed: AbsoluteTimeInput per-side keys; R2 detector class empty

The last Batch B findings are implemented — **decisions 3 & 4** together. The six raw
templates in `AbsoluteTimeInput.tsx` (`${range} hours label` … `${range} seconds`, plus
the unflagged singular `${range} hour` at `:274`) become **six per-side keys** selected by
`range === 'to' ? … : …` (the Option-B precedent from decision 1, extended): `Hours (from)` /
`Minutes (from)` / `Seconds (from)` / `Hours (to)` / `Minutes (to)` / `Seconds (to)`, ×5
locales in `search.json` (5,283 → 5,289 keys; en-GB re-derived, still 24 diffs).

**Decision 3 (part):** the maintainer confirmed the `label` suffix is strictly leftover dev
text ("'label' is strictly some leftovers") — the tooltips literally said "from hours
**label**", describing themselves. Gone. The `error explanation` half stays deferred
(renaming the shipped `Toggle validation error explanation` key would churn 5 locales +
1 call site for cosmetics).

Translations follow the ratified field-label terms (pl *od*/*do*, de *von*/*bis*);
fr uses *début*/*fin* ("Heures (à)" reads poorly, and the sibling *From/To timestamp*
keys already use *de début*/*de fin*). Marked ⚠ provisional — native review requested.

**The a11y coupling worth remembering:** the inputs have no `aria-label`, so their
`title` *is* the accessible name — and two test files query by it
(`AbsoluteTimeInput.test.tsx`, `AbsoluteCalendar.test.tsx`: `/from hour/i` →
`/hours \(from\)/i`). Any future rewording of these titles must update the queries in
the same commit.

**Detector: 12 → 7. R2 (raw-prop-literal) is empty** — the remaining 7 are all R1
non-prose (`&nbsp;` spacers, `JSON`/`OS` labels), intentionally left. `--strict` CI
promotion is unblocked. Batch B worksheet: all 11 findings ✅.

## 2026-12-25 — sigma rule terminology ratified; promoted to GLOSSARY §2

The maintainer supplied a pl/de/fr terminology table for **sigma rule**: pl *reguła Sigma*
(the *Sigma rule* loanword also acceptable), de *Sigma-Regel* (feminine, *die Sigma-Regel*),
fr *règle Sigma* (feminine, *une règle Sigma*). These match the provisional
RestrictedAccessTooltip translations already shipped, so **no catalog change** — the term is
confirmed and promoted to GLOSSARY §2 (Core entities). The sentence frames + generic
fallback remain in the native-review queue.

## 2026-12-25 — Batch B decision 2 = 2B + generic fallback: RestrictedAccessTooltip; variableIds detector apostrophe fix

The last permissions Batch B site is implemented as **2B** (per-type keys) + a generic
fallback, keeping the `capabilityName` prop (maintainer: "maybe there will be others").

- **RestrictedAccessTooltip** — the raw `You don't have permissions to ${capabilityName}
  this ${entityName}.` becomes a `VIEWABLE_ENTITY_KEYS` map (entity type → en-US sentence
  key) for the 10 known shareable-entity types × `view` (the only capability wired up),
  plus a generic `{capability}`/`{entity}` fallback for unknown capabilities/backend types.
  The prop stays; unknown values degrade to the template (today's behavior). 11 new keys ×
  5 locales (users-auth.json), en-GB re-derived. The **sigma rule** term (de *Sigma-Regel* /
  pl *reguła Sigma* / fr *règle Sigma*) is new — provisional, flagged for native review.
- **variableIds.js bug fix** — reading the map as `translate(VIEWABLE_ENTITY_KEYS[entityName])`
  made the gate validate the map, which exposed a real bug in `extractStringLiterals`: the
  three independent per-quote regexes matched the apostrophe inside a double-quoted
  `"…don't…"` as a single-quote delimiter, pairing it with the next entry's apostrophe and
  reporting the garbage as a missing id (CI failure). Replaced with a quote-aware single-pass
  tokenizer — the member set for correctly-quoted code is unchanged (source order only), and
  templates containing `${}` are still skipped. English ids are full of apostrophes, so this
  would have kept recurring.

Detector **13 → 12** (R2 6 → 5; the remaining 5 are AbsoluteTimeInput, parked on decisions
3/4). Gates: tsc clean, eslint clean, variableIds 3/3, 40/40 i18n, full jest 945/5386/2.
Tracked in `REVIEW-batchB-worksheet.md`.

## 2026-12-25 — Batch B decision 1 = Option B: ViewHeader + QueryValidationDisplay per-type keys

The next two Batch B runtime-interpolation sites (after RelativeRangeValueInput) are
implemented under **Option B** — per-type / per-state keys — the maintainer's choice over
a single interpolated `{type}` key: zero article-less French, at ~2× the keys.

- **ViewHeader ×3** — the `typeText` (`view.type.toLowerCase()`) interpolation is gone; an
  `isDashboard = view?.type === 'DASHBOARD'` selection drives per-type keys. The catalog
  already held `Save search` / `Save dashboard` / `Editing saved search` fully translated
  (fr with articles) — **reused**; added `Editing saved dashboard`, `Edit search {title}
  metadata`, `Edit dashboard {title} metadata` (`{title}` = the view name). This confirmed
  B was the design the catalog was already built for.
- **QueryValidationDisplay ×1** — `validationTitle()` now returns a fully translated
  per-state string; added `Toggle validation warning` / `… information` /
  `… error explanation`. The de renderings follow the *… umschalten* compound precedent,
  but *Validierungsinformation* / *Validierungsfehlererklärung* are heavy — flagged ⚠ for
  native review (as is pl *informację walidacji*).

6 new keys × 5 locales (search.json), en-GB re-derived. Detector **17 → 13** (R2 10 → 6;
the remaining 6 are AbsoluteTimeInput ×5 + RestrictedAccessTooltip ×1, parked on decisions
2/3/4). Gates: tsc clean, eslint clean, 40/40 i18n, full jest 945/5386/2. Tracked in
`REVIEW-batchB-worksheet.md`.

## 2026-12-25 — backlog cleanup: load-balancer key, untranslated collectors help, processing stragglers, `changed do` typo

Cleared the four flagged backlog items:

1. **Bare `Load balancer` key** (common.json, pl) — *Balansator obciążenia* → *Load balancer*
   (English loanword, matching the datanode precedent + the SoT); de/fr already matched.
2. **collectors.json:202** — was untranslated in **all three** locales (not just pl as first
   flagged); translated de/pl/fr. *Provisional*: the source's colon clause ("a load balancer,
   or this server") is syntactically ambiguous, so the de/pl case is flagged for native review.
3. **message/data-processing stragglers** (pl) — 7 values normalized: Pause/Resume message
   processing (*przetwarzanie komunikatów* → *…wiadomości*), Stop message processing
   (*Zatrzymaj processing wiadomości* → *…przetwarzanie wiadomości*), the node-status confirm
   (datanode), the migration *data processing*/*stop processing* warnings (datanode, English
   *processing* → *przetwarzanie*), and *processing pipelines* (inputs-outputs, *processingu*
   → *przetwarzania*). Feature/page names (*Failure Processing*, *Processing and Indexing
   Failures*) and natural *komunikat* uses in other contexts (error/log messages) left as-is.
4. **en-US typo** `changed do` → `changed to` — key renamed across all five locales + the
   `system-load-balancer.ts` call site; en-GB re-derived.

SoT §6 stragglers note updated to RESOLVED. Detector unchanged (value/key fixes, not raw-string
findings). Gates: 40/40 i18n, tsc clean, full jest 945/5386/2 unchanged.

## 2026-12-25 — enum node-status cells: translate the aria-label wrapper, keep the enum identity

The last two cluster-node R2 findings. The working hypothesis was confirmed: the
displayed values are identity, only the wrapper needed translating.

- `LoadBalancerStatusCell` displays `node.lb_status` (`LOAD_BALANCER_STATUS` =
  `ALIVE`/`DEAD`/`THROTTLED`, a backend enum); `ProcessingStateCell` displays
  `ENABLED`/`DISABLED` (frontend). All five stay untranslated — technical status
  values, the same class as `Debug`/`OK`.
- The wrappers `Load balancer ${status}` / `Message processing ${status}` became
  `t('Load balancer {status}')` / `t('Message processing {status}')` with the
  maintainer's terms: load balancer → de *Load Balancer*, pl *load balancer* (English loanword, corrected same day from *Balansator obciążenia* — pl IT practice keeps the original),
  fr *Répartiteur de charge*; message processing → de *Nachrichtenverarbeitung*, pl
  *przetwarzanie wiadomości* (consistent with §2 Message → *wiadomość*; chosen over the
  catalog's *komunikatów* variant), fr *traitement des messages*. Two new keys × four
  locales, en-GB re-derived.

Recorded in `GLOSSARY-table.md` §6 (Technical & infrastructure terms, new). Detector:
20 → **18**.

Flagged, not fixed (separate decisions): the load-balancer toast still uses pl
*load balancera* / fr *load balancer*, and "message processing" appears as
*przetwarzanie komunikatów* / *processing wiadomości* — normalizing them to the new
canonical terms is a backlog item. The en-US typo "changed **do** '{status}'"
(common.json) also remains.

Gates: 40/40 i18n, tsc clean, lint clean, full jest 945/5386/2 unchanged.

## 2026-12-25 — blocklist terminology: maintainer's table applied; pl migrated, de/fr ratified

The maintainer supplied a blacklist→blocklist terminology table (pl/de/fr, with
columns for traditional vs modern vs technical-component terms) as the follow-up to
the allowlist decision. Checked against the catalog — 5 keys per locale, all in
`integrations.json` (the abuse.ch ransomware feed):

- **fr** — all 5 keys already use `liste de blocage` (the table's modern term).
  Ratified, no change.
- **de** — initially ratified as the `Blocklist` loanword, then **refined the same
  day to `Blockliste`** (the maintainer's choice): a German compound (Block + Liste),
  structurally parallel to *Positivliste* / *Negativliste* / *Sperrliste* and to the
  catalog's existing *Blocklisten-Typ*. All 5 de values normalized to *Blockliste*
  (the bare-`Blocklist` stragglers fixed); recorded in `GLOSSARY-table.md` §1. The
  symmetric-native `Negativliste` was considered but not adopted.
- **pl** — was mixed: `Typ blocklisty` (loanword) and `Odśwież blokadę` sat next to
  `listy blokowanych` (×2, the table's term). Migrated the 3 divergent values to the
  native **lista blokowanych** (symmetric with the decided `lista dozwolonych`):
  `Typ listy blokowanych`, `Odśwież listę blokowanych`, and the long form
  `lista blokowanych abuse.ch`. The 2 already-conforming keys were left untouched.

No DNSBL/RBL strings exist in the catalog, so the table's "technical component" column
(traditional names persist for named services) does not apply; the UI references the
abuse.ch feed as "blocklist", so the modern term is used throughout. en-US keys/values
untouched; en-GB needs no re-derivation. GLOSSARY §2.5 widened to cover blocklist; the
de/pl worksheet follow-up notes updated.

Gates: 40/40 i18n, tsc clean, full jest unchanged.

## 2026-12-25 — RightSidebar translates titles at render; two duplicate catalog keys found and a gate added

The last two R2 detector findings were the `RightSidebar` aria-labels. Fixed at the
render layer rather than the callers: `RightSidebar.tsx` now translates
`content.title` once with the hook-free `translate()` — the same pattern the views
sidebar already uses for its section titles — so every caller (pages *and* plugin
sidebar content) is covered without touching the `SidebarEventDetails` /
`SidebarEventDefinitionDetails` factories. Both aria-labels became
`t('{title} sidebar', …)` / `t('{title} sidebar (collapsed)', …)`, and the raw
`expandTitle`/`closeTitle` props became `t('Expand sidebar')` / `t('Close sidebar')`.
Six new keys across the four locales, all term-consistent with existing precedents
(`Dashboard-Seitenleiste`, `Panel boczny…`, `barre latérale`, `Replay-Suche`,
`Alarm`/`Ereignis`/`zdarzenie`). en-GB re-derived.

Appending the keys exposed **two pre-existing duplicate keys** that `JSON.parse`
had been silently collapsing (last-occurrence-wins):

- `'Resize {column} column'` in common.json — de/pl had *two different values*
  (width vs size); kept the last (*Größe*/*rozmiar*, matching the `Resize sidebar`
  precedent), dropped the first.
- `'Archiving is enabled'` in streams.json — in **pl-PL the live value was the
  typo**: parsers kept the last, so the UI rendered `Archiwacja` (missing `z`).
  Kept the correct first occurrence, which fixes a user-visible typo, and
  reordered pl streams.json to match the en-US key order.

The existing uniqueness gate only caught *cross-file* duplicates; within-file ones
were invisible to key-based checks. Added a raw-text scan gate
(`has no duplicate key within a single domain file`) so this can't recur. Also
committed a leftover one-line fix in `OTXAdapterDocumentation.tsx` (the last raw
`<h5>` label there, `HTTP Connection Timeout`).

Detector: 22 → 20. Gates: 40/40 i18n, tsc clean, full jest 945 suites / 5,386
passed / 2 skipped (+1 = the new gate).

## 2026-12-25 — allowlist terminology: decided in all three locales, 22 values migrated

The `allowlist` section opened in the three review worksheets (batch 4a) got a
maintainer decision the same day: **de *Positivliste*, pl *lista dozwolonych*,
fr *liste d’autorisation*** — all native terms, matching the project's
translate-when-established principle.

The inventory behind the migration was messier than the worksheets suggested:

- **pl** already mixed the *allowlista* loanword (10 values) with a native
  *dozwolone/dozwolonych* adjective family (`Dozwolone adresy URL`,
  `Konfiguracja dozwolonych adresów URL`). The migration unified on the noun
  term *lista dozwolonych* (full declension set recorded) and turned the
  loanword verb `Allowlistowane` into the adjective form.
- **de** mixed the *Allowlist* loanword (11 values) with the older *Whitelist*
  inside the long help text (3 forms). Both families migrated to
  *Positivliste(n)* — *Whitelist* is gone from the catalog entirely.
- **fr** needed exactly one value: the batch-4a outlier. The rest of the fr
  catalog had already standardized on *liste d’autorisation* (6+ keys), so the
  decision ratified the existing term and repaired the outlier.

`GLOSSARY.md` gained §2.5 with the per-locale terms, declensions, and the known
asymmetry: *blocklist* is still a loanword in de (`Blocklist`) and pl
(`blocklisty`) while fr is native (`liste de blocage`) — full symmetry would
mean de *Negativliste* and a pl native term; deliberately left as a reviewer
follow-up rather than expanded silently. All three worksheet sections are now
adjudicated (K/N/D filled with decisions + dates). en-US keys and values are
untouched (they are the English source), so en-GB needed no re-derivation.

Gates: 39/39 i18n, tsc clean, full jest unchanged.

## 2026-12-25 — R2 batch 4a/4c: the long-forms and the MetricCell vocabulary fix

**Batch 4a — the 9 long-form `help=`/`prefix=` texts** (10 keys; the rotation
strategy needs two — base and the conditional "max rotation period" variant):
UrlAllowList, ProcessingConfig (Future Timestamp Normalisation), FieldLimit
×2, IncreaseFieldLimit, rotation strategy, RawMessageLoader, Throttling,
ImportExtractors. Terminology taken from catalog precedent: de keeps
*Allowlist* (per "Disable Allowlist" → "Allowlist deaktivieren") and
*Grace Period* (identity there), translates Future Timestamp Normalisation
as *Normalisierung zukünftiger Zeitstempel*; pl uses the loanword
*allowlista*; fr uses the *allowlist* loanword (flagged for review — no
fr precedent in the catalog). ImportExtractors' `prefix` carried an embedded
newline from its multi-line template — normalized to a single space in the
key (same treatment as the batch-2 double space).

**Batch 4c — the vocabulary checks resolved 1 fix, 4 documented deferrals:**

- **MetricCell: FIXED.** `METRIC_COLUMN_TITLES` ('Indices', 'Documents',
  'Size on Disk', 'Deflector', 'Fields') were English literals; only 2 of 5
  were catalog keys, so 3 metric column *headers* were silently falling back
  to English too (they render through the table chokepoint). Added the 3
  missing vocabulary keys + the frame key; the retry aria-label now
  translates the metric via `translate(title)` (dropping the `.toLowerCase()`
  that would have broken key lookup — 'indices' is not a key, 'Indices' is).
  The accessible name therefore changes from 'Retry loading indices …' to
  'Retry loading Indices …' — deliberate: the aria-label should mirror the
  visible column term; `IndexSetsOverview.test.tsx`'s assertion updated
  accordingly (the one test the change touched).
- **LoadBalancerStatusCell: DEFERRED** — interpolates the server-provided
  enum (`node.lb_status`, e.g. `ALIVE`); a translated frame would only
  decorate an English data word. Needs the enum-vocabulary decision.
- **ProcessingStateCell: DEFERRED** — the `ENABLED`/`DISABLED` literals are
  the *visible badge text*; translating changes the visible case. Design
  decision, not a mechanical fix.
- **RightSidebar ×2: DEFERRED — and this check found a new upstream leak:**
  callers pass **raw English titles** into the sidebar context (e.g.
  `title: 'Replayed Search'` in `EventReplaySearch.tsx`) — bug class 2
  (module-level bindings). Keying the `{title} sidebar` frame would mix a
  translated frame with English data; the proper fix is upstream, at the
  bindings. Recorded as its own follow-up.

Detector: **R2 25 → 15** (total 22: R1 7 non-prose, R3 0). The 15 remaining
are exactly the planned deferrals: 11 runtime-English interpolations (batch
B, awaiting the term-mapping decision) + the 4 above. Catalog: 5,246 →
**5,260 keys × 5 locales** (14 new, en-GB re-derived). Gates: tsc OK, zero
lint findings on touched code, full suite 945/5,385 — counts identical
(ninth en-US transparency hold).

## 2026-12-25 — R2 batch 3: the feature dirs (52 findings, 62 keys)

Third R2 batch: **52 transformations across 44 files** with **62 new keys ×
5 locales** (catalog 5,246) — ternary fragments split into per-branch keys
(13 ternaries, each branch re-verified against the original after the
batch-1 inversion lesson), whole-message frames for the node-title family,
the collector-configuration modal, the grok-pattern modal, the event
bulk-replay items, the lookup-tables action tooltips, the stream metric
tooltips, and the two `Delete condition`/`Delete action` keys shared by
RuleBuilder and FilterRulesFields.

Worth recording:

- **Uniform `translate` + auto-import** for every touched file — the scope
  lesson applied preemptively; tsc found nothing (first batch with zero
  scope errors).
- `LoadBalancerStatusCell`/`ProcessingStateCell` (**deferred**): the
  interpolated `status` is a server/technical enum (`ENABLED`/`DISABLED`,
  `ALIVE`) — the runtime-English class, not a frame problem.
- `MetricCell` and `RightSidebar` ×2 (**deferred**): interpolate constant-map
  titles / upstream `content.title` values whose localized-ness is unverified
  — check the vocabulary before keying the frame.
- `ConnectionSuccess`'s captions carry a nested ternary suffix
  (`${receiving ? '' : ' - checking every few seconds'}`) — two whole-message
  keys per caption; the `moment.duration().humanize()` value is already
  locale-aware (moment follows the UI language), so it interpolates safely.
- `ReassignFleetModal`'s `descriptor` variable (English singular/plural) was
  bypassed for a count-selected pair of keys — behavior identical.
- pl `Show all {count} attributes` uses the numeric-approximation wording;
  flagged for the review worksheet as before.
- **The gates caught a real catalog error:** two new keys collided with
  existing ones in *other* domains — `Create notification` (already in
  server.json) and `Update configuration` (already in common.json). Keys are
  global, so the fix was removing the new duplicates (the originals serve);
  en-GB re-derived. Process lesson: before adding a key, grep the **whole**
  catalog, not just the target domain — batch 1 established the reuse habit
  and batch 3 skipped it. `messages.test.ts`'s uniqueness gate is the
  backstop, not the check.

**Deferred to batch 4 (25 findings, all specced in `IDEAs.md`):** the 11
runtime-English interpolations (views ×10 + RestrictedAccessTooltip), the 9
long-form `help=`/`prefix=` texts (UrlAllowList, ProcessingConfig, FieldLimit
×2, IncreaseFieldLimit, Rotation strategy, RawMessageLoader, Throttling,
ImportExtractors), and the 5 vocabulary-check deferrals above.

Detector: **R2 77 → 25** (total 318 → 32: R1 7 non-prose, R3 0). en-GB
re-derived. Gates: tsc OK, zero new lint findings, full suite 945/5,385 —
counts identical (eighth en-US transparency hold).

## 2026-12-25 — R2 batch 2: pages, inputs, permissions (46 findings, 38 keys)

Second R2 batch, the biggest directory first: **35 of the 36 `src/pages`
findings, all 6 `components/inputs`, all 5 `components/permissions`** — 46
transformations across 35 files, **38 new keys × 5 locales** (catalog 5,184).
Page titles are the formulaic core of the defect class: `Edit Role {name}`,
the six-member *of node {shortNodeId} / {hostname}* family, the
*Edit/View "{title}" Event Definition / Notification* set, and the
extractor-page frames — including the three templates that *contained a
`translate()` call* (`{translate('New extractor for input')} ${input.title}`):
the interpolation belonged inside the message all along; the keys are now
whole messages (`New extractor for input {title}`).

Details worth keeping:

- `{productName} Enterprise` went in as an **identity key** (the product
  hook value never translates) — same treatment as `Debug`/`OK`, so the
detector goes quiet instead of carrying a known-skip.
- `Edit  "…" Index Set Field Type Profile` had a **double space in the
  source**; the key normalizes it (the en value is the clean string).
- fr punctuation follows the catalog: `Data Nodes : …`, `Jeu d'index : …`
  (space before colon), `« … »` around titles.
- 7 pages use `t` (useTranslation-only files), the rest `translate`;
  9 files got the import. **One scope surprise:** ShowMessagePage's `t`
  was out of scope at the edit line (the hook lives in a different
  component of the same file) — tsc caught it, switched to `translate`.
  Lesson, twice now: a file importing `useTranslation` does not mean `t`
  is in scope at every line; when unsure, `translate` is the safe default.
- **Deferred:** `ImportExtractorsPage`'s long `prefix=` help text (goes with
  the `help=` long-forms in batch 3), the 10 `views/` runtime-interpolation
  findings, and the 11 shared-surface ones.

Detector: **R2 123 → 77** (R1 7 non-prose, R3 0; total 318 → 84). en-GB
re-derived. Gates: tsc OK, lint zero findings on touched code, full suite
945/5,385 — counts identical (sixth en-US transparency hold).

## 2026-12-25 — R2 batch 1: the shared surfaces (28 findings, 25 keys)

First fixes of the R2 backlog, scoped to the shared components
(`components/common` + `views/components`) per the priority order: **28 of the
39 shared findings fixed** across 24 files with **25 new keys × 5 locales**
(catalog 5,146) — the whole-message keys the methodology in `IDEAs.md`
specced: `Configuration for {title}`, `Resize {column} column`,
`Sort by {option}`, `Filter {column}`, `Create {entity}`, ternary branches
as separate keys (`Select/Deselect entity`, `Sort descending/ascending`,
`Display sidebar as overlay/inline`, `Select type single date/range`,
`Copy/Move widget`), and the two-sentence sidebar reset tooltip.

**Four fixes needed no new keys** — the catalog already had them, the code
just wasn't using it: `Slicing by {column}` (ThDragOverlay),
`Sort descending`/`Sort ascending` (SliceFilters), `Create rule`/`Update
rule` (HighlightForm — its `submitButtonPrefix` variable became dead and
was removed), `Copy widget` (MoveWidgetToTabModal). Same lesson as the
`DashboardActions` fragment fix of 2026-12-24: check the catalog before
writing a key.

**11 shared findings deferred as a design decision, not an oversight:** they
interpolate **English runtime values** into the template — ViewHeader's
typeText (`view.type.toLowerCase()`), AbsoluteTimeInput/RelativeRangeValueInput's
range/fieldName, QueryValidationDisplay's validation state, RestrictedAccessTooltip's
capability verb. Translating the frame around an English interpolation is the
half-translated state (bug class 4), so these need a term-mapping decision
(first: which localized term for `view.type` — note pl already migrated
dashboard → panel). Recorded in `IDEAs.md`.

Mechanics: line-targeted transformations (bottom-up per file, asserted
against the detector's exact snippets), `translate` import added to the nine
files that had none, oxfmt + eslint --fix afterwards. Lint on the touched
set: zero findings (the ten "warnings" were eslint ignoring the JSON
catalog files passed to it). en-GB re-derived.

**The suite caught a logic inversion the type checker could not:** the
HighlightForm fix rewrote `` `${submitButtonPrefix} rule` `` (prefix =
`rule ? 'Update' : 'Create'`) as `rule ? 'Create rule' : 'Update rule'` —
branches swapped, both keys valid, tsc silent. Five HighlightForm tests
failed on the button name; caught, fixed, green. Lesson: when a transformation
reorders a conditional's fragments into whole messages, the test run is part
of the transformation, not a follow-up — and the other five ternary fixes
were re-verified branch-by-branch against their originals before committing.

## 2026-12-25 — R3 closed out: the missed leak, the prop-driven dialogs, and a smarter detector

Re-running the detector after the R1 batches caught one leak the R3 pass had
missed — `RulesPage.tsx`'s `window.confirm(`Do you really want to delete rule
"${rule.title}"?`)` (it even carried a `TODO: Replace with custom confirm
dialog`). Fixed with a new whole-message key.

**`ConfirmLeaveDialog` was a leak cluster surfacing through R3:** the common
leave-page guard takes its prompt as a `question` **prop**, and all three
callers passed raw English (`Discard your unsaved configuration changes?`,
`Do you really want to abandon this page…` ×2), on top of a raw
`'Are you sure?'` default. Fixed without touching the callers: the component
now renders `translate(question)` — the prop *is* the English source id, and
`translate()`'s id fallback handles unknown strings — plus two new keys. This
is the render-site-chokepoint pattern applied to a dialog prop.

**`IndexerClusterHealth`'s `{name?.distribution || 'Elasticsearch'} cluster`**
was a split text node (bug class 1/7) — the last translatable R1 finding —
now a whole-message `'{distribution} cluster'` key (de `{distribution}-Cluster`,
pl `Klaster {distribution}`, fr `Cluster {distribution}`; the distribution
names are product values, never keys).

**Detector hardening:** R3 now sees through ternaries of `t()`/`translate()`
calls (EntityShareModal's conditional confirm was a false positive) and an
allowlist of known translated wrappers (`confirmMessage` — the detector
cannot resolve local declarations; the allowlist is documented and must be
audited when it changes). One real bug in the hardening itself, caught by
running it: TypeScript `Identifier` nodes carry `.text`, not `.name`.

**Detector state: 318 → 158. R3 is at 0.** R1: 7 (the four non-prose texts
`&nbsp;`/`&emsp;`/`JSON`/`OS` only). R2: 151, triaged in `IDEAs.md`.
Catalog: 5,117 → **5,121 keys × 5 locales** (en-GB re-derived).

## 2026-12-25 — R1 burn-down batch 2: keys for the rest, three fragment fixes, R1 down to 8

Batch 2 finished the mechanical part of R1: **28 new keys × 5 locales** (the
codemod's allowlist grew, so re-running `fixRawLabels.js` wrapped **25 more
labels**), plus **three manual fragment fixes** the codemod can't do by design
— split text nodes (bug class 1/7) that need whole-message keys:

- `SystemOverviewDetails`: `{cond ? 'Pause' : 'Resume'} processing` →
  `translate(cond ? 'Pause processing' : 'Resume processing')`
- `ClusterHealthInfo`: `Force {cond ? 'Disabled' : 'Enabled'}` →
  `translate(cond ? 'Force Disabled' : 'Force Enabled')`
- `DataNodeStatusCell`: `queued for {action_queue}` →
  `translate('queued for {actionQueue}', …)`

Terminology decisions taken from catalog precedent, not guesswork: pl keeps
the lowercase invariant *collector* in compounds ("Status collector", "Logi
collector" — per "Cykl życia collector"), de/fr translate Event (Ereignisfelder
/ Champs d'événement), fr keeps *Notifications* and capitalizes *Collector*
(§2.3). `Debug` and `OK` went in as identity keys (invariant in every locale)
so the codemod can wrap them and the detector goes quiet. Badge case follows
the source (`closed`/`reopened` stay lowercase).

**Detector after batch 2: R1 142 → 8.** The remaining 8 findings are 4
non-prose texts (`&nbsp;` ×4, `&emsp;`, `JSON`, `OS` — skip by decision) and
one `cluster` label (IndexerClusterHealth) deferred pending pl/fr terminology
check. R2 unchanged (151, needs adjudication); R3 unchanged (7 helper false
positives — teach the detector about `confirmMessage` wrappers next time).

Catalog: 5,089 → **5,117 keys × 5 locales** (en-GB re-derived). Gates: tsc
OK, 945 suites / 5,385 passed — counts identical (en-US transparency again).
Lint on the touched subset: only pre-existing findings (setState-in-effect,
two jsx-a11y on untouched controls, product-name warnings in the security
teaser, no-alert on pre-existing confirms) — verified none on touched lines.

## 2026-12-25 — R1 burn-down batch 1: the codemod wrapped 106 labels

`dev/i18n/fixRawLabels.js` — a new AST codemod — wrapped **106 of the 142 R1
raw JSX labels** across 86 files in `translate('…')`. Design choice that made
the batch safe: the allowlist is **the catalog itself** — a text node is only
rewritten when its text is an existing en-US key, so the codemod can never
invent a key or blindly translate a fragment; everything else is deferred and
reported (31 unique texts remain, split in `IDEAs.md`: 4 non-prose, ~16
missing-key, ~11 fragments needing context).

`translate` rather than the `t()` hook everywhere — module-level, no hook scope
to get wrong (the R3 batch was bitten by exactly that), with `ConfirmDialog`
precedent. Files missing the import got it added.

Mechanics worth recording: the project's formatter is **oxfmt** (`yarn format`),
not prettier — `.prettierrc.json` is legacy and `@graylog/prettier-config` is
not even installed, so `npx prettier` fails on every file; the codemod's raw
output (double quotes, glued closing tags) was normalized with
`npx oxfmt <files>` + `eslint --fix`. Post-batch lint leaves exactly the four
pre-existing findings (KeyValueTable no-alert warning, two jsx-a11y errors on
untouched radio/textarea controls, QueryTitle setState-in-effect) — verified
none sit on codemod-touched lines.

Detector after the batch: **R1 142 → 36**, R3 25 → 7 (the R3 batch's fixes
confirmed), R2 unchanged at 151. No catalog change (5,089 keys) — the batch
added no keys by design; en-GB untouched.

## 2026-12-25 — R3 burn-down: the raw-argument native dialogs are translated

Burn-down step 1 of the rawStrings backlog: every `window.confirm`/`confirm`
site whose argument was a **raw string or template literal** now goes through
`t()`/`translate()`. 18 components, 24 new keys (×5 locales), zero behavior
change.

**Scope refinement found while converting:** `IndexDetails`, `ClosedIndexDetails`,
`ProfileActions`, `AllIndicesMaintenanceDropdown`, `StreamRule`, `StatusCell`,
`StreamActions`, streams `BulkActions` were already `t()`-wrapped — they are on
the 46-site native-dialog list but were never English leaks. The real raw list
was exactly the detector's R3 set minus the helper false positives.

**Approach: translate in place, not `ConfirmDialog` conversion.** The project's
defined standard is that *translated* text inside `window.confirm` is
acceptable (the 21 pre-existing sites); the defect was the English. Wrapping
fixes the leak at a third of the cost (no dialog state, no title keys, no
test-flow rewrites) and is transparent in en-US (id = source string), so every
confirm-stubbing test keeps passing unchanged. The `ConfirmDialog` conversion
stays recorded as the UX project it is (native OK/Cancel still follow the
browser language).

Notable shapes fixed:

- ternaries of whole messages (`SystemOverviewDetails` pause/resume — the
  `{cond ? 'A' : 'B'}` pattern from 2026-12-23, here both arms are keys);
- `BackendsOverviewItem`'s `confirmMessage(title, action)` helper built the
  sentence from an `actionName` fragment — now a switch over three
  whole-message keys (fragment concatenation, bug class 13, inside a helper);
- `RolesOverview`'s two-part message (role delete + "still assigned to N
  users") — the second part is now an ICU plural key;
- `EntityShareModal`'s nested-template fallback ("An entity (name not
  found)") — two keys, chosen by the ternary;
- `DataTable` (views legacy) ×2 sites, one shared key.

Two real lint errors were introduced and fixed in the same pass: `useCallback`
dep arrays missing `t` (CollectorRow, HighlightingRule). Pre-existing lint
issues left untouched (verified at HEAD): BackendWizard's two `react-hooks/refs`
errors, SystemOverviewDetails' bare-`confirm` warning, RolesOverview's
require-default-props warning.

Catalog: 5,065 → **5,089 keys × 5 locales** (en-GB re-derived — the rule kept
working). R3 detector findings should now be only the ~5 helper false
positives plus the translated-text sites (which R3 does not flag).

## 2026-12-25 — the raw-string detector: the invisible shape gets a metric

Every prop-level leak found today (six of them: TokenActions, TemplateActions,
IndexSetDeletionForm, FilterDeleteButton, ExtractorsListItem, GrokPatterns)
was found by hand or by writing a test — none by tooling. `dev/i18n/rawStrings.js`
now closes that gap statically: TypeScript-AST scan, three rules — R1 raw JSX
text in display components, R2 raw string/template literals in display-ish
props, R3 `window.confirm`/`alert` with non-translated arguments.

**First run: 318 findings** (R1 142 / R2 151 / R3 25) — a backlog the earlier
"long-tail drained" scan never covered: it evidently filtered single-word
labels (`<Button>Edit</Button>`) and template literals out of scope. Samples
verified real by inspection: `Wizard.tsx`'s raw Previous/Next, `FleetActions`'
raw `Delete` child overriding DeleteMenuItem's translated default,
`ViewHeader`'s `` title={`Edit ${typeText} … metadata`} ``. R3 also confirmed
the native-dialog inventory: **46 `window.confirm` sites, not the 9 first
recorded** (truncated grep — corrected in `IDEAs.md`), of which 25 pass raw
strings/templates and ~5 are helper-wrapper false positives (`confirmMessage`).

The detector is report-only until the backlog is adjudicated (burn-down plan
in `IDEAs.md`; `--strict` flips it to a CI gate at zero). Most R1 labels'
keys already exist; `Reset`/`Add`/`Apply`/`View` need adding. The corrected
`window.confirm` conversion plan (5 risk-ordered batches, test-stub rewrites
noted) replaces the earlier 9-site note.

## 2026-12-25 — extractor delete: a `window.confirm` leak and the native-dialog follow-up

Re-verifying the "extractor/template import has no confirmation dialog"
claim (it was right about ConfirmDialog — and wrong about the conclusion):
`ExtractorsListItem` deleted extractors through a **raw `window.confirm()`
template literal** — untranslated browser chrome — and its `Details`/`Delete`
action buttons were raw English. `ImportExtractors` indeed has no dialog
(paste flow), and the "template import" candidate was a lazy `import()` in
routing, not a UI feature.

**Fixed:** `window.confirm` → `ConfirmDialog` (the codebase's established
pattern for destructive confirms), new keys `Delete Extractor` and
`Really remove extractor "{title}"?` (common, 4 locales + en-GB; pl follows
the "Czy na pewno usunąć …" short form of the "Really delete index" sibling,
fr `l’extracteur « … »`, de keeps the invariant *Extractor*). Raw
`Details`/`Delete` → `translate(…)`. Dialog-render test, 4 locales — which
also caught that `EntityListItem` renders its actions **twice** (desktop +
mobile layout, CSS-hidden), so the test must pick among duplicates.

**Also fixed:** `GrokPatterns.tsx` had the same shape — a raw template literal
inside `window.confirm` (multi-line delete warning). Wrapped in `translate()`
with a new key (4 locales + en-GB; terminology per catalog: *Grok-Muster* /
*wzorzec Grok* / *motif Grok*). No test: the component is a paginated class
component and the fix is mechanical; the render check validates the key.

**Recorded, not done:** the remaining `window.confirm` call sites (9: IndexDetails,
ClosedIndexDetails, ProfileActions, AllIndicesMaintenanceDropdown, StreamRule,
StatusCell, StreamActions, BulkActions, GrokPatterns) pass *translated* text,
so they are not English leaks — but native dialogs render their OK/Cancel in
the **browser's** language, not the app locale. Converting them to
`ConfirmDialog` is a UX change, tracked in `IDEAs.md`.

Catalog: 5,062 → **5,065 keys × 5 locales**.

## 2026-12-25 — stream-rule delete leak (and the re-derivation rule proving itself)

The next dialog-render candidates from `IDEAs.md` turned out to be one target,
not two: `ExtractorsListItem` has no confirmation dialog and `ImportExtractors`
is a paste flow without one. The real find was
`streams/StreamDetails/output-filter/FilterDeleteButton.tsx`, whose confirmation
body was a raw template literal — `` `Are you sure you want to delete  ${title} rule ?` ``
— with the source English itself sloppy (double space, space before the `?`).
Replaced with the whole-message key
`Are you sure you want to delete the {title} rule?` (streams, 4 locales +
derived en-GB; pl "Czy na pewno chcesz …?" family, fr `« »`, de
"Möchten Sie … wirklich löschen?" per house style). Test: 4 locales.

Catalog: 5,061 → **5,062 keys × 5 locales**.

**The maintenance rule earned its keep immediately:** the first gate run after
the component fix failed `messages.test.ts`/`catalogGates.test.ts` because
en-GB had not been re-derived — exactly the drift the
`node dev/i18n/deriveCatalog.js en-US en-GB` rule exists to prevent, and the
gates caught it the same day the rule was written. Re-derive is idempotent
(23 spelling differences preserved, new key copied verbatim — no US spelling in
it).

Also refreshed the three `REVIEW-*.md` gate-results sections (they still quoted
5,056 × 4 / 35 tests / 930 suites from generation time).

## 2026-12-25 — en-GB pulled forward as a derived catalog

The roadmap's cheapest locale (IDEAs.md, "Locale tiers": *"en-GB is a derived
catalog … pull-forwardable as a quick win at any time"*) shipped ahead of Tier 2.

**Derivation, not translation.** `dev/i18n/deriveCatalog.js` copies the en-US
catalog and applies an explicit US→GB spelling table to *values* (keys are never
touched — ids are the English source strings and the parity gates compare
against en-US). 23 value differences across 18 files, every one printed for
review: colour family, organise/organised, analyse/analysing, organisation,
catalogue, cancelled, and lowercase noun *licence*.

**Deliberate keeps** (the table is conservative on purpose):

- `Analyzer` / `Index Analyzer` — Graylog feature names, not spelling variants;
- capitalized `License usage` — product concept, stays English (the lowercase
  noun converts; the entry must never become case-insensitive);
- `Licensed Enterprise clusters` — verb form, identical in British English.

**Placeholders are masked** during conversion (`{shareButton}`, `{link}` etc.
never rewritten) — the first derivation run exposed a `split` bug that dropped
them; fixed before shipping and re-verified placeholder-for-placeholder.

**Date order** is not a catalog concern: `dateFnsLocale.ts` now maps `en-GB` to
date-fns `enGB` (day-first calendar); moment's `en` fallback is already
day-first. `locales.ts` registers `en-GB` (display name "English (UK)"; `en-US`
stays first as the parity reference, and plain `en`/`en-AU`/… still fall back to
en-US). The script-purity gate got its en-GB script set; `LanguageSelect` and
the preferences context pick the locale up dynamically.

Maintenance rule (src/i18n/README.md): new en-US keys are re-derived with
`node dev/i18n/deriveCatalog.js en-US en-GB`, never hand-edited in en-GB.

## 2026-12-25 — dialog-render tests, three prop-level leaks, and the variable-id gate

### Dialog-render tests extended to three more dialogs

The `StreamDeleteModal.test.tsx` pattern (render in `AppIntlProvider`, force the
locale via localStorage, assert against the composed body text) is now applied
to:

- `TokenManagementActions.test.tsx` (token delete) — 4 locales
- `TemplateActions.test.tsx` (index-set template delete, via the More actions
  dropdown; the toggle is selected structurally because its aria-label is
  locale-dependent) — 4 locales
- `IndexSetDeletionForm.test.tsx` (index-set delete; imperative `open()` wrapped
  in `act()`, `fetchStreams` mocked) — default-set refusal in 4 locales,
  assigned-streams refusal + untranslated user-content stream titles in 3

15 tests. The index-set form test also encodes the "stream titles are user
content, never translate" rule as an assertion.

### Three leaks found by writing those tests — all fixed

All three are the same shape: **a raw string or template literal in a prop**, so
no prose scan and no render check saw them (the render check iterates catalog
*entries*, and these strings were never catalog keys):

1. `TokenManagementActions.tsx` — the trigger button was a raw `Delete`.
   Fixed with `t('Delete')` (key existed in all locales).
2. `TemplateActions.tsx` — dialog title was `` `Deleting "${title}"` ``.
   New key `Deleting "{title}"` (indices, 4 locales).
3. `IndexSetDeletionForm.tsx` — dialog title was `` `Delete index set "${…}"?` ``.
   New key `Delete index set "{indexSetTitle}"?` (indices, 4 locales; pl uses
   the "Czy na pewno chcesz …?" family per the convention).

A fourth leak came from the new detector (below): `MORE_ACTIONS_HOVER_TITLE`
(`'More actions'`, the MoreActions dropdown aria-label/hover on every entity
table) had **no catalog key** — English in all locales. Added to common ×4.

Catalog: 5,056 → **5,061 keys × 4 locales** (`Deleting "{title}"`,
`Delete index set "{indexSetTitle}"?`, `User-defined`, `Illuminate`,
`More actions`). `Illuminate` is an identity key documenting the GLOSSARY §2.3
fixed-name decision (precedent: `System`); `User-defined` is translated
(Benutzerdefiniert / Zdefiniowany przez użytkownika / Défini par l'utilisateur).

### The variable-id gap is now gated

`dev/i18n/variableIds.js` scans `src/**/*.{ts,tsx}` for `translate(CONST)` /
`t(CONST)` / `CONST[key]` call sites, resolves the constant's declaration
(`const` / `enum`, bracket-matched initializers), extracts its string-literal
members, and checks them against the merged en-US catalog. First run: **32 call
sites, 0 unresolved declarations, 0 dynamic initializers, 1 gap** (the
`INDEX_SET_CATEGORY_TITLES` case above — `Illuminate` adjudicated, `User-defined`
translated). The CI gate is `src/i18n/variableIds.test.ts` (3 tests): gaps must
be empty and the scan must not be silently empty. This closes the "Known
tooling limits" hole that let the Unsaved View breadcrumb ship English.

Known limits (documented in the script header): initializers built from runtime
data yield no members (listed under `dynamic`), `${…}` template members are
skipped, and matches inside comments are not filtered — triage by hand.

## Phase close-out (2026-12-24)

## Phase close-out — where the migration stands

**Catalog.** 5,052 keys x 4 locales (en-US, de-DE, pl-PL, fr-FR) across 18
domain files; parity, key-order, script-purity and ICU gates all green; full
jest 930/930.

**Detector suite** (`dev/i18n/`): render sweep, read-only explorer, mutation
explorer (with guard rails + input self-heal), screenshot sweep (PNG per input
lifecycle state), dropdown sweep (selects + opened menus), plus the catalog
gates, termAudit, mixed, sentences and localeCheck. Between them they have
found every leak class below; none of them can judge translation *quality*.

**LEAK class: closed.** 12 distinct strings at baseline, 5 remain, all
adjudicated non-bugs (backend data titles, index-type names, the Polish plural
of `t('Roles')`, dashboard-title cards). The ruling is recorded above; do not
re-fix them.

**RAW tail: bounded.** Third-party a11y strings (react-aria / table internals —
override-vs-upstream is a product decision) and open-ended backend sets
(input-type display names). Everything with a stable string has been keyed.

**Open, in order:** human review passes (fr/de/pl); backend Natty language
support.

**Resolved 2026-12-24 (items 2-7 of the previous open list):** quality-bar and
sourcing decision recorded in IDEAs.md; third-party a11y strings left
untranslated by decision; Natty scoped as a backend follow-up with the interim
UI caveat; input-type display names keyed (descriptive ones only; product and
protocol names stay English by the same ruling as Collector/Sidecar);
dropdown-sweep selector widened and hardened against navigating triggers; the
dev input is RUNNING again -- after the clean backend restart its start button
worked, and no recreation was needed.

## 2026-12-23 — button/label sweep + server-provided strings

### New detector: raw button/label scan

Static scan of `src/**` (excluding tests, mocks, fixtures) for button-ish JSX —
literal children of `*Button|MenuItem|Action|Dropdown|Label` plus `label=` /
`title=` / `text=` / `caption=` props — cross-referenced against the merged
catalog. Result: **129 distinct strings, 65 already catalogued (missing `t()`
call, bug class 5) and 64 never wrapped (RAW)**.

This is now the highest-yield *static* detector for short UI strings; the
runtime sweep remains the only detector for prose inside composed sentences.

Key extraction must use a real string scanner. A regex that swaps `'`→`"`
before `JSON.parse` silently corrupts any source string containing an
apostrophe and produced 4 phantom "missing" keys while hiding 4 real ones.

### Server-provided strings — now keyed

`translate()` falls back to the id, so wrapping a server string is safe even
when an admin has changed it; the catalog only needs to match the *default*.
Exact defaults were pulled from the backend rather than guessed:

| source | strings |
| --- | --- |
| `LoggersResource.java:80–86` | 4 subsystem descriptions (Loggers page) |
| `SearchesClusterConfig.java:41–81` | 19 time-range / auto-refresh / surrounding labels |

The time-range and refresh labels are rendered at three chokepoints
(`RefreshControls`, `TimeRangePresetDropdown`, `SurroundingSearchButton`), all
now wrapped in `translate()`.

> **Upstream typo:** `SearchesClusterConfig` defines `Period.seconds(2)` as
> `"2 second"` (missing `s`). The catalog key must match it verbatim, so the
> key is `2 second` while every translation is grammatically correct.

### Calendar locale

`react-day-picker` renders month captions and weekday names from a date-fns
`Locale` and defaults to `enUS`. `date-fns` was present only transitively; it
is now a direct dependency (`^4.1.0`, already resolved in `yarn.lock`, so no
new resolution) and `i18n/dateFnsLocale.ts` maps the UI locale to it.
`DatePicker.tsx` is the only `DayPicker` call site, so one chokepoint covers
every calendar.

### `oxfmt` and the four i18n docs — RESOLVED (`a8ad447ca0`)

The backlog is cleared: `yarn oxfmt src` swept the **177 files** the migration
had left un-formatted (long single-line `translate('…')` calls wanting a
trailing-comma wrap) and landed as its own `style:` commit, deliberately kept
out of the functional ones so they stayed reviewable.

`oxfmt --check src` now reports **exactly four files and nothing else**: the
`src/i18n/*.md` docs. Those stay out of the formatter's scope on purpose —
oxfmt's markdown handling pads table cells destructively (it has previously
doubled GLOSSARY.md from 24KB to 49KB).

**Standing rule:** if you run `oxfmt src` mid-change, `git checkout` the four
i18n docs afterwards, or the commit picks up a 25KB phantom diff.

A follow-up `style(lint)` commit (`ecd33e9fae`) cleared the lint debt this
branch had introduced: import order in 27 files, and a genuinely buggy missing
`t` in four hook dependency arrays (a memo that does not recompute keeps
rendering the previous locale's `t`). `yarn eslint src` went 131 → 77 errors;
the remainder are pre-existing and unrelated to i18n.

### Bug classes added

- **14 — module-scope string defaults.** `label = 'Index Set'`,
  `createSelectPlaceholder = 'Add a field'`, `children = 'Resume startup'` are
  evaluated before any provider exists, so they can never be translated where
  they are. Fix is `?? t(…)` inside the component, not at the default site.
  Three instances found; all three were invisible to every prior detector.
- **15 — prop-default English.** Same root cause reached through a *prop*
  default rather than a local constant (`ResumeStartupButton`).
- **16 — ICU tag syntax in a message value.** `<empty>` and `<deleted input>` look
  like ordinary punctuation but `<…>` is **ICU tag syntax**: react-intl parses it
  as a rich-text placeholder, so the brackets never reach the screen and the
  gate reports a leaked placeholder. Both were reverted to plain constants in
  `HumanReadableStreamRule.tsx` rather than "fixed" — translating them would need
  the EN source to change shape. **Rule:** no `<…>` in a message id or value;
  use square brackets if the delimiter must stay visible.

  This is the one case where the catalog gates *prevented* a shipped bug rather
  than merely describing one — worth keeping as evidence they earn their place.


---

## 2026-12-23 — closing the remaining open items

Everything from the previous "open items" list is now closed except the two
that need a human (fr/de review) and the `oxfmt` backlog.

### `DIAGNOSIS_HELP` (bug class 14, at scale)

All nine entries were module-load constants or `(productName) =>` template
literals, so none could be translated where they stood. All nine are now
`() => translate(...)` (the two product-name ones keep their parameter), and
the **three help popovers that composed them were rebuilt as single ICU
messages** with the section headers (`This Input Is Listening On:` etc.)
inside the message and the bodies interpolated — bug class 13 again.

11 call sites across `InputDiagnosisOverviewTab.tsx` and
`DiagnosisMessageErrors.tsx`.

### Capability display vs. capability identity

`CapabilitySelect` rendered `capability.title` straight from the server, and
`_initialCapabilityId` in `GranteesSelector` picks the default by comparing
`capability.title === 'Viewer'`. Translating the title naively would have
broken default selection. Fixed by translating **only the display label** and
keeping `value: capability.id` (and the raw comparison) untouched.

Rule of thumb recorded here: when a server string is *also* used as an
identity, translate at the render site, never at the source.

### Integration field labels

`FormikInput` passes `label` through to `Input` with no chokepoint, so there
was no single place to fix. Wrapped `label` / `title` / `placeholder` / `help`
/ `aria-label` / `buttonContent` / `description` / `header` / `tooltip` /
`ariaLabel` / `caption` at 35 call sites in `src/integrations` and
`src/threatintel` (113 wraps), adding the `translate` import where missing.

Two things the mechanical pass got wrong and a human had to catch:

- it wrapped an **example ARN** (`arn:aws:sts::123456789012:assumed-role/…`)
  used as a placeholder — an example identifier is not prose;
- it faithfully carried over a **trailing space** baked into two EN source
  strings (`'Custom Message Template '`), which would have become two separate
  catalog keys. Stripped at source.

### Verification

- `yarn tsc --noEmit` exit 0
- `yarn jest src/i18n` 33/33
- `yarn jest` 930 suites, 5,292 passed, 2 skipped — unchanged
- missing-key re-derivation reports **0**
- `yarn eslint` clean on touched files except **3 pre-existing
  `react-hooks/set-state-in-effect` errors** in `aws/cloudwatch/StepHealthCheck.tsx`
  and `aws/common/FormWrap.tsx`, which predate this work and are untouched by it.

---

## 2026-12-23 — scanning the neighbourhood of recent fixes

Asked to look around the just-fixed areas for leftovers. The method works — it
found 19 real strings — but four of the five bugs found were **bugs in the
scanner**, not in the app. Recording them because a scanner with silent gaps is
worse than no scanner: it reports "clean".

### Scanner gaps that hid real leaks

1. **A length cap hid the longest strings.** The earlier wrap script capped prop
   values at 60 chars, which silently skipped every multi-sentence `help=` /
   `description=`. Long values are exactly where prose leaks live. **No length
   cap** on prose scanners.
2. **Character-class gaps.** Each of these skipped real strings without any
   error: `;` (from `&amp;`), `_` (field names like `full_message_json`), and a
   **leading digit** (`1-128 alphanumeric characters…`). Build the class from
   failures, not from imagination — or drop it and filter afterwards.
3. **Decode entities before matching, not after.** `&amp;` failed the class test
   before the `&amp;` → `&` rewrite ever ran.
4. **`group(1)` where the value was `group(2)`.** A detection pass reported
   `label`, `help`, `placeholder`, `aria-label`, `submitButtonText` as missing
   *keys* — it had captured the prop **name**. Five phantom findings out of 24.

### Deliberately out of scope

`TeamsNotificationForm.tsx` and `emailNotificationTemplates.ts` build **HTML
payloads sent to Microsoft Teams / email**, with `<b>Title:</b>`-style labels
inside template literals. These are not Graylog UI: localising them would
translate the *recipient's* notification content, which depends on the
recipient's language, not the operator's. Left alone on purpose — **do not
"fix" these.** The same reasoning covers example values in adapter docs
(`<strong>jane</strong>`, `<strong>utf-8</strong>`) and masked placeholders
(`AK****************`).

### What the sweep actually found

`<dt>` labels in `OTXAdapterSummary` / `WhoisAdapterSummary` /
`ThreatIntelPluginConfig` / `SidecarStatus`, 11 long help texts in the AWS and
threat-intel field sets, and a `Volumes &gt; 75% full` that was both an
undecoded entity and untranslated.

**Lesson for next time:** the `<dt>` / `<h5>` / `<th>` child scan is a cheap
high-yield detector — those elements are labels by construction, so unlike
arbitrary JSX text they need almost no prose heuristic to avoid false positives.

---

## 2026-12-23 — the `{cond ? 'A' : 'B'} text` shape

Found on the Sidecar Failure Tracking page (`Hide inactive sidecars` rendered
fully English). One screenshot exposed **five** instances of the same shape
across unrelated components:

```jsx
const showOrHideInactive = onlyActive ? 'Include' : 'Hide';
<Button>{showOrHideInactive} inactive sidecars</Button>          // SidecarList x2
title={`${isActive ? 'Hide' : 'Show'} ${label}`}                 // EntityDataTable x2
{showDetails ? 'Hide' : 'Show'} details                          // ThroughputSection
hideLabel = 'Hide'                                               // Spoiler (class 14)
```

The distinguishing feature is that the **translated word is a variable or a
ternary branch, and the untranslated part is the literal text next to it**. So
the leak is invisible to any check that looks at the variable, and invisible to
one that looks at the literal only in isolation.

**Detector — cheap and high yield:**

```
grep -rnE "\{[a-zA-Z]+[A-Za-z]*\} +[a-z]|'Hide'|'Show'|'Include'" src --include=*.tsx
```

then filter out anything already inside `translate()`/`t()`. Five hits, all real.

**Fix shape:** collapse to whole messages per branch —
`cond ? t('Hide {label}', { label }) : t('Show {label}', { label })` — never a
concatenated prefix. The branch must own the whole sentence, because word order
differs by language.

### Terminology check that prevented a new inconsistency

Drafted the Polish as *sidecarów* / *nieaktywne sidecary*. The catalog uses
**`sidecars` 23 times and `sidecarów` zero times** — the English plural is the
established form, consistent with the C1 invariant-product-name decision.
Rewrote to match before writing anything.

**Rule:** when adding a term, count the existing forms first —
`grep -rohE 'sidecarów|sidecars' src/i18n/messages/pl-PL/` — rather than
picking the form that looks most grammatical in isolation.

---

## 2026-12-23 — the ternary detector was too narrow (corrected)

The `{cond ? 'A' : 'B'}` note added earlier in this session documented the right
*shape* but shipped a detector scoped to **JSX children and JSX text only**. The
Pipelines screenshots proved that insufficient — the same defect lives in props
and in `const` initialisers:

```jsx
submitButtonText={create ? 'Create pipeline' : 'Update pipeline'}   // prop
{create ? 'Add new stage' : 'Edit'}                                 // bare expression child
const pageTitle = isNewPipeline ? 'New pipeline' : `Pipeline ${t}`;  // variable
label={selectedItems === 0 ? 'Select all' : `${n} selected`}        // template arm
```

**Corrected detector** — scan *any* line for a string literal in either arm of a
ternary, skipping lines that already contain `t(`/`translate(`:

```
(?:\?|:)\s*'([A-Z][^']{2,70})'
```

Over `src/` (excluding tests/mocks/`.d.ts`) that yields **1,657 distinct
literals: 335 already in the catalog (missing `t()`) and 1,322 never wrapped.**
That is the real size of the remaining button/label backlog, and it is far larger
than the 64-string figure the earlier JSX-only scan reported. Treat any
"we're nearly done" estimate based on the narrow scan as wrong.

### Table headers: translate at the formatter, not in the array

`ProcessingTimelineComponent` and `StageRules` build `const headers = [...]` and
render `{header}` raw. The array entries are **also column identities** —
`if (header === 'Actions')` decides the cell class — so they cannot be
pre-translated without breaking that comparison.

Fix: leave the array as English keys and wrap at the single render chokepoint,
`<th>{translate(header)}</th>`. One line translates every column, and identity
comparison keeps working. **Rule:** when a string is both display text and an
identity, translate at render (same rule as capability titles and matcher types).

### Enum values are not display text

`types.ts` and `StageForm` contain `'ALL'`, `'EITHER'`, `'PASS'`, `'DEFAULT'`.
These are **server enum values**; translating them would corrupt the payload.
`Stage.tsx` is the instructive case — it switches on the raw enum and only the
*display* arm is translated:

```js
case 'ALL': matchText = t('all rules'); break;
```

A blanket "wrap every literal in a ternary" pass would have broken this, which is
why the 1,322 figure above is a *candidate* list, not a to-fix list.

### Also fixed in this cluster

`SearchForm` placeholder prop default (class 14); `Stage` `Contains N rules`
suffix (now a plural message); `Throughput:` prefixes; `Pipeline` prose passed as
`noConnectionsMessage` / `noItemsText` string props; and a `window.confirm`
delete-pipeline template literal.

`DEFAULT_ROUTING_PIPELINE = 'Default Routing'` is deliberately left alone — it is
a pipeline **name** used for lookup, not display text.

---

## 2026-12-23 — two scoped detectors: buttons and table headers

The 1,657-candidate ternary sweep is the right *inventory* but the wrong *work
list*. Splitting it into two narrow, high-precision categories made it
tractable, and both are worth keeping as standing detectors.

### Buttons — 152 candidates, of which only 24 are actually buttons

The discriminator is **which detector found it**. Scanning by *shape* rather than
by context produced 152 raw labels, but 128 of those were only ever flagged by
the generic `action-def` rule — they are **select options and dropdown entries**
(`ASN database`, `City database`, `Linux`, `Windows`, `Darwin`, `Boolean`), not
buttons. Restricting to button-specific evidence (`<XxxButton>` children,
`submitButtonText` / `submitLoadingText` / `buttonContent`, and ternary arms
inside those) leaves **24**, essentially all real.

**Rule:** a label is a button only if a *button-shaped* context found it. Do not
promote a generic `name:`/`label:` hit to the button list.

Fixed in this pass (10 files, 31 wraps): `InputStateControl` (Start/Stop/Stopping/
Starting), `AdapterForm`, `CacheForm`, `FleetFormModal`, `SourceFormModal`,
`RuleForm` (`Update rule & close`), `FilterRuleForm`, `ChangeFieldTypeModal`,
`DataNodeConfigurationForm`, `AggregationConditionsFormSummary`.

### Table headers — 42 candidates, ~35 real

Three sub-families, each with its own fix:

| family | example | fix |
| --- | --- | --- |
| widget config panels (`visualizations/*/bindings.tsx`) | `Axis Type`, `Color Scale`, `Interpolation` | translate the `title:` at render |
| node/cluster column toggles | `CPU`, `JVM`, `Memory`, `Storage` | same |
| `filterLabel` / `noDataText` props | `Filter Users`, `Filter Roles` | wrap the prop |

Two entries are **out of scope**: `emailNotificationTemplates.ts` builds the
email payload, already ruled out for the same reason as the Teams template.

Not fixed yet — this is the next cluster, and the list is stable.

### A scripting caution worth recording

Wrapping ternary arms mechanically is safe for **props** but corrupted **JSX
children** twice: a regex that captured `</Tag>` inside its replacement re-emitted
the closing tag, producing `<<Button …>{expr</Button …>{>`. Both sites were
repaired and `tsc` caught them immediately.

**Rule:** script the prop case; hand-edit the JSX-child case, or verify with
`tsc` after every file rather than after the batch. A batch-level `tsc` run tells
you *that* something broke, not *where*, and by then the next file has already
been mangled.

---

## 2026-12-23 — entity types were never translated at all

Reported from the "Ostatnio otwarte" widget: the description correctly said
*…zapisanych wyszukiwań i **paneli**.* but the row label above it read
**Dashboard**.

`useEntityTypeTitle` returned `lowerCase(type)` — the **raw GRN machine
identifier** (`dashboard`, `event_definition`, `search_filter`) — with no
translation step at all. It only *looked* like a word because `EntityListItem`
applies `text-transform: capitalize`, which upper-cases whatever string it is
given.

So this was not a missing key. Four of seventeen core entity types happened to
have catalog entries (`dashboard` → *panel*, `search` → *wyszukiwanie*,
`stream` → *strumień*, `role` → *rola*) and those entries were **unreachable**,
because nothing ever called `translate()` on the value.

**Fix:** translate inside the hook. Both consumers (`EntityListItem`,
`RecentActivityList`) are display-only, so one change covers every call site,
and unknown ids fall back to themselves via the usual `translate()` behaviour.
Plugin-supplied titles go through the same path.

Also fixed the two English fallbacks: `?? 'unknown'` and
`` ?? `(unsupported type ${itemType})` `` → an ICU message.

**13 new keys** for the entity types that had none. Note the underscore ones
(`event_definition`, `search_filter`, `sigma_rule`, `event_procedure_step`,
`collection_entities`) previously rendered as `Event_definition` — the keys are
the machine ids, the values are human-readable, so this is also a spelling fix.

### Detector idea worth keeping

A CSS `text-transform` on a container **hides** untranslated identifiers: the
capitalisation makes a raw machine string look like intentional UI copy. When
auditing, treat "looks like a label but is camel/snake_case in the source" as a
leak, and grep for `lowerCase(`/`toUpperCase(` applied to an identifier near a
render site.

### Still open in this component

`EntityListItem` renders `` {`${entityTypeTitle} `} `` beside the title link —
fragment composition (class 13). It reads acceptably as a prefix label in
Polish, so it was left alone rather than restructured; a whole
`{entityType} {title}` message would be the correct shape if a reviewer objects.

### Table headers — resolved (follow-up to the detector note above)

The 42-candidate list drained in one pass. The useful discovery is that **two of
the three families needed no code change at all** — only keys:

| family | render site | change needed |
| --- | --- | --- |
| node/cluster column toggles | `ColumnsVisibilitySelect` already does `translate(label)` | **keys only** |
| table filter boxes | `DataTable` passed `filterLabel` through raw | one wrap |
| widget config panels | `VisualizationConfigurationOptions.titleForField` | one wrap |

So the "chokepoint" pattern I kept re-deriving was **already established** in
this codebase — `ExpandedSections.tsx` and `ColumnsVisibilitySelect.tsx` both
translate at render. Worth grepping for `translate(.*\.title)` before writing a
new chokepoint; it may already exist.

`titleForField` also carried a `Help for ${field.title}` template literal —
class 13 — now an ICU message with the *translated* label interpolated.

Two entries stayed out of scope: `emailNotificationTemplates.ts` (email payload).

34 new keys -> **4,854 per locale**.

---

## 2026-12-23 — Alerts & Events page: four leaks, one root cause

Reported from the alerts overview. Tracing it produced a general rule.

### The rule: a translated message with an untranslated *placeholder*

`FilterConfiguration` renders

```jsx
{translate('Create {attribute} filter', { attribute: attribute.title.toLowerCase() })}
```

The **message** is translated; the **interpolated value** is the raw English
attribute title. So the UI showed `Utwórz filtr event definition` — a correct
Polish sentence with an English hole in it. This is the same shape as `matchText`
in `Stage.tsx` and the help popovers in `InputDiagnosis`: **the leak moves into
the placeholder**, which no static scan of message ids can see.

Detector worth adding: grep for `translate(` whose values object interpolates a
`.title` / `.name` / `.label` property rather than a literal or a translated
expression.

### The four fixes

| leak | cause | fix |
| --- | --- | --- |
| `Create event definition filter` | raw title interpolated | `translate(attribute.title).toLowerCase()` |
| `Aggregation time range`, `Event Definition` in the dropdown | `CreateFilterDropdown` **already** translates — the keys simply did not exist | 6 new keys |
| `Priority:`, `Timestamp:` on filter chips | `ActiveFilters` rendered `{attribute.title}:` raw | wrap at the chip |
| legend `Alerts` | `generateChart` set `name: type` raw — **both** `Alerts` and `Events` keys already existed | `name: translate(type)` |

Two of the four needed **no code change beyond a key** — the chokepoint was
already there. That is now the fourth time this session, after column toggles,
`ColumnsVisibilitySelect` and `ExpandedSections`. **Grep for an existing
`translate()` on the value before writing one.**

### Chart axis, second instance

`EventsHistogram` set `xaxis: { type: 'date' }` with **no** `tickformat`, so
Plotly auto-formatted and rendered `Dec 17 2026` in a Polish UI. Fixed with the
same `getXTicks` approach as `TrafficGraph`.

`getXTicks` was generalised for it: it used to bail on an empty `keys` array, but
a histogram knows only a visible *range*, not data keys. It now resolves the
bounds first and bails only when there are none.

**Expect more of these.** Any Plotly date axis without an explicit `tickformat`
or `tickvals` is a candidate. A grep for `type: 'date'` in `*Layout*` / plot
config objects would enumerate them; this is the second one found, and the first
was only found because a screenshot happened to show it.

---

## 2026-12-23 — a bug class that mistranslates user content

Found while chasing a dashboard description that turned out not to be a leak at
all. The text does not exist anywhere in the repo; a direct MongoDB query showed
it is the `description` field of a dashboard — user content, correctly out of
scope.

But the same query showed the dashboard's **title** is `Sources`, while the UI
header read `Źródła kolekcji`. The catalog contains a key `"Sources"`.

### The mechanism

```js
// DocumentTitle, before
const resolvedTitle = typeof title === 'string' && title !== '' ? t(title) : `${title}`;
```

`DocumentTitle` called `t()` on **whatever it was handed**. So any dashboard,
stream or rule named exactly like a catalog key rendered as that key's
translation. Name one "Support", "Delete", "Sources" or "Create" and it came back
mistranslated.

**This is worse than an untranslated string.** A missing translation is visibly
missing; this is *wrong*, and it silently rewrites user data. It also looks
correct at a glance — the title is in the right language, just not the one the
user typed.

### The fix

`DocumentTitle` no longer translates. Callers that mean a UI string pass
`t('…')` / `translate('…')` themselves.

Audited before changing, which is what made it safe:

| call sites | count | impact |
| --- | --- | --- |
| pass `t(…)` | 47 | none |
| pass `translate(…)` | 38 | none |
| template literal / variable | 35 | none — see below |
| raw literal | 1 | the JSDoc example inside the component itself |

**85 of 123 already translated explicitly.** The remaining 35 are template
literals like `` `Edit User ${fullName}` `` — not catalog keys, so `t()` was
already a no-op on them — or variables whose callers translate. **Not one site
depended on the implicit lookup.**

### The general rule

This is the same shape as the entity-type bug, from the other direction. There,
an untranslated *machine identifier* looked like a word because CSS capitalised
it. Here, *user content* looked correctly translated because it was translated —
just wrongly.

**A `translate()` call on a value you did not author is a bug, not a feature.**
The implicit-`t()`-on-props pattern is a landmine: it is convenient exactly until
someone passes data through it. Grep for `t(` applied to a prop or variable whose
origin is user input, not a literal.

## 2026-12-23 — residual LEAK sweep closed (12 → 4, zero new)

The runtime sweep (`dev/i18n/sweep.js`) had been reporting 12 distinct LEAK
strings across several rounds. This round closed the class: a puppeteer dump
that walks the **React fiber chain** (`_debugSource` in dev builds) mapped
every residual styled-class hash to the component that rendered it, turning
ten grep guesses into ten confirmed fixes.

### Fixed (commits `f94d3385d7`, `6ca828022d`)

| Sweep text | Site | Shape of the bug |
| --- | --- | --- |
| `Edit`, `Enabled` | Roles/Users `ActionsCell`, event-definition `StatusCell` | raw button text + raw title templates next to translated siblings |
| `Show` | `EntityDataTable` layout-config row | raw text node in front of the page-size/column `ButtonGroup` |
| `Search` | `NavItem` children + datanode section-nav `title` attribute | nav config strings; the tooltip attribute was missed by text-walking sweeps |
| `System` | `IndexSetCategoryButtons` card headings | `INDEX_SET_CATEGORY_TITLES` map rendered raw |
| `Yes` | `StatusIcon` | `title={active ? 'Yes' : 'No'}` on the shared icon |
| `Shards:` | `IndexerClusterHealthSummary` | JSX sentence with four interpolated counts |
| `Stage`, `Idle` | `PipelineListItem` | `Stage {usedStage}` — see detection note below |
| inputs overview group | headers, state badge, node label | RAW class: titles never in the catalog, `toTitleCase` on raw backend state strings, product-name template literal |

### The four that remain — adjudicated, not bugs

- **`Default index set`, `Events`** — `IndexSetCell` renders backend
  index-set *titles*; the dev database contains sets literally named that.
  Data, not chrome.
- **`events`** — index-type name from the backend. Data.
- **`Role`** (H2, pl-PL) — that is `t('Roles')` rendering its **correct
  Polish plural**. A translation coincidence the sweep reads as English.
- **`Sources`** — appeared once `/` entered ROUTES: the welcome page renders
  quick-link cards whose titles come from data, and the dev instance has a
  dashboard literally titled "Sources". Data, not chrome.

Do not "fix" these. If a future sweep round flags them again, this is
the ruling.

### Detection notes for the next sweep

- **Split text nodes:** JSX `Stage {usedStage}` emits `"Stage "` + the number
  as two text nodes. The sweep's per-node TreeWalker sees `Stage`; matching
  on concatenated element text does not. When a leak "does not reproduce",
  suspect split nodes or attributes before suspecting the component.
- **Attributes:** the sweep also scans `title`, `placeholder`, `aria-label`,
  `alt`. Two real bugs (`Search` tooltip, `Yes` icon) lived only there.
- **Catalog-add scripts:** recompute the output path inside the write loop.
  A stale loop variable once wrote all four locale dicts to `fr-FR` only;
  the key-order gate caught it, which is exactly what gates are for.

### Final state

LEAK findings per locale: de-DE 5, pl-PL 6, fr-FR 5 — every one one of the
four adjudicated strings. Catalog at **5,007 keys × 4 locales**; full suite
930/930.

## 2026-12-23 — mutation explorer: "doing everything" without breaking things

`dev/i18n/explore-mutate.js` goes beyond the read-only explorer: it seeds a
throwaway stream through the API (title prefixed `sweep-`), then exercises the
UI a user would: row-actions menu, edit modal, delete confirm, clone, input
pause/resume — capturing every string of every resulting state (menus, modals,
confirms, toasts) — and cleans up through the API afterwards.

Guard rails, each earned the hard way:

- **A delete confirm is only ever confirmed when the target's title starts with
  `sweep-`.** Lockout/crash verbs (password, license, cluster, rolling restart,
  permissions, roles) are never touched.
- **Cleanup filters client-side.** A server-side `title:sweep-*` query once
  mis-parsed (`-` is Lucene NOT) and became a delete-by-guess; the Default
  Stream was found missing afterwards and was recreated via the API
  (`index_set_id` of the default index set; `POST /api/streams` takes a
  `CreateEntityRequest` wrap — a bare `{title}` fails with "entity cannot be
  null"). Whether any user-created stream was lost in that window is unknown;
  the client-side filter makes a repeat impossible.
- **Mutations need the `X-Requested-By` CSRF header** — without it every POST
  returns 400 "CSRF protection header is missing".
- **The read-only explorer's blocklist was English-only** and let *Zatrzymaj
  źródło* through, leaving a dev input stopped. The mutation explorer's row
  diagnostics surfaced it (a *Uruchom źródło* button means "start", i.e. the
  input is down); it now self-heals (resumes a stopped input) and explore.js's
  blocklist carries the Polish verbs. **Lesson: a blocklist in one locale is a
  blocklist in none.**
- **Dashboard seeding dropped**: `POST /api/views` rejects the entity with a
  "state should be: hexString has 24 characters" validation quirk regardless of
  shape tried. Streams cover the mutation surface; revisit only if a
  dashboard-specific string ever shows up in a report.

Results of the first real run: the edit-stream modal's strings are all
translated (the two "RAW" findings were Polish sentences misread by the
heuristic — see below). Delete-confirm and clone: the confirm flow is now
verified end-to-end (the Mantine modal root is an empty portal shell, so the
guard matches on body text naming the `sweep-` entity, then on the verb
button); the confirm question and its toast are translated.

### Heuristic false positive: Polish *do* vs English *do*

`looksEnglish()` counts English function words; the Polish preposition *do* is
also an English function word, so fully-Polish sentences ("Nie przypisuj
wiadomości pasujących do tego strumienia…") were reported as RAW. All three
sweep scripts now bail out when a string contains Polish diacritics — English
prose doesn't carry them outside quoted Polish names. The diacritic rule is a
trade: an English string quoting a diacritic-heavy name would now be missed;
that is the cheaper error of the two.

## GLOSSARY normalization backlog (done 2026-12-23)

## 5. Normalization backlog — DONE (2026-12-23)

All items were migrated in the 2026-12-23 batches (see git log). Recorded as the
audit trail of what was normalized and what was deliberately kept:

pl-PL:

- `extractor*` (13 values) → `ekstraktor*` ✓
- `widget*` (7 values) → `widżet*` ✓
- `output*` (1 value: `outputów` → `wyjść`) ✓
- `input*` (12 values) → **no migration**: every hit is an ICU placeholder
  (`{input}`/`{output}`) or a collector-ingest context that legitimately stays
  English (§2.1). Three genuine violations fixed separately: `wybierz Input` →
  `wybierz wejście` (the string's own tail already said *wejście*), and the
  "If Input is running…" diagnosis string normalized to *wejście* ×2 for
  consistency with its sibling.
- `pipeline'ów`/`pipeline'y` apostrophe outliers → **kept** as the documented
  vowel-final-stem exception (§3); straight quotes normalized to typographic ’.
- Untranslated values closed: `Actions Output` → `Wyjście akcji`,
  `Conditions Output` → `Wyjście warunków` (RuleSimulation labels).
- `Shared via Collections` → `Udostępnione przez Collections` (feature name).

de-DE:

- `Extraktor` (18 values) → `Extractor` ✓ (kept loanword, §2.2)
- `Index Set` EN form (12 values) → `Index-Set` ✓ (incl. `Default Index-Set`);
  `Lookup-Tables` EN plural (6 values) → `Lookup-Tabellen` ✓
- generic `Node` (13 values: auf/für/in/vom Node, `Node-ID`,
  `{productName}-Node-Metriken`) → `Knoten` ✓; `Data Node` (fixed name) untouched
- `Alert`/`Alerts` concept (9 values) → `Alarm`/`Alarme` ✓ — incl. the dative
  plural `in anderen Alarmen`; syslog severities (`Critical-, Alert- und
  Emergency-Einträge`) and the `Alerts & Events` page name deliberately kept.

fr-FR (authored fresh 2026-12-23, so there is no migration backlog — but the
authoring guards caught three classes of mistake worth repeating):

- **ASCII `'` in a value is a bug, not a style choice.** An ASCII apostrophe is
  an ICU escape character, so it silently breaks interpolation. Every fr value
  uses U+2019; a guard rejects any ASCII `'` outside an explicit allow-list.
- **Code-like values are exempt** and must keep their ASCII apostrophes — e.g.
  `datanode.conf`, `elasticsearch_hosts`, `GRAYLOG_PASSWORD_SECRET`,
  `subsystem == 'com.apple.securityd'`, `echo "YOUR SECRET" | base64`.
- **EN keys are not internally consistent about apostrophes.** `server.json`
  uses ASCII (`Don't … 'Default Stream'`) while the identical sentence in
  `streams.json` is typographic; `indices.json` mixes both. Since message ids
  *are* the English source string, a fr catalog must match the EN key's exact
  codepoints — authoring by zipping values against keys read from the file
  avoids the whole class of error.

Fixed 2026-12-23 (previously listed below as "deliberately NOT migrated" — that
was wrong, and the catalog contradicted it):

- PL `Message Errors` — **translated, not a product name.** Ruled 2026-12-23:
  "it's not the product name, keep it translatable." The panel title was already
  translated (`Błędy wiadomości` / `Meldungsfehler`) while two prose sentences
  still said *Message Errors* in English, so users were pointed at a label that
  did not exist. Both locales now agree with their own panel titles.
- PL `w potoku processingu` → `w pipeline przetwarzania` — the hybrid *potoku*
  implied *stream*, conflicting with §2.2 where pipeline is a kept loanword.
- EN source typo "…then select an then select an Input." — fixed at the source
  (`RawMessageLoader.tsx`) and in all four catalogs, since message ids *are* the
  English source string.
- DE informal `kannst du` → formal `können Sie` (§1 requires **Sie** throughout).
- pl `search` entity-noun key held the imperative *szukaj*, so QueryHelper
  rendered "Znajdź wszystkie szukaj…"; now the noun *wyszukiwanie*.
- Five residual pl `pulpit*` forms → `panel*`, completing decision 1.

Observed, deliberately NOT migrated (revisit only on a new ruling):

- PL `Listener Inputs` / `Raw Text Input` — input-category/type names in Input
  Diagnosis (siblings of kept proper names).
- PL `garbage collection` — established tech term inside prose.
- DE `Indices` — English form in the two page titles `Indices & Index Sets` /
  `Indices und Index Sets` (the `Index Sets` halves are now `Index-Sets`); the
  "Indices" half is a separate term decision.
- PL `dane wejściowe` — adjectival "input data" (standard Polish term); kept even
  though the Input entity is now *źródło* (2026-12-23, decision 6).

## GLOSSARY resolved open questions

### Terminology: three terms were policy-inconsistent — RESOLVED 2026-12-23

Found by the runtime sweep, which flagged them only because *some* locale
translates them. Ruled by the maintainer: **Reader → EN; Decorators, Routing →
translate.**

| term | resolution | now |
|---|---|---|
| `Reader` | **keep EN** | fr *Lecteur* reverted to `Reader` |
| `Decorators` | **translate** | de *Decoratoren*, pl *Dekoratory*, fr *Décorateurs* |
| `Routing` | **translate** | fr *Routage*; de/pl unchanged — see below |

**`Reader` is a role identifier, not prose** — confirmed in the source, which is
why EN is the only correct answer. It is compared against the API value
(`role.name === 'Reader'`) and rendered inside `<code>` (`<code>{translate('Reader')}</code>`).
Translating it desyncs the interface from the API: a user reading *Lecteur* is
looking for a role the server calls `Reader`.

**`Routing` needed no catalog change.** *Routage* was already correct in fr, and in
de and pl the established native term **is** “Routing” — there is no ordinary
German or Polish alternative in this domain, so “translate” is already satisfied.
The reason it appeared leaked was not terminology at all: two view-button files
never called `t()`. `StreamViewButtons.tsx` already did; `IndexSetViewButtons.tsx`
did not, and now maps its `SEGMENTS` labels through `t()` — which also fixes the
`Default` and `Configuration` labels in the same control.

**`Decorators` — the de and fr terms are proposals.** pl *Dekoratory* was already
established; de *Decoratoren* and fr *Décorateurs* are new and have **not** been
checked by a native speaker. Both languages more often keep “Decorator” as a
loanword, so treat these as provisional pending review.

`System` also showed up in the sweep but needs **no** ruling — German and Polish
simply share the English spelling, so only fr differs and its leak is real.

Note the sweep's structural blind spot: it only fires when a locale's translation
*differs* from English, so a term kept verbatim is invisible in that locale. fr
catch these precisely because fr translates them — which is why `Reader` was the
only one of the three that looked wrong in the first place.

## IDEAs completed items

### Chart axis dates (`TrafficGraph.tsx`) — English months in a de/pl UI

`xaxis.tickformat: '%b %d'` is a strftime specifier resolved by
`d3-time-format`, which **plotly.js bundles its own copy of** — registering
the app's d3 locale provably does not reach it (verified and reverted).
The fix is `tickvals` + `ticktext` computed with moment (which *is*
locale-aware), recomputed on every `'yaxis.range'`/zoom event so ticks don't
go stale. Needs a scoped, deliberate change.

### Runtime English-prose sweep

Extract every rendered text node from the live app in `pl-PL`/`de-DE` and flag
English-looking prose. This is the only detector that would have caught the
twelve bug classes found by visual inspection (constant-derived labels,
`.ts` logic strings, bypass branches). Static scans cannot see them.

### GLOSSARY.md — CREATED 2026-12-23 (`src/i18n/GLOSSARY.md`); ALL decisions resolved

Status update: the glossary now exists. The 6 decision points below were dispositioned
as follows — decisions 3 (translate-list authoritative), 4 (bare loanword inflection) and
6 (DE Sie + infinitive) are codified as settled. Decisions 1 and 2 were initially
codified **provisionally per the catalog-dominant tie-break**, then **resolved by the
maintainer on 2026-12-23 against the provisional codification**: Dashboard (PL) →
`panel` (56 values migrated) and Lookup Table (PL) → `tabela wyszukiwania` (79 values
migrated, including the bare-operation *lookup* → *wyszukiwanie* family). The remaining three
(Collection, DE generic Node, DE Extractor) were resolved the same day: Collections =
feature name (English) with *kolekcja* for prose; generic Node → *Knoten* (Data Node
stays fixed); Extractor → English spelling (*Extraktor* normalized). The full §5
normalization backlog (PL extractor/widget/output + 3 input-consistency fixes; DE
alert/Index-Set/Lookup-Tables/Node/Extraktor) was migrated in the same batch.
Historical note: the inflection-safe scan found PL had used `tabela lookup` (≈60 hits)
with **zero** occurrences of `tabela wyszukiwania` for Lookup Table before the migration.

Proposal: a single `src/i18n/GLOSSARY.md` (not per-language files — the
terminology table is cross-lingual): per-language style rules → an
EN|DE|PL terminology table with a policy column → never-translate list →
forbidden patterns. Optional phase 2: a machine-checkable `terminology`
module + jest linter that scans the catalog for violations. Enforce only
after the table is settled — a wrong glossary enforced is worse than none.

A grounding scan of the catalog (2026-12-23) found the proposed rules
collide with actual dominant usage. Decision points, with recommendations:

1. **Dashboard (PL)** — rule said `panel`; catalog keeps `dashboard`
   (53 vs 4) incl. 48 inflected forms (`dashboardów`, `dashboardu`,
   `dashboardy`), and the STATUS convention already says *keep*.
   → Recommend: keep `dashboard`; drop the "never `dashboardów`" rule for it.
2. **Lookup Table (PL)** — rule said `tabela wyszukiwania`; catalog uses
   `tabela lookup` (6 occurrences) and never `tabela wyszukiwania`.
   → Recommend: adopt `tabela wyszukiwania` going forward + fix the 6
   (a *new* decision, not "dominant usage").
3. **Rule-bullet overlap** — one bullet said keep Widget/Extractor/Index
   Set/Lookup Table/Fleet/Event Definition in English; the other bullet and
   the catalog translate them (`widżet` 40, `ekstraktor` 32,
   `zestaw indeksów` 156 vs 8, `flota` 50 vs 0, `definicja zdarzenia` 23 vs 0).
   → Recommend: the translate-list is authoritative; keep-English is
   Pipeline, Sidecar, Collector, Forwarder, Asset, Alert, Investigation +
   fixed names (Data Node, Data Lake, Input Profile, Default Stream);
   brands (Graylog, MITRE ATT&CK, Sigma, Illuminate, Watchlist, Content Hub)
   are never-translate as their own class.
4. **Kept-loanword inflection** — catalog inflects bare (`collector*` 114,
   `sidecar*` 42, `alert*` 19); apostrophe style (`pipeline'ów`) has 3
   precedents. → Recommend: bare endings (dominant), and scope the
   "never English + Polish ending" rule to *translatable* terms only
   (`input*` 12, `dashboard*` 48, `extractor*` 13, `widget*` 7 are the real
   violations to fix).
5. **Collection (PL)** — rule said keep English; catalog leans `kolekcja`
   (5 vs 1). User call.
6. **DE** — formal `Sie` (639 vs `du` 12) + infinitive buttons; DE keeps
   Input/Output as loanwords (Input: 32/32 keys), Node is mixed (`Knoten` 69
   vs `node` 97), Stream/Dashboard/Pipeline are loanwords; translates
   Message→Nachricht (282), Event→Ereignis (141),
   Notification→Benachrichtigung (99). → Recommend: codify per-language.

### fr-FR as the fourth Tier-1 language — DONE (`ed717ac78e`, 2026-12-23)

A scoped-down version of the 12-locale expansion above: **fr-FR** was added as a
fourth first-class locale (`en-US`, `de-DE`, `pl-PL`, **`fr-FR`**) — full
catalog, parity tests, render checks, glossary — not a preview locale.

- **Plumbing was trivial, as predicted**, with one surprise: `SUPPORTED_LOCALES`
  + `LOCALE_DISPLAY_NAMES` ('Français'); `momentLocale.ts` (`moment/locale/fr`
  + mapping); `messages/index.ts` (18 `fr_*` imports + merge entry).
  **The surprise:** `src/@types/moment/locales.d.ts` also needs a
  `declare module 'moment/locale/fr';` line, because moment ships its locale
  bundles as plain JS with no per-locale typings — without it `tsc` fails with
  `TS2882`. `normalizeLocale` did resolve `fr`/`fr-CA`/`fr-FR` via subtag
  fallback unchanged, and `LanguageSelect` plus the parity/layout tests followed
  `SUPPORTED_LOCALES` automatically, as expected.
- **Content was the project, and it is complete**: 4,550 values across all 18
  domains, authored domain-by-domain and verified per domain (key order +
  placeholder parity vs en-US, no ASCII apostrophes outside a code allow-list,
  brace balance, every message formatted through real react-intl — one/many/
  other plural branches, `many` firing at ≥ 10⁶). Final gate: 18,200 messages
  formatted (4,550 × 4 locales) with `THREW 0` / `LEAKED placeholder 0`.
- **A trap worth recording:** `locales.test.ts` and `AppIntlProvider.test.tsx`
  used `fr-FR` as the sentinel for "an unsupported locale", so activating it
  inverted six assertions. They now use `es-ES`/`ja-JP` — **pick a sentinel that
  is not on the roadmap.** Conversely, `messages.test.ts` iterates
  `SUPPORTED_LOCALES`, so the parity, empty-value, domain-file-set and
  duplicate-key checks began enforcing fr-FR with no test edits at all.
- **Terminology**: **signed off 2026-12-23** ("as proposed" — GLOSSARY
  decision 8): the whole §2.5 table stands (vous, infinitive buttons,
  guillemets « », typographic apostrophes for ICU safety; flux/entrée/sortie/
  tableau de bord/nœud/événement; Index Set → jeu d'index; Lookup Table → table
  de lookup; Collector·Sidecar·Pipeline kept EN).
- **What is left is quality, not plumbing.** The fr catalog has not yet had a
  human reviewer pass. One real grammar bug surfaced immediately from a browser
  check — fragment composition reusing shared nav keys as nouns (STATUS.md bug
  class 13) — and was fixed under GLOSSARY decision 9, which also swept de-DE and
  pl-PL and found two more instances. A reviewer pass over fr-FR is still the
  natural next step.

## GLOSSARY loanword inflection measurements (2026-12-23)

### 2.2 Kept English loanwords (all non-English locales unless noted)

Pipeline (DE 105 / PL 105 / FR 105) · Cache (49/38/54) · Extractor (DE 47 only —
codified 2026-12-23; PL translates to *ekstraktor*).

**Collector, Sidecar and Forwarder moved to §2.3 on 2026-12-23** (decision 11).
They were listed here as inflected loanwords, but that was wrong: measured across
all locales, pl-PL was the *only* one that ever declined them.

| term | de-DE inflected | fr-FR inflected | pl-PL inflected |
|---|---|---|---|
| Collector | 0 | 0 | **132** in 9 forms |
| Sidecar | 0 | 0 | **46** in 7 forms |
| Forwarder | 0 | 0 | 1 |

German and French use only the English singular and the English `-s` plural —
their apparent extra "forms" are capitalisation alone. Polish alone declined them
through eight cases. So they are product names treated as invariant by two of
three locales, and pl-PL was normalized to match.

Counts are occurrences in catalog values across the three translated locales,
re-measured 2026-12-23 after fr-FR landed; they replace the earlier DE/PL-only
figures, which were low by roughly a factor of two.

PL inflects these with bare endings (§1); DE keeps them invariant or hyphenates them in
compounds; **fr keeps them invariant and adds `-s` in the plural** ("des Collectors",
"des Sidecars") — no hyphenation, no bare endings.

Note the caveat above: the terms in this section are *kept English*, but a kept term
is only a §2.2 loanword if some locale actually inflects it. Pipeline, Cache and
Extractor qualify (Extractor via German *Extractoren*); Collector, Sidecar and
Forwarder did not, and moved to §2.3.

**The §2.2 / §2.3 dividing line is inflection.** A term belongs here if some locale
actually inflects it, and in §2.3 if none does. Measured 2026-12-23 across all
4,550 keys × 3 locales:

| inflected | forms seen |
|---|---|
| Collector | *collectora, collectory, collectorami, collectorach, collectorze* (86) |
| Sidecar | *sidecara, sidecary, sidecarze, sidecarach, sidecarem* (34) |
| Extractor | *Extractoren* (14, DE) |
| Pipeline | *pipeline'u, pipeline'y, pipeline'ach, pipeline'ów* (§3 vowel-final exception) |

against **zero** inflected occurrences for Content Pack, Security and Enterprise —
which is why those three moved to §2.3 on 2026-12-23.

`Cache` and `Forwarder` are kept here despite never being inflected: *cache* is a
generic technical term rather than a product name, and `Forwarder` has only 12
occurrences, too few to be worth churning. Revisit only on a ruling.

## fr-FR activation (ed717ac78e)

**Activation** — DONE (`ed717ac78e`). The steps were: add `'fr-FR'` to
`SUPPORTED_LOCALES` + `LOCALE_DISPLAY_NAMES` (`'Français'`); `momentLocale.ts`
+= `moment/locale/fr` + language mapping; `messages/index.ts` += the 18 `fr_*`
imports and merge entry; the render check's locale list += `'fr-FR'`.

Two additions discovered while activating, both worth repeating for the next
locale:

- **`src/@types/moment/locales.d.ts`** needs a `declare module 'moment/locale/fr';`
  line — moment ships locale bundles as plain JS with no per-locale typings, and
  omitting this fails `tsc` with `TS2882`.
- **Do not reuse a roadmap locale as the "unsupported" test sentinel.**
  `locales.test.ts` / `AppIntlProvider.test.tsx` used `fr-FR` to mean "not
  supported"; activating it inverted six assertions (now `es-ES`/`ja-JP`).

## GLOSSARY §2.3 normalization anecdote (Content Packs)

**Fixed 2026-12-23:** pl rendered the term as *“Pakiety treści … Pakiet treści…*” in one
`pages.json` value while de and fr both kept “Content Packs” / “Content Pack” and 35
other pl values kept it English. Corrected to the English term.

## QA-driven leak batch (2026-12-26)

First live runs of the committed `dev/qa` harness against pl-PL produced 26
untranslated candidates. Classification (see `STATUS.md → Visual-QA candidate
queue`) fixed the two genuine frontend leaks: `TeaserPageLayout`'s
`btnConfirmText="Close"` and the user segmented-control labels from the
module-scope `editableUserSegments` constant (wrapped at the `UserDetails`
and `UserEdit` render sites; new key `Teams & Roles` added to all five
locales, en-GB re-derived, de/pl/fr values provisional in the review
packets). The crawler itself gained an ancestor-visibility fix
(`getClientRects`) after hidden-dropdown duplicates proved the parent-only
filter insufficient. `seconds`/`days` on index-set pages remain unresolved
despite the existing `momentLocale` sync; raw marketing copy (teaser bullets)
is a documented detector blind spot; the rest is backend-provided content.

## threatintel label batch (2026-12-26)

The threatintel audit queue closed: `AbuseChRansomAdapterFieldSet`'s
`blocklistTypes` and `OTXAdapterFieldSet`'s `OTX_INDICATORS` are module-scope
raw-label constants of the same class as `editableUserSegments`; both are now
wrapped through `translate()` at the `Select` render sites. The nine keyless
labels (plus the three blocklist labels) gained 12 keys in `integrations.json`
across all five locales (en-GB re-derived), using the §2.5 glossary terms
(Blockliste / lista blokowanych / liste de blocage); values are provisional in
the review packets. `seconds`/`days` from the crawl were root-caused to
`TimeUnitInput`'s raw uppercase unit tokens at three call sites (fix queued in
`STATUS.md`), not to the moment locale, which is correctly plumbed.

## unit-word leak batch (2026-12-26)

The `seconds`/`days` crawl candidates were root-caused by hand repro (the
`TimeUnitInput` hypothesis from the previous entry was wrong — that component
already translates its labels). The real cause was raw unit-word
concatenation in five places: `formatRefreshInterval` in `TemplateDetails`,
`IndexSetDetails`, `IndexSetsOverview/expanded-sections/IndexSetDetailsSection`,
`IndexSetsOverview/ColumnRenderers` and `DataTieringSummary` (max+min). All
five now render the pre-existing ICU plural keys (`one{# second}`,
`one{# minute}`, `one{# day}` families, present in all five locales), so no
new keys were needed. Verified live on pl-PL: "5 sekund", "40 dni",
"30 dni". `DataTieringVisualisation`'s "Deleted/Archived and deleted after
{count} days" sentence stays in the class-3 blind-spot queue (needs
parameterized keys with per-locale grammar).

## security-copy + data-tiering batch (2026-12-26)

Maintainer ruling 2026-12-26: the Graylog Security teaser feature bullets stay
English in every locale (marketing/product copy, GLOSSARY §2.2 note). The
19 security hotspot sentences (Overview, User Activity, Host Activity,
Network Activity, Anomalies) were raw module-scope constants rendered verbatim
by `TeaserSearch`; they are now wrapped through `translate()` at the single
render site and gained 19 keys in `integrations.json` ×4 locales (en-GB
derived), provisional in the review packets. `DataTieringVisualisation`'s
"Deleted/Archived and deleted after N days" concatenation became two
parameterized plural keys in `indices.json` ×4 locales (the `<strong>` emphasis
on the number was dropped — a whole-sentence key cannot emphasise one token
without splitting the grammar).


## R4 burn-down slice 8 — backlog zero, R4 promoted to the gated channel (2026-12-26)

The final R4 slice burned the interpolated-JSX-text backlog from 8 findings to
zero. Seven findings were wired in six components: `UseProcessHooksForView`
reused the pre-existing `common.json` key (call-site wiring only, with the
`{productName}` interpolation); `SuggestReloadIfVersionChanged` and
`ExtractorsListItem` (the invocations sentence plus its unflagged sibling
`{hits} hits, {misses} misses`) moved their interpolated sentences into
whole-message keys with `<strong>`/numeral interpolation values;
`EmptyAggregationContent`'s finish sentence interpolates the existing
`Update widget` and `Cancel` keys; `ChangeFieldTypeModal`'s rotate-indices
paragraph became two whole-sentence keys (with/without `{fieldName}`) plus
`selected field type`. Seven new keys total (common ×3, search ×4) × 4 source
locales, en-GB re-derived; de/pl/fr values provisional in the review packets.
The eighth finding — `EventSummaryTemplateHelp`'s example output — stays
English by decision (it illustrates the rendered event-summary shape whose
variables resolve to backend values) and is now adjudicated in the detector's
new `KEEP_EN` map, stale-tracked like `ADJUDICATED` so the entry cannot rot.
With the backlog empty, **R4 was promoted from report-only to the gated
channel**: the detector now gates 11 findings (10 adjudicated non-prose +
1 kept-en), 0 unadjudicated / 0 stale / 0 report-only, `--strict` exits 0,
and `src/i18n/rawStrings.test.ts` covers R1–R4 + `KEEP_EN`.

Two slice leftovers were caught by `yarn tsgo` and fixed here: slice 4 had
wired `t('Field terms:')` in `MessageFieldDescription` and slice 2 had wired
`t(...)` in `RuleBuilderBlock` without adding the `useTranslation` hook, so
both components referenced an undefined `t` (tsc-level breakage that the
per-slice gates had missed). Also noted: `yarn format` (oxfmt) reformats ~70
unrelated files repo-wide — it must not be run as part of a slice; only
touched files should be formatted.


## CRUD driver extension — notifications + event definitions (2026-12-26)

The QA CRUD driver gained two adapters, both verified 4/4 under en/de/pl/fr
(create → visible → delete → gone, self-cleaning):

- **notifications** (`/alerts/notifications`): title + notification type +
  submit. The Email type is a dead end on instances without SMTP ("Email
  transport is not configured", required sender/recipients), so the adapter
  uses **HTTP Notification** and its URL-allowlist tag input — typing + Enter
  commits the tag and implicitly submits the form (explicit localized submit
  as fallback).
- **eventdefinitions** (`/alerts/definitions`): the 6-step wizard walked with
  only two real inputs — the title and the condition type ("Filter &
  Aggregation" is the only condition type on a bare instance; its sub-form has
  no required fields). The bulk-delete ConfirmDialog confirms with "Confirm",
  not "Delete" (unlike notifications).

The event-definition probe surfaced a real leak, fixed here: the wizard's
summary-step submit button was a raw string constant (`submitText` in
`EventDefinitionFormControls` — `Creating…`/`Updating…`/`Update Event
Definition`/`Create Event Definition`). `Creating...`/`Updating...` already
had keys; `Create Event Definition` and `Update Event Definition` are new
(`server.json` ×4 locales, en-GB derived — distinct from the existing
lowercase `Create event definition` entity-creator title). Note the trap the
adapter hit first: the Filter & Aggregation query field is `inputId`-driven
(`textarea#filter-query`, no `name` attribute).

Still queued for the CRUD driver: **lookup tables** (4-step wizard:
lookup-table → cache → data-adapter → summary).


## CRUD driver extension — lookup tables, the queue's last entity (2026-12-26)

The **lookuptables** adapter completes the CRUD extension: 4/4 under en/de/pl/fr
(create → visible → delete → gone, self-cleaning). The 4-step wizard
(lookup-table → cache → data-adapter → summary) drove three probe lessons into
`dev/qa/README.md`: the cache/adapter steps use **inline create modes** (no
dialogs); the cache and adapter forms keep their submits disabled until both
`title` and `name` are filled; and the **CSV data adapter reads a server-side
path** (no file-upload input) — on the same-host dev stack the driver writes a
tiny CSV to `os.tmpdir()` and references it via `path`/`key_column`/`value_column`.
All wizard buttons are translated (pages/common catalog values), so the adapter
carries de/pl/fr variants — including the fr U+2019-in-regex quoting trap.

With this, `node dev/qa/crud.cjs all` covers **eight entities** (streams,
dashboards, inputs, searches, fleets, notifications, event definitions, lookup
tables), each verified under four locales.


## Dead-key sweep — detector landed, triage classified, deletions pending ruling (2026-12-26)

`dev/i18n/deadKeys.js` (report-only, same pattern as R4-before-promotion) joins
the detector family. Method: a catalog id is *alive* when its exact string
appears as a string literal anywhere in production source — the membership
heuristic catches every indirection that feeds `t()` (constants, arrays,
entity-creator registries), which call-site analysis alone would miss. Test-only
usage is reported in a separate bucket (with id-as-message fallback such keys
still "pass" tests, so they are production dead weight but not blind deletes).

First run (2026-12-26): **5,462 ids → 154 dead candidates** (28 test-only,
126 hard-dead). Family classification of the hard-dead set:

- **15 built-in role descriptions** ("Allows creation of Dashboards
  (built-in)", "Grants all permissions for administrators (built-in)", …):
  backend-provided role strings. No dynamic `t(role.description)` wiring exists
  in `components/authz` — the keys are speculative or the wiring was never
  done. Ruling needed: wire the render sites (a real translation win) or drop.
- **10 duration-unit remnants** ("1 day", "10 seconds", "15 minutes", …):
  superseded by the ICU plural families from the unit-word leak batch.
  High-confidence dead — safe to delete pending the batch pass.
- **~101 others**: dominated by backend configuration-schema labels
  ("Bind address", "Custom Config", "Disk Used", "Authentication Backend",
  "Component &&", …) — the backend-metadata class from the 2026-12-25
  21-candidate triage. Same ruling shape as the role descriptions: these
  describe what the config forms *should* translate; deleting them forecloses
  the wiring. Plus scattered fragments ("A whitespace character will split",
  "Component &&"), one ICU datanode leftover, and "Event Definition Test
  Title" (a test fixture that reached the catalog).

**No keys were deleted in this pass.** The sweep's value is the classification:
deletions must follow per-family rulings (wire-vs-drop for the backend-metadata
families; batch-delete for the unit remnants), and the detector stays
report-only until that triage lands. CI wiring stays parked with the rest
(`IDEAs.md`).


### Dead-key sweep — correction: most "hard-dead" candidates are LIVE (2026-12-26)

Same-day follow-up to the triage above, after verifying the two biggest
families at their render sites:

- The **15 built-in role descriptions** are consumed by
  `RolesOverviewItem` via `translate(description)` — the id arrives from the
  backend at runtime, so literal membership cannot see it. LIVE.
- The **config-schema label family** ("Bind address", "Custom Config",
  "Disk Used", …) is consumed by `configurationforms/FieldHelpers` via
  `translate(field.human_name)` / `translate(field.description)` — same
  dynamic-id shape. LIVE.

The lesson is now encoded in the detector itself: `dev/i18n/deadKeys.js`
gained a **dynamic-consumer warning pass** (AST scan for `t()`/`translate()`
calls with non-literal ids; first run reports 150 such files) so future runs
cannot repeat this misclassification. The genuinely-dead remainder is small
and unproven either way — the 10 duration-unit remnants ("1 day", "10
seconds", …) have no visible dynamic consumer, but their test-only siblings
("1 second", "5 minutes", …) hint at a constructed-id path that was not
located. **No deletions were made, and none should be made from literal
membership alone** — a real delete pass needs dataflow resolution or a
runtime harvest (the crawler's catalog-value comparison already covers the
rendered side).

2026-12-26 (cont.) — Three pl screenshots (configurations sidebar, cluster
health alert, index-set-template modal) drove a two-batch fix. Batch 1:
eight `src/components/configurations/` components wrapped (raw `help=` props,
hardcoded modalTitles, `Exact match`/`Regex` labels, `${productName}`
template → ICU); 12 keys. Batch 2, found while verifying: the hardcoded
modalTitle class extends repo-wide (five more components, one reusing an
existing datanode key), the cluster-health summary assembled its sentence in
a raw template literal (now ICU `translate`, status word pending
ratification), and the index-set-template modal had raw option labels; 8
keys. Backend-provided content (processor descriptions, template names and
`Use case:` texts, preset labels) confirmed as data, not web gaps.
modal-crawl gained `sweepSections` (runtime discovery of the 13
configurations sub-routes); the pl run is clean apart from backend-provided
`5 seconds`. The `help=`/`description=` and raw-template-literal static-rule
gaps remain open (IDEAs.md).

2026-12-26 (cont.) — modal-crawl gained an autoOpen trigger type (routes
that mount the modal on load); its first target, /system/index_sets/create,
exposed the index-set template card's raw ternary Select/Selected strings
— wrapped, 2 keys. The episode also pinned down a detection limit: the
runtime candidate filter matches en-US catalog values, so never-cataloged
strings are invisible to it by construction.

2026-12-26 (cont.) — The dead-key question got an evidence-based answer: a new
runtime live-key harvest (dev/i18n/liveKeys.js) showed 16 of the 17
duration-unit candidates render on live surfaces (keep), and the 17th is a
dead no-space duplicate of an alive leading-space id (deleted from all locales,
en-GB derived). The LUT CRUD adapter now cleans up its inline-created cache
(7 old leftovers purged), and modal-crawl gained a discover mode that
enumerates a route's controls and classifies them into modal/navigate/no-op as
a TRIGGERS promotion list (validated against the fleets ground truth).

2026-12-26 (cont.) — Open-list #3 delivered: liveKeys gained --modals
(configurations sections, fleets, index-set create — +298 observed strings),
and discover gained row-action-menu enumeration plus two false-positive fixes
(lingering-modal cascade; Mantine's empty modal-root containers). /streams now
classifies cleanly against two ground truths (Create stream modal, All events
navigation). The row-menu positive case awaits a probe cycle on a page with
real row menus.

2026-12-26 (cont.) — The probe queue resolved mostly as N/A for this UI
build: no per-row dropdown menus (bulk selection is the row-action idiom),
no node-detail tabs (single-route node page; the tab hypothesis came from
older Graylog), and the onboarding string unreachable in this stack state.
discover gained real hardening from a live crash: protocolTimeout, per-control
recovery, navigated-surface harvest, and a four-locale destructive blacklist
after a localized pause button slipped past the English-only list.

2026-12-26 (cont.) — The optional seeds landed: liveKeys resolves node-detail
pages deterministically from /system/cluster (no longer accidental coverage),
and discover gained --bulk, which classifies the bulk-action menu — the UI's
real row-action idiom — end to end on /streams (one modal discovered, three
destructive items skipped, six of six classified).

2026-12-26 (cont.) — The R2 unbraced-attribute scope was widened from
title/aria-label/placeholder to the full DISPLAY_PROPS list, closing the
tooltip hardening question with evidence: 21 findings surfaced and were all
burned (14 raw props fixed across 10 components — 4 new keys, 7 reused;
7 acronym labels adjudicated). The fr-FR apostrophe gate did its job on
d'entrées.

2026-12-26 (cont.) — QA expansion round two: discover harvests dropdown
contents (container-class aware), validation errors (conservative required-
field gate), and row-level icon actions (proven: person_add -> modal); crud
captures toasts via a read-only MutationObserver. A pl locale-matrix run
immediately paid for itself: two new candidates (Default index set rendered
in English despite a pl translation existing; stream in the person-add modal)
await render-site probes.

2026-12-26 (cont.) — Render-site probes resolved both round-2 candidates:
"Default index set" is a backend index-set title rendered as data (the select
pre-selects the default index set; the component's own strings are
t()-wrapped), and "stream" in the person-add modal did not reproduce — the
share modal is fully translated. The validation-harvest and toast positive
cases remain stack-dependent: no current-stack modal carries HTML-level
required markers, and neither streams nor dashboards create emits a toast.

2026-12-26 (cont.) — The Default index set catalog key was deleted on
evidence (dynamic-id sweep + render-site probes: the string is backend index-
set title data, never a translation id), the fleet modal's raw 'Name is
required' validation string was wrapped (reusing an existing key), and the
toast observer proved its positive case on an inputs run. The validation-
harvest positive case and the Mantine popover content harvest remain open
with concrete follow-ups recorded.

2026-12-26 (cont.) — Round three: discover re-navigates between controls
(partial popover fix — the junk harvest is gone, popover content still needs
a timing follow-up); the validation harvest switched from empty-submit to
focus+blur triggers and proved its positive case on /streams (4 inputs
touched, 1 error string harvested, zero side effects); and R5 (raw TS-logic
validation strings, the FleetFormModal class) landed report-only with an
18-finding backlog across 9 files.

2026-12-26 (cont.) — R5's 18-finding backlog burned in a single slice (9
files, 14 new keys, 3 reuses) and the rule was promoted to the gated channel
the same day — the detector now gates five rule classes. The popover
harvest gained a NO-POPOVER diagnostic; the underlying discover-context
click issue stays open with a concrete follow-up list.

2026-12-26 (cont.) — The popover/dropdown harvest is RESOLVED after a
bisect-probe session: three overlapping causes — waitForFunction unreliable
after re-navigation, clicks landing mid-hydration, and the external docs
link counted as a control — were each fixed (evaluate-polling, a 2.5s
post-nav settle, excluding target=_blank/cross-origin links). /streams now
harvests Columns 18 / More 9 / add 3 / row-menus 11 menu items, all clean.
The NO-POPOVER DIAG dump stays as a permanent diagnostic.

2026-12-26 (cont.) — The raw-strings walker was widened from .tsx-only to
.ts + .tsx (ScriptKind.TS for .ts), scanning 3,444 files. Zero new
findings: no R5 validation strings live in .ts (validation is in .tsx
forms) — the ".ts validation modules uns scanned" gap is closed (there was
nothing to find); the widening future-proofs the detector and covers R3/R5
in .ts logic files. Tracing the .ts scan surfaced a real leak: the plugin
pageNavigation descriptions (bindings.ts, catalog-keyed) render
untranslated in the quick-jump palette (raw literal -> useNavItems title ->
SearchResultEntry raw render); the crawl harness never opens quick-jump, so
it escaped every gate. Object-constant-indirection class — flagged for a
focused fix (nav ids vs entity data-names, compound titles), not addressed
here.

2026-12-26 (cont.) — The validation/toast positive case was proved at the
logic level: the harvest classification (English catalog value absent from the
locale) was tested against the real catalogs — translated strings classify
clean, raw-English classifies as a candidate, identical en/de strings do not
false-positive. The .ts walker widening then surfaced a discovery: R5 only
matches direct property assignment (errors.title = '...'), missing the
object-literal/spread form (errors = { ...errors, title: '...' }) — which
hides 11 raw validation leaks across 8 files (TemplateForm, CAUpload,
FilterRuleForm, IndexSetUpdateForm, AssignIndexSetModal, SettingsSection,
AggregationExpressionValidation.ts). Those surfaces sit deeper than the
discover crawl's create surfaces, so the validation harvest never visited them
either. The fix (extend R5 + wrap the 11 + catalog keys + en-GB) is a full
slice — flagged for the maintainer, not started.

2026-12-26 (cont.) — The R5 syntax-gap discovery was fixed ("all of it"). R5
was extended to the object-literal assignment + variable-declaration forms
(recursive scan, nested object literals handled), catching 13 leaks across 7
files — all burned down. The burn-down also surfaced extra
AggregationExpressionValidation return-form messages the detector still does
not catch (Threshold / Field x2 / Condition), wrapped manually; the
return-form heuristic stays a recorded gap. 12 new catalog keys (indices x5,
streams x2, users-auth x1, events x4) + 3 reused existing keys, x4 locales,
en-GB derived; REVIEW packets (de/pl/fr) each gained the 12 provisional keys.
Gates green (jest src/i18n 42/42, tsgo, eslint, full jest). The validation-
harvest coverage gap (deeper edit/bulk surfaces) remains open.

2026-12-26 (cont.) — The quick-jump nav-description leak (found while
widening the detector to .ts) was fixed at the source: useNavItems now
translates the page-nav + main-nav compound titles (each part), the help-menu
descriptions, 'Welcome', and the scratchpad toggle (the Hide/Show Scratchpad
template literal). Fixed in useNavItems rather than the SearchResultEntry
render site (which also renders entity data-names). 2 new scratchpad catalog
keys (server.json x4 locales, en-GB derived); 'Welcome' + nav descriptions
reuse existing keys. translate() on a non-catalog id is safe (dev-only warn),
so plugin-provided non-catalog descriptions render as-is — a plugin-side
concern. REVIEW packets (de/pl/fr) each gained the 2 scratchpad keys. Gates
green (tsgo, eslint, jest src/i18n 42/42, full jest).

2026-12-26 (cont.) — Both recorded gaps closed. The R5 return-form heuristic
is implemented (scans object literals in a return position — directly or via
a conditional/parenthesized branch — for raw message/error props); a repo-wide
sweep found zero remaining instances (AggregationExpressionValidation's five
were the only ones, already wrapped), so it is future-regression protection,
verified with a temporary canary (direct + conditional forms both caught;
canary removed; detector clean). The validation-harvest coverage gap is
resolved at the static layer: the extended R5 scans every .ts/.tsx file, so
the deeper edit/bulk surfaces are covered for the realistic leak class (raw
validation literals in all four forms); the runtime extension (dynamic/backend
error text) would need entity-aware navigation — disproportionate for the
marginal value, kept as a scoped future option.

2026-12-26 (cont.) — GLOSSARY-table §2 gained a Scratchpad row: kept English
(K) in de-DE / pl-PL / fr-FR (feature term). The fr catalog is split —
"Scratchpad" kept in 6 values vs "Bloc-notes"/"bloc-notes" in 2 (the
standalone `Scratchpad` key + the clear-out message) — so per the tie-break
principle the dominant usage (Scratchpad, 6:2) is codified and the two
Bloc-notes stragglers are flagged for normalization (veto-able), not silently
resolved. Catalogs untouched pending that normalization. "Last verified"
refreshed to 2026-12-26.

2026-12-26 (cont.) — Scratchpad fr normalization applied (maintainer go):
the two remaining fr-FR/common.json *Bloc-notes* keys (the standalone
`Scratchpad` key + the clear-out message) are now *Scratchpad*, aligning the
catalog with the 6:2 dominant term codified in GLOSSARY-table §2. fr is now
consistent; de/pl unchanged (already *Scratchpad*). Glossary row updated to
"normalized". Gate: jest src/i18n.

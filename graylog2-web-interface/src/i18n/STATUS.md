# i18n migration status

Last updated 2026-12-26. Docs restructured: resolved work and journals live in `HISTORY.md`.

## Current state

|                                         |                                                           |
| --------------------------------------- | --------------------------------------------------------- |
| Catalog                                 | **5,460 keys × 5 locales**, split into **18 domain files per locale** under `messages/en-US|en-GB|de-DE|pl-PL|fr-FR/<domain>.json`, merged in fixed order by `messages/index.ts`. `en-GB` is **derived** from `en-US` (British spelling only, 25 value differences) — regenerate with `dev/i18n/deriveCatalog.js`, never hand-edit |
| Commits on `i18n`                       | On top of `master` — see `git log`. Pushed to `origin/i18n` (personal fork). |
| Full Jest suite                         | 946 suites, 5,388 passed, 2 skipped (measured 2026-12-25 after the raw-string gate; the 945/5,386 figure recorded earlier the same day predates it) |
| Remaining prose-like strings            | user-facing long tail drained; **LEAK class closed**: 12 distinct strings → 5, all adjudicated non-bugs (backend data titles, index-type names, Polish plural of `Roles`, dashboard-title cards — see `HISTORY.md`). RAW remainder is third-party a11y strings and open-ended backend sets. **Revised 2026-12-25**: the new static detector (`dev/i18n/rawStrings.js`) surfaced a separate, never-swept backlog — the old scan evidently filtered single-word labels and template literals out of its scope. Since burned down the same day: R3 fully closed (0 findings — raw-argument native dialogs translated, detector hardened); R1 burned from 142 → 7 (codemod `fixRawLabels.js` + 32 new keys + 4 fragment fixes; the 7 remaining are non-prose only). R2 burned from 151 → **0** the same day (Batch B: RelativeRangeValueInput, ViewHeader ×3, QueryValidationDisplay, RestrictedAccessTooltip, AbsoluteTimeInput ×6 — see `HISTORY.md`); `--strict` CI promotion **done** (gate: `src/i18n/rawStrings.test.ts`, allowlist in the detector) |
| Tier A (mechanical, keys already exist) | 0 — fully drained                                         |

Locales: `en-US` (default), `en-GB` (derived), `de-DE`, `pl-PL`, `fr-FR`. Stored under
`LOCALE_PREFERENCE_KEY='locale'` in localStorage; resolution order is
in-session → server pref → localStorage → browser → en-US.

## How to verify a change

Three gates, run in this order:

```bash
yarn tsc --noEmit -p tsconfig.json          # must be exit 0
yarn jest src/i18n                          # catalog gates (parity, render, variable ids) — fast
yarn jest                                  # full suite, expect 946 suites / 5,388 passed
```

The **catalog gates** (`src/i18n/catalogGates.test.ts`, added 2026-12-23) format
every message through real react-intl in all four locales and check key order,
placeholder names, brace balance and apostrophes. They run in CI, so a locale
that drifts now fails the build instead of shipping. The **variable-id gate**
(`src/i18n/variableIds.test.ts`, added 2026-12-25; detector:
`dev/i18n/variableIds.js`) fails CI when a `translate(CONST)`/`t(CONST)` call
site resolves to a constant member missing from the catalog. The **raw-string gate**
(`src/i18n/rawStrings.test.ts`, added 2026-12-25; detector: `dev/i18n/rawStrings.js`)
fails CI on any unadjudicated R1–R4 finding or any stale
`ADJUDICATED`/`KEEP_EN` allowlist entry. See
`dev/i18n/README.md` for the full inventory and for the scripts that still need
a running app.

The render check reports two numbers: `THREW` and `LEAKED placeholder`. Both
must be 0. This is the strongest automated check available — it is what found 39
messages whose placeholders never interpolated.

## Conventions

- Message ids **are** the English source string. `translate()` falls back to
  the id when a key is missing, so arbitrary runtime values pass through
  untouched — which is why chokepoints can safely translate unknown input.
- Catalog JSON: 2-space indent, `ensure_ascii=False`, trailing newline,
  **insertion-ordered within each domain file** (append new keys, never sort).
  New keys go into the domain file matching their feature area — the mapping
  table is in `README.md`; multi-area strings go to `common`, chokepoint-only
  (server-provided) strings to `server`. The verification tooling lives in
  `dev/i18n/` (see `dev/i18n/README.md`).
- PL action buttons are imperative; PL yes/no prompts use the
  "Czy na pewno chcesz …?" family; DE buttons are infinitives; **fr buttons are
  infinitives** with formal *vous* and « … » guillemets (GLOSSARY §1.4).
- Terminology & per-language style rules: `src/i18n/GLOSSARY.md` — single source for
  term choices (translate / keep-English / fixed-name), inflection rules, and a
  normalization backlog; all 11 decisions in its §6 are resolved.
- Loanwords kept in PL: `Content Packs`, `Caches`, `pipelines`. (`dashboard` → `panel` and `tabela lookup` → `tabela wyszukiwania` migrated 2026-12-23 per maintainer decision — see GLOSSARY.md §2.1/§6.)
- Graylog Input is `źródło` in PL (2026-12-23 decision 6 — overrides the earlier
  `wejście`); Output stays `wyjście`; the collector-ingest input stays English.
  Collector Source is disambiguated as `źródło kolekcji` on bare labels
  (2026-12-23 decision 7, option A) — see GLOSSARY.md §2.1/§6.
- Graylog Input is `entrée` and Output `sortie` in fr-FR (an fr « source » would
  collide with the message-source field); Stream → `flux`, Dashboard →
  `tableau de bord`, Index Set → `jeu d'index`, Lookup Table → `table de lookup`.
  Pipeline, Sidecar, Collector, Forwarder, Content Pack, Cache, Security and
  Enterprise are kept English (GLOSSARY §2.1–§2.3).

## Deliberately NOT translated

- Shell commands in `<code>` blocks (`StopMessageProcessing.tsx`,
  `InPlaceMigrationInfo.tsx` — `sudo chown/chmod …`).
- Number-format patterns: `0,0`, and `basic_auth` / `api_secret` /
  `lookup_table_name` field values.
- `emailNotificationTemplates.ts` `<td>` labels — server-rendered HTML mail,
  outside react-intl's reach.

## Render-site chokepoints

These translate many strings with no call-site changes. **Each one is a place
where a bypass branch silently skips translation** — see the bug log below.

| File                                                            | What it covers                                          |
| --------------------------------------------------------------- | ------------------------------------------------------- |
| `components/common/NavTabs.tsx`                                 | every page-nav / sub-nav tab label                      |
| `components/common/EntityDataTable/TableHead.tsx`               | string `columnDef.header` values                        |
| `components/common/DataTable/DataTable.tsx`                     | string table headers                                    |
| `components/common/EntityDataTable/ColumnsVisibilitySelect.tsx` | column-visibility labels (incl. server-provided titles) |
| `views/components/visualizations/PlotLegend.tsx`                | chart legend series names                               |
| `views/components/visualizations/pie/PieVisualization.tsx`      | pie legend labels (overrides the above)                 |
| `components/events/events/PriorityName.tsx`                     | all priority labels                                     |
| `views/components/widgets/WidgetHeader.tsx`                     | widget titles                                           |
| `views/components/sidebar/Sidebar.tsx`                          | sidebar section titles                                  |

## Bug classes found by visual inspection, not by tooling

Thirteen were found by a reviewer looking at a running `pl-PL`/`de-DE` build.
**None were caught by the AST scan, the missing-key sweep, the entity audit,
the render check, or the layout comparison.** Recorded here so the same
classes are checked deliberately next time.

1. **Constant-derived labels** — text built from a constant array and rendered
   without `t()`. (`NavTabs` badge branch, `TimeUnitInput` units,
   `RelativeRangeSelect` units from `views/Constants.ts`.)
2. **Module-level bindings/constants** — titles in `views/bindings.tsx`,
   `sidebarSections.tsx`, `eventsAttributes.tsx`, rendered raw.
3. **Strings in `.ts` logic modules** — no JSX, so the prose scan never sees
   them. (`TimeRangeValidation.ts` had seven.)
4. **Translated but semantically wrong** — see "Open items" (Natty).
5. **Adjacent-line slip** — `Until:` left raw one line below a correctly
   translated `From:` in the same JSX block.
6. **Fragment concatenation** — `' was '` + verb + `' by '`; word order is
   English-specific and no key can fix it.
7. **English morphology in code** — `` `${activityType}d` `` built past tense
   by appending `d`. Untranslatable by any i18n mechanism.
8. **A separate formatting stack** — Plotly date axes (see Open items).
9. **Hardcoded article in JSX** — `the {productName} Marketplace`.
10. **HTML entities inside message ids** — `&apos;`, `&quot;`, `&lsquo;`,
    `&rdquo;`, `&mdash;`, `&emsp;`, `&ensp;` rendered literally. Found four
    times; all fixed. Guard: no catalog key may contain an HTML entity.
11. **Escaped placeholders** — `'{title}'` in an ICU message, where `'` is an
    escape character, so the placeholder never substituted. 39 instances.
12. **False-clean verification** — see "Known tooling limits".
13. **Shared keys reused as nouns inside a translated sentence** — found by a
    browser check of the fr-FR build, not by any static gate. A sentence
    assembled from fragments interpolates a key whose translation is a *verb* in
    the target language, so the result is ungrammatical while every fragment is
    individually correct. Resolved — see `HISTORY.md`.

## Known tooling limits

- **The missing-key sweep only sees `translate('literal')` call sites.** It
  cannot see `translate(variable)`, so dynamically-referenced ids — server
  data, constants, arrays — were never checked. An earlier "0 missing keys"
  result was therefore weaker than it looked; `Severity` and `Triggered` were
  missing the whole time. **Partially closed 2026-12-25:**
  `src/i18n/variableIds.test.ts` (detector: `dev/i18n/variableIds.js`) now
  fails CI when a constant-referenced id (`translate(CONST)` / `CONST[key]`,
  declaration resolvable in `src`) is missing from the catalog. What stays
  ungated: runtime-built ids (server data, lowercase variables) — those rely on
  the id fallback by design and need manual checking.
- **No detector exists for "text derived from a constant reaches the screen
  through a prop."** That single shape produced bugs 1, 2, 3 and 8.
  **Closed 2026-12-25:** `dev/i18n/rawStrings.js` (TypeScript AST)
  scans for the raw-string/template/JSX-text shape in display positions
  (R1/R2/R3). The surfaced backlog was burned down the same day (R2: 151 → 0,
  R3 → 0, R1: 142 → 7); the 7 remaining R1 findings are adjudicated non-prose
  (whitespace spacers, `JSON`/`OS`) in the detector's `ADJUDICATED` allowlist.
  **CI-enforced** via `src/i18n/rawStrings.test.ts`; `--strict` exits 1 on
  unadjudicated findings or stale allowlist entries. Constant→prop flows via
  variables remain the variable-id gate's job (`src/i18n/variableIds.test.ts`).
  Manual sweeps remain the safety net for two shapes no static detector sees:
  **data-driven labels** (backend enum values rendered in cells) and **values
  interpolated into translated frames** — both were the SharedEntitiesOverview
  leaks (2026-12-25, see `HISTORY.md`).
- **Nothing validates that a translation is _true_.** Every check confirms a
  string exists and formats; none can tell whether the claim it makes holds.
- **A code change to `translate(someVariable)` is invisible to every gate.**
  Proven 2026-12-23: the `ViewTitle` fix routed the breadcrumb through
  `translate(UNSAVED_VIEW_MESSAGES[type])`, but the `Unsaved Search` /
  `Unsaved Dashboard` keys were never added to the catalogs. The render check
  only iterates catalog *entries*, the missing-key sweep only sees literal
  `translate('…')` call sites, and `t()`/`translate()` fall back to the id — so
  the breadcrumb silently rendered English in all three translated locales while
  tsc, jest and the render check all stayed green. **Caught only by rendering the
  composed sentence and reading it.** When introducing a `translate()` call whose
  id is not a literal, add the catalog keys in the same change and verify by
  rendering.

## Known-flaky test (not i18n related)

`src/pages/DataNodeConfigurationPage.test.tsx` — the "selects a unit without a
suffix on an empty field and saves a bare numeric value" case fails when that
file runs **alone** (reproduced at `master`, so pre-existing) but passes in the
full suite. Test-ordering state pollution. Same class as `CreateProfile` and
`GettingStarted` under stacked parallel runs.


## Patterns worth keeping

Each earned the hard way:

1. Translate at the render site; key backend strings exactly.
2. Never translate user content. Filter chips translate only backend-defined
   option values; `DocumentTitle` must never call `translate()` on props.
3. Interpolated backend strings: anchored regex + exact-suffix guard, rebuilt
   from parts (the port-help case) — never key a moving target.
4. A half-translated string (English template + localized interpolation) means
   the *template* key is missing, not the interpolation.
5. A blocklist in one locale is a blocklist in none (the stopped-input
   incident); detector scripts that click things must know every shipped
   language's verbs.
6. Never delete by a guessed server-side query; cleanups filter client-side.
7. Text-only sweeps miss split text nodes (`Stage {n}`) and `title`
   attributes; open dropdowns and read attributes when auditing.

## Open items

1. **Human review passes for `de-DE`, `pl-PL`, `fr-FR`** — the quality-bar decision.
   Kits: `src/i18n/REVIEW-{de-DE,pl-PL,fr-FR}.md` (packet) and matching
   `-worksheet.md`. Until signed, the three locales are gate-verified but not
   review-verified.
   - **Batch B provisional strings** — the batch closed 2026-12-25 and its tracking
     worksheet (`REVIEW-batchB-worksheet.md`) was dropped after close-out; the
     native-review queue, migrated here, is still open:
     - RelativeRangeValueInput — "Set the from value" / "Set the to value" (de/fr)
     - ViewHeader — "Edit search/dashboard {title} metadata" (de/fr inherit the
       awkward en-US word order; low-risk — reuses GLOSSARY §2 terms)
     - QueryValidationDisplay — "Toggle validation warning/information"
       (de compounds ⚠, pl *informację walidacji* ⚠). The former third key
       "…error explanation" was a pre-migration leftover; decision C's rename
       **applied 2026-12-26**: key is now `Toggle validation error` with the
       lighter values de *Validierungsfehler umschalten* / pl *Przełącz błąd
       walidacji* / fr *Basculer l’erreur de validation* — two ⚠ flags cleared;
       the new values are queued for sign-off (see `HISTORY.md`).
     - MoveRange (searchbar) — "Show previous"/"Show next" + "{duration}"
       variants ×4 keys (2026-12-26; de/pl/fr values provisional ⚠ — pl case
       government with numerals, de article choice); the tooltip duration stays
       English via moment-precise-range-plugin (parked IDEAs note)
     - Pagination (common) — "Active page"/"Open page {page}"/"Open first|"
       previous|next|last page" ×6 keys (2026-12-26; de/pl/fr provisional ⚠)
     - R2 attribute batch (common) — "Show surrounding messages", "server
       input select", "input type select", "Remove matches from 'Default
       Stream'", "cache details", "adapter details", "Hex color", "Main",
       "Utility", "Type a metric name to filter…" ×10 keys (2026-12-26;
       de/pl/fr provisional ⚠); detector R2 unbraced-string coverage closed
       same day (title/aria-label/placeholder; 8 example findings
       adjudicated)
     - R4 burn-down batch — COMPLETE 2026-12-26: 60 interpolated-JSX-text
       findings burned to zero across 8 slices. Slice 8 wired the last seven
       (ExtractorsListItem ×2 incl. the unflagged "{hits} hits, {misses}
       misses" sibling, SuggestReloadIfVersionChanged, EmptyAggregationContent,
       ChangeFieldTypeModal ×2 + "selected field type", UseProcessHooksForView
       — reused an existing key) with 7 new keys (common ×3, search ×4;
       de/pl/fr provisional ⚠). EventSummaryTemplateHelp's example output is
       adjudicated KEEP_EN (new `KEEP_EN` map in the detector, stale-tracked
       like `ADJUDICATED`). R4 PROMOTED from report-only to the gated
       channel — the detector now gates 11 findings (10 adjudicated +
       1 kept-en), 0 unadjudicated / 0 stale / 0 report-only. Also folded in
       two slice leftovers where `t()` was wired without the `useTranslation`
       hook (MessageFieldDescription — slice 4, RuleBuilderBlock — slice 2;
       tsgo caught both). Caution: `yarn format` (oxfmt) reformats ~70
       unrelated files repo-wide — do not run it inside a slice
     - Dead-key sweep — DETECTOR LANDED 2026-12-26 (`dev/i18n/deadKeys.js`,
       report-only): 5,462 ids → 154 candidates, but the first-run triage was
       CORRECTED the same day: the role-description and config-schema-label
       families are LIVE via dynamic backend-data consumption
       (`translate(description)` in RolesOverviewItem;
       `translate(field.human_name/description)` in FieldHelpers). The
       detector now warns about the 150 files with non-literal t() calls.
       Genuinely-dead remainder: ~10 unit remnants, unproven (test-only
       siblings hint at a constructed-id path). NO deletions — literal
       membership alone must not drive deletes; see `HISTORY.md`.
     - Raw-constants sweep batch — RESOLVED 2026-12-26, remainder closed:
       security tab-label candidates ("Overview", "User Activity", …) are
       backend demo-dashboard widget titles (the nav breadcrumb renders
       "Przegląd"; screenshot-confirmed), not a frontend leak; the security
       teaser's feature-bullet lists rendered raw and are now t(item)-wrapped
       ('Archiving' had a pl key and is fixed; the remaining marketing bullets
       need native input — queued, no provisional keys invented); the datanode
       intro sentence is now the shared DataNodesIntro component on all four
       pages (no hook conversion needed). Earlier same day: cluster section
       headers (already translated), Input/Process metric labels
       (BuffersMetricsCell), plugin-supplied search-backend option label
       (t()-wrapped with id fallback)
     - Marketing bullet translations (security teaser, ~27 items) — queued for
       native input (product/feature names; per-item keep-EN decisions)
     - Datanode-migration intro — RESOLVED 2026-12-26: raw interpolated JSX
       text (a third blind-spot shape), not a translate() fallback; fixed with
       one {product} sentence key (provisional ⚠)
     - Datanode/cluster provisional keys: "{product} Data Nodes offer …" +
       "All Nodes" + "{product} Nodes" (2026-12-26; de/pl/fr provisional ⚠)
     - Transient-residue artifacts (CLOSED 2026-12-26 with evidence): the four
       former leads ("Authentication", "User", "Security", "Node") report
       `NOT-FOUND` from the crawler's own `where` pass — present during text
       harvest, gone milliseconds later (the where-map is more permissive than
       the walker), i.e. mid-render residue, not leaks
     - RestrictedAccessTooltip — the 10 "view this …" sentences + the generic
       fallback frames (provisional; sigma-rule term ✅ ratified, GLOSSARY §2)
     - AbsoluteTimeInput — "Hours/Minutes/Seconds (from|to)" ×6 (de/pl follow the
       ratified Von/Bis + Od/Do terms; fr *début*/*fin* ⚠)
     - Related, not Batch B: `collectors.json:202` (de/pl/fr ⚠ provisional)
     - Datanode-migration wizard labels (⚠ provisional 2026-12-26): `Configure
       certificate renewal policy`, `Go to migration steps`, `Run directory
       compatibility check`, `Provision Data Nodes with certificates` (de/fr/pl
       values machine-drafted; the en source typo "compatibilty" was corrected
       to "compatibility" in the key id)
     - `Load balancer` — pl-PL keeps the English loanword ⚠ (fr *Répartiteur de
       charge*, de *Load Balancer* are translated); reviewer to ratify a pl term
     - CollectorsAdministrationFilters — the raw `OS` dropdown-trigger label
       (the surrounding "Filter by OS" strings are translated via t());
       keep the acronym or localize per language (de OS / pl OS / fr OS or
       SE?) ⚠ terminology question; detector-adjudicated as non-prose in the
       meantime (R1)
   - **Permissions UI strings** (SharedEntitiesOverview, 2026-12-25 manual sweep —
     five leak shapes invisible to the detectors, see `HISTORY.md`):
     - Entity type + capability labels (9 new keys; entity nouns reuse the
       ratified GLOSSARY §2 terms, sigma rule ✅) — **Viewer** (de/pl loanword,
       fr *Lecteur*) ⚠ provisional terminology
     - "Found {total} entities … shared with the {entityType}." now interpolates
       the translated label — grammar needs native review: pl instrumental
       (*z użytkownikiem*), fr article (*avec l'utilisateur*), de article
       (*mit dem Benutzer*); en-US side effect: capitalized "the User" ⚠
     - CreateEventDefinitionModal / CheckBoxGroup leaks (2026-12-26, found
       during the spacer→CSS cleanup): `Show strategy details` /
       `Hide strategy details` / `Aggregation settings` / `Search query` —
       4 new keys, machine-drafted de/pl/fr values ⚠ provisional; the
       detector misses both shapes (ternary children, object-constant
       indirection — see the rawStrings.js header)
2. **Natty language support** (backend queue) — natural-language date ranges stay
   English-only behind a translated caveat; see `IDEAs.md`.

## History & review kits

- Resolved work, journals and adjudications live in `HISTORY.md`.
- Per-locale review packets and worksheets: `REVIEW-*.md`.
- Batch B (runtime-interpolation strings) — **closed 2026-12-25** (all 11 findings).
  The tracking worksheet was dropped after close-out; the native-review queue moved
  to *Open items* above, the RelativeRangeValueInput adjudications to `HISTORY.md`.

## Visual-QA candidate queue (pl-PL crawl, 2026-12-26)

The `dev/qa` crawler's untranslated candidates decompose into four classes;
only class 1 was actionable in this batch:

1. **Fixed:** raw literals that bypass `t()` — teaser dialog `Close` button
   (`TeaserPageLayout`), user segmented-control labels (`editableUserSegments`
   module-scope constant, wrapped at both render sites; new key
   `Teams & Roles` ×5 locales, provisional in the review packets). Threatintel
   adapter labels (same raw-constant class) fixed 2026-12-26: wrapped at the
   render sites, 12 keys added, provisional in the review packets.
2. **Fixed 2026-12-26 (first root-cause guess was wrong):** `seconds`/`days`
   on the index-set pages. `TimeUnitInput` was a red herring — it already
   translates its labels. The real cause: raw unit-word concatenation in five
   places (`formatRefreshInterval` in `TemplateDetails`, `IndexSetDetails`,
   `IndexSetDetailsSection`, `IndexSetsOverview/ColumnRenderers`,
   `DataTieringSummary` ×2). All now render the pre-existing ICU plural keys
   (`{count, plural, one{# second}…}` / `{… one{# day}…}`), verified live on
   pl-PL ("5 sekund", "40 dni").
3. **Resolved 2026-12-26:** the blind-spot class split up: security teaser
   feature bullets adjudicated as marketing copy kept EN (GLOSSARY §2.2 note,
   maintainer decision); the 19 security hotspot sentences and the
   `DataTieringVisualisation` "Deleted/Archived … after {count} days" sentence
   gained real keys (wrapped in `TeaserSearch` / parameterized plural),
   provisional in the review packets. The value-based crawler still cannot see
   strings outside the catalog; tracked in `IDEAs.md`.
4. **Not a web gap:** backend-provided content (Graylog Security demo
   dashboard titles and feature bullets, collector input-type titles,
   index-set names). Ignore in future crawls.

---

## 2026-12-26 (cont.) — Configurations dialog i18n + modal-crawl section sweep

5. **System → Configurations dialogs** (pl screenshot triage): 8 components
   in `src/components/configurations/` carried raw `help="…"` props, hardcoded
   `modalTitle` consts, and object-constant option labels — invisible to R1/R2
   (which cover `title`/`aria-label`/`placeholder`, not `help=`/`description=`).
   Fixed: UserConfig (title + 2 help), SearchesConfig (4 help + 2×
   `addButtonTitle`), WelcomePageConfig, ProcessingConfigModalForm
   (`${productName}` template → `translate(…, { productName })` ICU),
   UrlAllowListForm/Config (`Exact match`/`Regex`), MarkdownConfig,
   PermissionsConfig. 12 new keys; fr-FR values use typographic apostrophes
   (gate), `','` separator tokens stay ASCII via `CODE_KEEP`. `Add option` and
   `The time in seconds per widget…` reused existing keys.
6. **Follow-up sweep** (verifying the screenshot leaks): the hardcoded
   `modalTitle` class extends repo-wide — fixed GeoIpResolverConfig,
   DecoratorsConfigUpdate, CertificateRenewalPolicyConfig (reused an existing
   datanode key), ContentPackDownloadControl (+ raw `infoText`),
   CreateNewWidgetModal (module-level const → render-site `translate`).
   Also: IndexerClusterHealthSummary's raw template literal
   `${distribution} cluster ${name} is ${status}.` → ICU `translate`
   (status word stays a raw ES term pending ratification);
   SelectIndexSetTemplateModal's `Built-in/Custom Templates` option labels.
   8 more keys. Backend-provided (do NOT chase): processor descriptions
   (`Aws`, `Geo-Location Processor` in the processors dropdown), index-set
   template names + `Use case:` descriptions (`7 Days Hot` …), time-range
   preset labels, `5 seconds`.
7. **modal-crawl `sweepSections`**: `/system/configurations` sub-routes are
   discovered at runtime (SectionNav renders relative hrefs = raw section
   names); all 13 section modals open+harvest under pl — clean except the
   backend-provided `5 seconds`.
8. **auto-open modal trigger**: modal-crawl gained an `autoOpen` trigger type
   for routes that mount the modal themselves on load — first use:
   `/system/index_sets/create` (the template modal opens via `useState(true)`;
   the `Select Template` header button reopens it). Harvesting it surfaced
   `IndexSetTemplateCard`'s raw ternary `{isSelected ? 'Selected' : 'Select'}`
   (static blind spot #1); wrapped, 2 keys (`indices.json`). Detection limit
   pinned down: the runtime filter matches en-US catalog *values*, so strings
   that were never cataloged are invisible to it by construction — only
   static rules (or a human) can find those.
9. **Dead-key sweep resolved (evidence-based)**: new runtime live-key harvest
   (`dev/i18n/liveKeys.js`) visits every menu-harvested route under en and
   records which catalog values actually render. Of the 17 duration-unit
   candidates: **16 are OBSERVED** on /system/configurations and index-set
   surfaces — live UI content, keep (deadKeys flags source literals, not
   runtime liveness); the 17th (`"- checking every few seconds"`, common.json,
   no leading space) is a **dead duplicate** of the alive
   `" - checking every few seconds"` (collectors.json, leading space — the t()
   literal matches it exactly). Duplicate deleted from all 5 locales, en-GB
   derived. Coverage caveat: menu routes only; unobserved != dead for unvisited
   surfaces (the alive with-space id is itself unobserved — its collector-
   onboarding surface is outside the harvest).
10. **LUT adapter cache leak fixed**: remove() now deletes the inline-created
    cache after the table (/system/lookuptables/caches row menu); 7
    pre-existing qa_crud_lut_* leftovers purged; adapter run verified
    self-cleaning (created+removed+gone, no leftover cache rows).
11. **modal-crawl `discover` mode**: `node dev/qa/modal-crawl.cjs discover
    <route> [locale]` enumerates page-level controls, clicks the
    non-destructive ones (destructive-verb blacklist, never clicked), and
    reports DISCOVERED (modal + harvest + candidates) / NAVIGATES / NO-MODAL
    per control — a promotion list for TRIGGERS. Validated against the fleets
    ground truth (re-discovered "Utworz flote", 0 candidates under pl). v1
    limitation: row-menu items are not enumerated (dropdown triggers show as
    NO-MODAL).
12. **discover v2 + liveKeys --modals (open-list #3)**: modal-crawl discover
    now enumerates table row action menus (pre-mark-diff of newly visible
    items, header/nav excluded, destructive verbs never clicked) — implemented
    and noise-free, but the positive case is unproven: fleets/streams don't
    expose the assumed trailing-button row-menu structure; a probe cycle on a
    page with real row menus is needed before relying on it. Also fixed two
    discover false-positive classes: (a) a lingering modal cascading into every
    subsequent classification (now verified closed after Escape, with a
    force-close fallback), (b) Mantine's empty `.mantine-Modal-root` portal
    containers (visible rects, no text) on /streams matching the modal
    selector on every control (now requires actual text content). Validated:
    /streams classifies cleanly against two ground truths (`Create stream`
    DISCOVERED, `All events` NAVIGATES; dropdowns/docs NO-MODAL).
    `liveKeys --modals` harvests the known modal trigger surfaces (fleets
    create, 13 configurations sections, index-set create auto-open): observed
    rendered strings 1,805 -> 2,103; all 16 duration-unit ids remain OBSERVED
    (the dead-key keeps stand with wider coverage).
13. **Probe queue (#2) resolved — mostly N/A for this UI build**:
    - *Row-menu positive case*: streams, dashboards, and fleets expose NO
      per-row dropdown menus — the UI's row-action idiom is bulk selection
      (checkbox -> "Bulk actions" -> [role=menuitem] Delete), proven by the
      CRUD adapters. discover's row-menu path stays (noise-free) but is
      dormant on probed pages; bulk-action menus remain unexplored
      (destructive items are blacklisted anyway).
    - *Node-detail tab sweep*: the node page has NO tabs in this build —
      the router mounts a single NODE_SHOW(':nodeId') route with no tab
      sub-routes, and the DOM probe found no [role=tab]/tab buttons. The
      older-Graylog tab hypothesis does not apply; the node page is a single
      scrollable page. Its navigated sub-surfaces (Metryki, Zarzadzaj
      zrodlatami) harvest clean under pl.
    - *Onboarding coverage*: "checking every few seconds" does not render on
      the collector pages in this stack state (the not-receiving condition is
      not met); the liveKeys caveat stands.
    - *discover hardening* (from a real crash): protocolTimeout raised,
      per-control try/catch with re-navigation recovery (a hung evaluate once
      took down the whole run), NAV-SURFACE harvest of navigated pages
      (tab/sub-page leaks), and the destructive blacklist extended to
      de/pl/fr verbs after a localized pause button ("Wstrzymaj przetwarzanie
      wiadomości") slipped past the English-only list and hung the renderer
      (node verified still running afterwards — no side effect).
14. **Optional seeds (#3) landed**:
    - *liveKeys node seed*: node-detail pages join the observed set
      deterministically (resolved from /system/cluster at runtime) instead of
      only accidentally via whatever menu page happens to link to one. Run:
      NODE SURFACES harvested: 1; all 16 duration-unit ids remain observed.
    - *discover --bulk*: exercises the UI's actual row-action idiom (bulk
      selection -> "Bulk actions" menu). /streams: all 6 items classified —
      `Assign index set` -> DISCOVERED modal, Start/Stop/Delete ->
      SKIP-DESTRUCTIVE, `Search in streams`/`Cancel selection` -> NO-MODAL.
      Menu reopen is conditional (the toggle closes an open menu), so items
      after the first are reachable. The earlier "parked as marginal" ruling
      is superseded: the path works and costs ~1 min per list page.
15. **R2 unbraced scope widened to full DISPLAY_PROPS (#1)**: the plain-string
    attribute branch (previously title/aria-label/placeholder only) now scans
    the whole DISPLAY_PROPS list — closing the tooltip hardening question
    with evidence (Mantine tooltips render their portal on hover only, so the
    runtime layer cannot see them either). It surfaced 21 findings, all burned:
    14 real leaks fixed across 10 files (raw btnConfirmText/label/ariaLabel/
    submitButtonText props; the `* ` required markers kept outside t() as
    locale-neutral punctuation; 7 reused existing keys, 4 new: `Select a
    field`, `Start rolling upgrade`, `Disable dynamic mapping`, `Maximum
    entries`), and 7 acronym labels (TLS/OS/URL×5) adjudicated as
    identical-across-locales. Detector state: gated 18 (adjudicated 18 +
    kept-en 1), unadjudicated 0, stale 0. The fr-FR typographic-apostrophe
    gate caught `d'entrées` → `d’entrées`.
16. **QA expansion round 2 (#1-#5)**: discover gained (a) dropdown-content
    harvest — NO-MODAL controls now harvest their menu items (container-class
    aware: role-based menuitems AND Mantine popover BUTTONs); (b) validation-
    error harvest — discovered modals with detectable required fields
    ([required]/[aria-required]/'* ' labels) get an empty submit + error-text
    harvest (conservative gate: forms without markers are left alone — a
    side-effect risk); (c) row-level icon actions — table-row ligature-icon
    buttons probed (first 2 rows, hover-aware, destructive ligature names
    never clicked), table-wait after goBack cycles; and crud.cjs gained a
    read-only MutationObserver toast capture (evaluateOnNewDocument, dumped +
    classified after each entity's create). Validation: row icons proven
    end-to-end (/dashboards person_add -> modal discovered); validation gate
    proven safe-negative (stream/fleet modals have no HTML-level required
    markers -> skipped); toast observer safe but the streams flow emits no
    toast (positive case pending a toast-emitting flow); dropdown harvest
    fires and classifies clean, though popover item counts under-reported
    at the time (later resolved — item 23: the cause was waitForFunction
    unreliability after re-navigation + mid-hydration clicks + an external
    link counted as a control, NOT the ancestor-class match).
17. **Locale-matrix run surfaced 2 new candidates (triage pending)**: under
    pl, the create-stream modal rendered `Default index set` in English — the
    pl catalog HAS `Domyślny zestaw indeksów` and the string is NOT raw in
    frontend source, so something renders it bypassing the catalog (backend
    data or a non-t() path — needs a render-site probe); and the person-add
    modal rendered `stream`. Both are findings of the NEW capabilities, not
    regressions.
18. **Render-site probes + positive-validation round (#1/#3)**:
    - `Default index set` (pl create-stream modal): RESOLVED as backend data —
      the dev stack has an index set TITLED "Default index set"
      (/system/index_sets/6b2ad479...); the table hit is the Index Set column
      link (title = data), the select hit is the pre-selected default index
      set (StreamModal picks indexSets.find(s => s.default); option labels are
      backend titles). The component is properly i18n'd (placeholder
      t('Select an index set'), error t('Index set is required')). Not a web
      gap — same class as template names. The catalog key `Default index set`
      has no literal call site, but translate(indexSet.title) dynamic-id
      consumption elsewhere cannot be ruled out — deletion candidate only
      after a dynamic-id sweep.
    - `stream` (pl person-add modal): NOT REPRODUCIBLE — a re-probe of the
      same flow shows the share modal fully translated (zero "stream" hits);
      a transient artifact of the discover sequence (prior-modal residue or
      loading state), not a leak.
    - Validation harvest positive case: still pending — users/roles creation
      are page-based (no modals); the stack's modals (stream/fleet/template/
      configurations) expose no HTML-level required markers, so the
      conservative gate correctly skips them (safe-negative proven twice).
    - Toast capture positive case: still pending — streams and dashboards
      create flows emit no toast (observer captured nothing; safe). Awaiting
      a toast-emitting flow (e.g., input launch or a duplicate-entity error).
    - Popover item counts remain a known limitation (under-reporting); the
      dropdown clean verdicts are provisional until the Mantine popover
      ancestor-match gap is fixed.
19. **#2/#3/#4 round**:
    - `Default index set` key DELETED (all 5 locales, en-GB derived): the
      dynamic-id sweep found translate(title) call sites in the index-set UI
      (IndexSetCategoryButtons — category options; MetricCell — metric title;
      indexSet.title only ever as an interpolation VALUE) and no path passes
      an index-set title as an id; render-site probes proved raw-data
      rendering. Deletion evidence: literal check + sweep + probe (the
      constraint's dataflow-resolution bar). Gates green (42/42, tsgo,
      eslint, full jest prior).
    - FleetFormModal raw validation string fixed: `errors.name =
      'Name is required'` (module-level validate() — invisible to R1/R2,
      which scan JSX, and to the runtime harvest, which never fired) ->
      translate('Name is required'), reusing the existing lookup-tables key.
    - Toast capture POSITIVE CASE PROVEN: the inputs CRUD run captured 1
      toast (observer -> dump -> classify pipeline end-to-end).
    - Validation harvest positive case still pending: the fleets modal (a
      `required` prop on its name input) produced no VALIDATION line —
      either hasRequired missed the Mantine required attr or the submit
      button is disabled while empty (a silent path — no log); no
      current-stack modal exposes detectable required markers.
    - Popover harvest: the pre-mark diff removed the 2 junk items the old
      harvest counted (they were pre-existing elements, not dropdown
      content); real Mantine popover items remain invisible in the discover
      context — likely state pollution from the modal cycle (a re-navigate
      between controls would isolate it). Follow-up.
20. **Round 3 (queue #1/#2/#3)**:
    - **Popover state isolation**: controls re-navigate between iterations
      (the modal cycle polluted the page). Effect: the old junk harvest (2
      pre-existing elements per dropdown) is gone; the harvest now reports 1
      re-rendered trigger item ("More arrow_drop_down") — real Mantine
      popover content still isn't collected in the discover context (a fresh
      page collects all 15 column items). Remaining gap: post-re-navigation
      timing / click targets. Follow-up: longer wait + verify the popover
      opened before harvesting.
    - **Validation harvest — POSITIVE CASE PROVEN**: the empty-submit
      mechanism was replaced with focus+blur triggers (the touched pattern
      renders field errors without any submit — zero side effects on every
      form, including disabled-submit ones like FleetFormModal's
      `disabledSubmit={isValidating || !isValid}`). /streams:
      VALIDATION-CHECK inputs-touched=4 -> VALIDATION 1 error string, 0
      candidates (en). Silent-path logging added (VALIDATION-CHECK always
      logs touched count).
    - **R5 raw-ts-validation-string** (report-only): quoted literals
      assigned to error-ish targets in TS logic — the FleetFormModal class,
      invisible to R1/R2 (JSX scanners) and to the runtime harvest. Initial
      backlog: **18 findings across 9 files** (Name/Fleet is required,
      Invalid URL, Must be a number., ...); the already-fixed FleetFormModal
      correctly does not reappear. Promotion gate: burn to zero (R4
      precedent). The walker scans .tsx only — .ts validation modules are a
      recorded gap.
    - /fleets control-set flake noted: one run enumerated 6 controls vs 11
      (the Create-fleet button absent at enumeration — load-timing flake).
21. **R5 burn-down + promotion (queue #1)**: all 18 R5 findings fixed across
    9 files — the validate() functions are module-level, so every fix uses
    the non-hook translate() (4 files gained the import). 14 new keys across
    collectors/common/content-packs/events/indices/search x4 locales, en-GB
    derived; `Name is required` x3 reuses the existing lookup-tables key.
    REPORT_ONLY_RULES is empty again — R5 promoted to the gated channel the
    same day (R4 precedent). Detector: gated 18, unadjudicated 0,
    report-only 0. Gates: tsgo, eslint (2 import-order errors auto-fixed),
    jest src/i18n 42/42, full jest 5,388/2.
22. **Popover wait diagnostic (queue #2)**: the NO-MODAL branch now waits up
    to 3s for a popover/menu and logs NO-POPOVER when the click opened none.
    Inconclusive on /streams: the wait matched pre-existing elements and no
    NEW harvestable items appeared — the discover-context click issue
    persists (the fresh-page probe collects all 15 column items; the
    discover context collects none). Also noted: the /streams control-set
    varies run-to-run (load-timing). Follow-up: debug the discover-context
    click (coordinate clicks via page.click, re-enumerate controls per
    iteration, or tighten the popover-wait selector to exclude pre-existing
    menus). [Resolved by item 23.]
23. **Popover/dropdown harvest RESOLVED (queue #1)**: the discover-context
    dropdown failure is fixed and proven on /streams — the Columns picker
    harvests 18 items, More 9, the add split-button 3, row menus 11, all
    clean (no candidates; expected post-migration). Bisected root causes,
    each probe-confirmed: (a) `waitForFunction` with an argument is
    unreliable after re-navigation (times out on elements a direct evaluate
    finds immediately) — replaced with evaluate-polling for both the
    control-presence check and the new-menu wait; (b) clicks landing
    mid-hydration (the poll catches the element in React's first render
    pass; clicking a half-mounted tree does nothing) — added a 2.5s settle
    after each re-navigation; (c) the external docs link (`<a target=_blank>`
    to go2docs.graylog.org) was enumerated as a control and opened a
    polluting new tab — target=_blank/cross-origin links excluded from
    enumeration. The pre-mark switched to checkVisibility (belt-and-braces;
    Mantine unmounts closed menus, so pre-rendered items were never actually
    marked). The NO-POPOVER DIAG dump stays as a permanent diagnostic.
    Item 16's "ancestor-class match misses popover internals" hypothesis was
    wrong — the match was fine all along.
24. **Raw-strings walker widened to .ts (recorded gap)**: the detector now
    scans .ts as well as .tsx (excluding .test/.spec/.d.ts), parsing .ts
    with ScriptKind.TS — 3,444 files (1,242 .ts + 2,202 .tsx). ZERO new
    findings: no R5 validation strings exist in .ts files (validation is in
    .tsx forms/components), so the ".ts validation modules uns scanned" gap
    is closed (there was nothing to find); the widening future-proofs the
    detector and covers R3/R5 in .ts logic files. Gates: jest src/i18n
    42/42, tsgo clean. Discovery while tracing the .ts scan: the plugin
    pageNavigation descriptions (bindings.ts — catalog-keyed: 'Lookup
    Tables' etc.) render UNTRANSLATED in the quick-jump palette (raw literal
    -> useNavItems `title: item.description` -> SearchResultEntry `{item.title}`,
    no translate anywhere in the chain); the crawl harness never opens
    quick-jump, so it escaped every gate. Object-constant-indirection class
    (not R5); the fix has subtleties (SearchResultEntry renders nav ids AND
    entity data-names; compound titles) — flagged for a focused change, not
    fixed here.
25. **Validation/toast positive case proved + R5 syntax gap found (recorded
    gap)**: the harvest classification (`en.byValue[t] && !cat.values.has(t)`,
    shared by the validation harvest and toast capture) was proved against
    the real catalogs — a translated string classifies clean, the same string
    raw-English classifies as a CANDIDATE, an identical en/de string does not
    false-positive; the DOM-collection half was already proven (/streams
    VALIDATION run). Gap B closed at the logic level. The .ts walker widening
    then surfaced a DISCOVERY: R5 only matches a PropertyAccess LHS
    (`errors.title = '...'`), missing the object-literal/spread form
    (`errors = { ...errors, title: '...' }`) — which hides 11 raw validation
    leaks across 8 files (TemplateForm x3, CAUpload x2, FilterRuleForm x2,
    IndexSetUpdateForm, AssignIndexSetModal, SettingsSection,
    AggregationExpressionValidation.ts). 'Index set is required'/'Title is
    required' are catalog-keyed (used raw = leaks); 'The "Title" field is
    required.' is not. Those surfaces are deeper than the discover crawl's
    create surfaces, so the validation harvest never visited them either. Fix
    (extend R5 + wrap 11 + catalog + en-GB) is a full slice — flagged for the
    maintainer, not started. [Resolved by item 26.]
26. **R5 object-literal validation burn-down (fix for item 25's discovery)**:
    R5 extended to the object-literal assignment + variable-declaration forms
    (recursive scan; nested object literals handled) — it caught 13 leaks
    across 7 files, all fixed: FilterRuleForm, IndexSetUpdateForm,
    AssignIndexSetModal, TemplateForm x5, CAUpload x2, SettingsSection,
    AggregationExpressionValidation. The burn-down also surfaced extra
    AggregationExpressionValidation RETURN-form messages the extended detector
    still does not catch ('Threshold must be a valid number', 'Field must be
    set' x2, 'Condition must be set') — wrapped manually; the return-form
    heuristic stays a recorded gap. Final: 12 new catalog keys (indices x5,
    streams x2, users-auth x1, events x4) + 3 reused existing keys, x4
    locales, en-GB derived. REVIEW packets (de/pl/fr) each gained the 12
    provisional keys. Gates: jest src/i18n 42/42, tsgo, eslint green; full
    jest green. The validation-harvest coverage gap (deeper edit/bulk surfaces)
    remains open.
27. **Quick-jump nav-description fix (resolves item 24's discovery)**: the
    quick-jump (Ctrl+K) palette rendered nav descriptions raw — bindings.ts
    literal -> useNavItems `title: item.description` -> SearchResultEntry
    `{item.title}`, no translate() anywhere in the chain (the crawl never
    opens quick-jump, so it escaped every gate). Fixed at the SOURCE
    (useNavItems, not the SearchResultEntry render site, which also renders
    entity data-names): page-nav + main-nav compound titles translate each
    part, help-menu descriptions, 'Welcome', and the scratchpad toggle (the
    `Hide/Show Scratchpad` template literal -> translate()). 2 new catalog
    keys (Hide/Show Scratchpad -> server.json x4 locales, en-GB derived);
    'Welcome' + the nav descriptions reuse existing keys. translate() on a
    non-catalog id is safe (onIntlError only warns in development; jest runs
    test mode), so plugin-provided non-catalog descriptions render as-is (a
    plugin-side catalog-id concern, not a core leak). REVIEW packets (de/pl/fr)
    each gained the 2 scratchpad keys. Gates: tsgo, eslint, jest src/i18n
    42/42, full jest green.
28. **Recorded gaps closed (return-form + validation-harvest coverage)**: R5
    return-form heuristic implemented — scans object literals in a return
    position (directly or via a conditional/parenthesized branch) for raw
    message/error props. A repo-wide sweep found ZERO remaining instances
    (AggregationExpressionValidation's five were the only ones, already
    wrapped), so it is future-regression protection, verified with a temporary
    canary (direct + conditional forms both caught; canary removed; detector
    18 adjudicated / 0 unadjudicated; rawStrings jest 2/2). The
    validation-harvest coverage gap is RESOLVED at the static layer: the
    extended R5 scans every .ts/.tsx file, so the deeper edit/bulk surfaces
    are covered for the realistic leak class (raw validation literals in all
    four forms); the runtime harvest's remaining value (dynamic/backend error
    text) would need entity-aware navigation — disproportionate for the
    marginal value, kept as a scoped future option (e.g. --bulk modal harvest).

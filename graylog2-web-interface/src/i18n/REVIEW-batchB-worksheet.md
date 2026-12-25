# Batch B worksheet — runtime-interpolation strings — FILL IN

Companion to `REVIEW-{loc}.md` and `GLOSSARY-table.md` (the term SoT). Tracks the
**Batch B** detector findings — raw-English *runtime interpolations* in `title` /
`label` / `aria-label` props, where an injected value (an enum member, a field name,
a capability verb) renders in English inside an otherwise-translatable string.
Translations marked **⚠ provisional** need a native speaker's sign-off: tick the
review queue at the bottom when done, or edit the catalogs directly. The catalog
gates verify whatever you change.

Batch B is **complete**: all 11 findings done (RelativeRangeValueInput, ViewHeader ×3,
QueryValidationDisplay, RestrictedAccessTooltip, AbsoluteTimeInput ×6 incl. the unflagged
`:274`). Detector total is now **7** — all R1 non-prose (intentionally left); **R2 is empty**.

## Status legend

- ✅ **live** — translation shipped (mark **⚠** if provisional, needs native review)
- ⏳ **pending** — blocked on a structural decision (see *Decisions log*)
- 🔒 **identity** — the interpolated value stays English (numeric / backend enum)

## Implemented

### RelativeRangeValueInput.tsx:38 — `Set the ${fieldName} value` ✅ (2 keys live)

`fieldName` is the closed union {range, from, to}; only **from** / **to** render
(from = the "From:" field, to = the "Until:" field). `range` is dead — see *Decisions*.
The tooltips name the fields by their localized labels (Od/Do, Von/Bis, De/Jusqu’à).

| en-US | pl-PL | de-DE | fr-FR | |
|---|---|---|---|---|
| Set the from value | Ustaw wartość Od | Wert für Von festlegen | Définir la valeur De | ⚠ |
| Set the to value | Ustaw wartość Do | Wert für Bis festlegen | Définir la valeur Jusqu’à | ⚠ |

⚠ The en-US source interpolates the raw `fieldName` ("Set the **from** value"), which is
awkward; the de/fr renderings inherit that. **Native review requested** — especially fr
*Définir la valeur De / Jusqu’à* (a field name used as a noun reads oddly) and de
*Wert für Von/Bis festlegen*.

### ViewHeader.tsx:265 / :279 / :282 — `typeText` = `view.type` ∈ {search, dashboard} ✅ (3 keys live, 3 reused)

**Decision 1 = Option B (per-type keys).** The raw `typeText` interpolation is replaced by
a per-type key selection (`isDashboard = view?.type === 'DASHBOARD'`), so each locale
bakes in the article and gender a single `{type}` injection cannot produce. The catalog
already anticipated this design — `Save search` / `Save dashboard` / `Editing saved search`
existed fully translated (fr with articles), so those are **reused**; only the dashboard
counterparts and the metadata tooltip are new.

New keys (3):

| en-US | pl-PL | de-DE | fr-FR | |
|---|---|---|---|---|
| Editing saved dashboard | Edycja zapisanego panelu | Gespeichertes Dashboard bearbeiten | Modification du tableau de bord enregistré | |
| Edit search {title} metadata | Edytuj metadane wyszukiwania {title} | Metadaten der Suche {title} bearbeiten | Modifier les métadonnées de la recherche {title} | |
| Edit dashboard {title} metadata | Edytuj metadane panelu {title} | Metadaten des Dashboards {title} bearbeiten | Modifier les métadonnées du tableau de bord {title} | |

Reused existing keys (already translated, incl. fr articles): `Save search`,
`Save dashboard`, `Editing saved search`.

The `{title}` placeholder carries the view's name (user data). The en-US source
("Edit search Foo metadata") is a little awkward but kept as-is (source cleanup is
Decision 3, deferred). de/pl/fr reuse the established search/dashboard terms
(GLOSSARY §2), so these are grammatical and low-risk.

### QueryValidationDisplay.tsx:229 — `validationTitle()` ∈ {warning, information, error explanation} ✅ (3 keys live)

**Decision 1 = Option B (per-state keys).** `validationTitle()` now returns a fully
translated per-state string; the `Toggle validation ${…}` wrapper is gone.

| en-US | pl-PL | de-DE | fr-FR | |
|---|---|---|---|---|
| Toggle validation warning | Przełącz ostrzeżenie walidacji | Validierungswarnung umschalten | Basculer l’avertissement de validation | ⚠ |
| Toggle validation information | Przełącz informację walidacji | Validierungsinformation umschalten | Basculer l’information de validation | ⚠ |
| Toggle validation error explanation | Przełącz wyjaśnienie błędu walidacji | Validierungsfehlererklärung umschalten | Basculer l’explication de l’erreur de validation | ⚠ |

⚠ The de renderings use the *… umschalten* compound pattern (matching the
*Ereignisaktionen umschalten* precedent), but *Validierungsinformation* and
*Validierungsfehlererklärung* are heavy — **native review requested**. pl
*informację walidacji* is likewise a little literal. Note: "error explanation" is a
noun phrase among two state words (Decision 3 flags this; deferred — source kept).

### RestrictedAccessTooltip.tsx:34 — `capabilityName` / `entityName` ✅ (11 keys live: 10 per-type + 1 fallback)

**Decision 2 = 2B (per-type keys) + generic fallback**; `capabilityName` kept (maintainer:
"maybe there will be others"). The raw template
`You don't have permissions to ${capabilityName} this ${entityName}.` becomes a
`VIEWABLE_ENTITY_KEYS` map (entity type → en-US sentence key) for the only capability
wired up today (`view`) × the 10 known shareable-entity types, plus a generic
`{capability}`/`{entity}` fallback for unknown capabilities or backend types. The
`capabilityName` prop stays; unknown verbs/entities degrade to the generic template
(today's behavior).

The map is read as `translate(VIEWABLE_ENTITY_KEYS[entityName])`, so the **variable-id
gate validates every value against the catalog** — which surfaced and fixed a detector
bug: `extractStringLiterals` matched the apostrophe inside a double-quoted `"…don't…"`
as a single-quote delimiter, pairing it with the next entry's apostrophe and reporting
garbage as a missing id. It is now quote-aware (single pass). See HISTORY.

| en-US | pl-PL | de-DE | fr-FR | |
|---|---|---|---|---|
| You don't have permissions to view this stream. | Nie masz uprawnień, aby wyświetlić ten strumień. | Sie haben keine Berechtigungen, um diesen Stream anzuzeigen. | Vous n’avez pas les permissions pour afficher ce flux. | |
| You don't have permissions to view this dashboard. | Nie masz uprawnień, aby wyświetlić ten panel. | Sie haben keine Berechtigungen, um dieses Dashboard anzuzeigen. | Vous n’avez pas les permissions pour afficher ce tableau de bord. | |
| You don't have permissions to view this saved search. | Nie masz uprawnień, aby wyświetlić to zapisane wyszukiwanie. | Sie haben keine Berechtigungen, um diese gespeicherte Suche anzuzeigen. | Vous n’avez pas les permissions pour afficher cette recherche enregistrée. | |
| You don't have permissions to view this search filter. | Nie masz uprawnień, aby wyświetlić ten filtr wyszukiwania. | Sie haben keine Berechtigungen, um diesen Suchfilter anzuzeigen. | Vous n’avez pas les permissions pour afficher ce filtre de recherche. | |
| You don't have permissions to view this event definition. | Nie masz uprawnień, aby wyświetlić tę definicję zdarzenia. | Sie haben keine Berechtigungen, um diese Ereignisdefinition anzuzeigen. | Vous n’avez pas les permissions pour afficher cette définition d’événement. | |
| You don't have permissions to view this event procedure. | Nie masz uprawnień, aby wyświetlić tę procedurę zdarzenia. | Sie haben keine Berechtigungen, um diese Ereignis-Prozedur anzuzeigen. | Vous n’avez pas les permissions pour afficher cette procédure d’événement. | |
| You don't have permissions to view this notification. | Nie masz uprawnień, aby wyświetlić to powiadomienie. | Sie haben keine Berechtigungen, um diese Benachrichtigung anzuzeigen. | Vous n’avez pas les permissions pour afficher cette notification. | |
| You don't have permissions to view this report. | Nie masz uprawnień, aby wyświetlić ten raport. | Sie haben keine Berechtigungen, um diesen Bericht anzuzeigen. | Vous n’avez pas les permissions pour afficher ce rapport. | |
| You don't have permissions to view this sigma rule. | Nie masz uprawnień, aby wyświetlić tę regułę Sigma. | Sie haben keine Berechtigungen, um diese Sigma-Regel anzuzeigen. | Vous n’avez pas les permissions pour afficher cette règle Sigma. | ✅ ratified |
| You don't have permissions to view this user. | Nie masz uprawnień, aby wyświetlić ten użytkownik. | Sie haben keine Berechtigungen, um diesen Benutzer anzuzeigen. | Vous n’avez pas les permissions pour afficher cet utilisateur. | |
| You don't have permissions to {capability} this {entity}. | Nie masz uprawnień do {capability} dla {entity}. | Sie haben keine Berechtigungen für {capability} auf {entity}. | Vous n’avez pas les permissions pour {capability} {entity}. | ⚠ fallback |

**sigma rule** (de *Sigma-Regel*, pl *reguła Sigma*, fr *règle Sigma*) — term ✅ **ratified
2026-12-25** (maintainer table) and promoted to GLOSSARY §2; it matched the translation
already shipped, so no catalog change. The sentence frames + generic fallback remain
provisional: they follow the house precedents (pages.json) — de *… Berechtigungen, um diese
X anzuzeigen*, pl *Nie masz uprawnień, aby wyświetlić ten X*, fr *Vous n'avez pas les
permissions pour afficher ce X* — and the fallback is deliberately verb-agnostic (it holds
raw English injections for unknown values). **Native review requested** for the frames.

### AbsoluteTimeInput.tsx:252 / :255 / :258 / :274 / :283 / :293 — `range` ∈ {from, to} ✅ (6 keys live)

**Decision 3 = drop the `label` suffix** (maintainer: "'label' is strictly some
leftovers") **+ Decision 4 = fold in `:274` and extend the Option-B precedent** to
per-side keys. The six raw templates (`${range} hours label` … `${range} seconds`,
plus the unflagged singular `${range} hour` at `:274`) become a `fieldTitles` map of
six per-side keys selected by `range === 'to' ? … : …`. Labels and inputs now share
one key per (unit × side), which also fixes the singular/plural inconsistency
("hour" vs "minutes"). The `label`-suffixed tooltips described themselves ("from
hours **label**") — leftover dev text, gone.

| en-US | pl-PL | de-DE | fr-FR | |
|---|---|---|---|---|
| Hours (from) | Godziny (od) | Stunden (von) | Heures (début) | ⚠ |
| Minutes (from) | Minuty (od) | Minuten (von) | Minutes (début) | ⚠ |
| Seconds (from) | Sekundy (od) | Sekunden (von) | Secondes (début) | ⚠ |
| Hours (to) | Godziny (do) | Stunden (bis) | Heures (fin) | ⚠ |
| Minutes (to) | Minuty (do) | Minuten (bis) | Minutes (fin) | ⚠ |
| Seconds (to) | Sekundy (do) | Sekunden (bis) | Secondes (fin) | ⚠ |

Terms follow the established field labels (Od/Do, Von/Bis — GLOSSARY §2 and the
RelativeRangeValueInput precedent); fr uses *début*/*fin* rather than *de*/*à*
because "Heures (à)" reads poorly and the sibling *From/To timestamp* keys already
use *de début*/*de fin*. ⚠ provisional — native review requested (especially fr).

The input `title`s double as accessible names (no `aria-label`), so the test queries
in `AbsoluteTimeInput.test.tsx` and `AbsoluteCalendar.test.tsx` were updated from
`/from hour/i` to `/hours \(from\)/i` (and the `to` equivalents) in the same commit.

## Decisions log

- **2026-12-25 — `range` is dead.** RelativeRangeValueInput's `fieldName` union includes
  `range`, but no caller passes it (TabRelativeTimeRange uses `from`/`to` only). Skipped;
  not translated. (Maintainer: "do as you proposed.")
- **2026-12-25 — from/to reuse the field labels.** The tooltips name the fields by their
  localized labels (Od/Do, Von/Bis, De/Jusqu’à), not by translating "from"/"to" as
  prepositions.
- **2026-12-25 — Decision 1 = Option B (per-type keys).** For ViewHeader's `typeText` and
  QueryValidationDisplay's `validationTitle`, the maintainer chose per-type / per-state
  keys over a single interpolated `{type}` key. Rationale: zero article-less French
  (Option A's only casualty), at ~2× the keys. Implemented; the catalog's pre-existing
  `Save search` / `Save dashboard` / `Editing saved search` keys confirm B was the
  intended design. Detector 17 → 13.
- **2026-12-25 — Decision 2 = 2B (per-type keys) + generic fallback.** RestrictedAccessTooltip
  keeps its `capabilityName` prop (future capabilities); the 10 known shareable-entity types ×
  the `view` capability get per-type sentence keys, unknown capabilities/backend types fall
  through to a generic `{capability}`/`{entity}` template. Implemented; detector 13 → 12. Also
  fixed the `variableIds.js` `extractStringLiterals` apostrophe bug this exposed.
- **2026-12-25 — Decision 3 (part) = drop the `label` suffix.** Maintainer: "'label' is
  strictly some leftovers." The six AbsoluteTimeInput tooltips lose the suffix; en-US keys
  became `Hours (from)` / `Minutes (from)` / `Seconds (from)` / `Hours (to)` / … The
  `error explanation` half of Decision 3 (the shipped `Toggle validation error explanation`
  key) remains deferred — renaming it would churn 5 locales + 1 call site for cosmetics.
- **2026-12-25 — Decision 4 = fold in `:274`, per-side keys.** The unflagged `${range} hour`
  at `:274` joined the batch; the Option-B precedent extends to AbsoluteTimeInput (6 keys ×
  5 locales, `search.json`). Implemented; detector 12 → 7 — **R2 empty**, `--strict` CI
  promotion unblocked.

## Native review queue

- [ ] RelativeRangeValueInput — "Set the from value" / "Set the to value" (de/fr ⚠ provisional).
- [ ] ViewHeader — "Edit search/dashboard {title} metadata" (de/fr inherit the awkward
      en-US word order; low-risk — reuses GLOSSARY §2 terms).
- [ ] QueryValidationDisplay — "Toggle validation warning/information/error explanation"
      (de compounds ⚠, pl *informację walidacji* ⚠).
- [x] RestrictedAccessTooltip — **sigma rule** term ✅ ratified 2026-12-25 (de *Sigma-Regel*
      / pl *reguła Sigma* / fr *règle Sigma*); promoted to GLOSSARY §2.
- [ ] RestrictedAccessTooltip — the 10 "view this …" sentences + the generic fallback frames
      (provisional; follow the pages.json precedents).
- [ ] AbsoluteTimeInput — "Hours/Minutes/Seconds (from|to)" ×6 (de/pl follow the ratified
      Von/Bis + Od/Do terms; fr *début*/*fin* ⚠ provisional — native review requested).

> Related, not Batch B: `collectors.json:202` (de/pl/fr ⚠ provisional) is a separate
> backlog fix — also needs native review (tracked in HISTORY).

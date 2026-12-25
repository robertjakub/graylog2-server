# Batch B worksheet — runtime-interpolation strings — FILL IN

Companion to `REVIEW-{loc}.md` and `GLOSSARY-table.md` (the term SoT). Tracks the
**Batch B** detector findings — raw-English *runtime interpolations* in `title` /
`label` / `aria-label` props, where an injected value (an enum member, a field name,
a capability verb) renders in English inside an otherwise-translatable string.
Translations marked **⚠ provisional** need a native speaker's sign-off: tick the
review queue at the bottom when done, or edit the catalogs directly. The catalog
gates verify whatever you change.

Batch B was 11 findings; **1 done** (RelativeRangeValueInput), **10 pending** structural
decisions. Detector total is now 17 (7 non-prose R1 + these 10).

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

## Pending — blocked on structural decisions

### ViewHeader.tsx:265 / :279 / :282 — `typeText` = `view.type` ∈ {search, dashboard} ⏳

`Edit ${typeText} ${view.title} metadata` · `Editing saved ${typeText}` · `Save ${typeText}`

Terms exist (GLOSSARY §2): search → de *Suche* / pl *wyszukiwanie* / fr *recherche*;
dashboard → de *Dashboard* / pl *panel* / fr *tableau de bord*. Blocked on **Decision 1**
(mapping helper): de is verb-final (*Suche speichern*), pl needs genitive, fr needs
articles — a raw `{typeText}` injection is ungrammatical.

### AbsoluteTimeInput.tsx:252 / :255 / :258 / :283 / :293 — `range` ∈ {from, to} ⏳

`${range} hours label` · `${range} minutes label` · `${range} seconds label` ·
`${range} minutes` · `${range} seconds` (plus the unflagged `${range} hour` at :274).

Blocked on **Decision 3** (source cleanup: the literal `label` suffix — "from hours
**label**" — looks like leftover dev text) + **Decision 1** (mapping from/to). Terms:
from/to → pl *od* / *do*, de *von* / *bis*, fr *de* / *à* (time-range sense).

### QueryValidationDisplay.tsx:229 — `validationTitle()` ∈ {warning, information, error explanation} ⏳

`Toggle validation ${validationTitle()}`

Blocked on **Decision 1** (mapping) + **Decision 3** ("error explanation" is a noun
phrase among two state words — inconsistent). Terms: warning → pl *ostrzeżenie* /
de *Warnung* / fr *avertissement*; information → pl *informacja* / de *Information* /
fr *information*.

### RestrictedAccessTooltip.tsx:34 — `capabilityName` = "view", `entityName` = noun ⏳

`You don't have permissions to ${capabilityName} this ${entityName}.`

Blocked on **Decision 2** (restructure): the verb **form** and the demonstrative
**gender** must agree with the entity — de *dieses/diesen/diese … anzuzeigen*,
pl *tego/tej/to …*, fr *ce/cet/cette …*. No injection can produce these.

## Decisions log

- **2026-12-25 — `range` is dead.** RelativeRangeValueInput's `fieldName` union includes
  `range`, but no caller passes it (TabRelativeTimeRange uses `from`/`to` only). Skipped;
  not translated. (Maintainer: "do as you proposed.")
- **2026-12-25 — from/to reuse the field labels.** The tooltips name the fields by their
  localized labels (Od/Do, Von/Bis, De/Jusqu’à), not by translating "from"/"to" as
  prepositions.
- **Pending — the 4 structural calls:** (1) mapping helpers for `typeText` / `fieldName` /
  `validationTitle`; (2) RestrictedAccessTooltip restructure; (3) en-US source cleanup
  (`label` suffix, `error explanation`); (4) anything else (e.g. AbsoluteTimeInput:274).

## Native review queue

- [ ] RelativeRangeValueInput — "Set the from value" / "Set the to value" (de/fr ⚠ provisional).
- [ ] *(the pending Batch B strings, once implemented and translated)*

> Related, not Batch B: `collectors.json:202` (de/pl/fr ⚠ provisional) is a separate
> backlog fix — also needs native review (tracked in HISTORY).

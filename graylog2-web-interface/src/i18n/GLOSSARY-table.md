# GLOSSARY-table.md — translation terminology (source of truth)

> **What this is.** The authoritative, at-a-glance lookup of per-locale translation
> terminology. For any English source term it says: which translation each locale
> uses, which traditional forms to avoid, and the decision status. Seeded from the
> maintainer's blacklist→blocklist terminology table (2026-12-25).
>
> **How it fits.** This file is the *lookup table*. Prose style rules, morphology,
> and the full rationale for each decision live in `GLOSSARY.md`; reviewer sign-off
> worksheets in `REVIEW-*-worksheet.md`; the change journal in `HISTORY.md`. When
> this table and `GLOSSARY.md` ever disagree, the most recent dated decision wins —
> record it in `GLOSSARY.md` §6 and update both.
>
> **Status legend.** ✅ decided (the catalog uses it) · ⚠️ avoid (traditional or
> legacy — do not introduce) · 🔒 identity (kept in English, never translated) ·
> ❓ open (pending a decision).
>
> Last verified against the catalogs: 2026-12-25.

## 1. Inclusive-language terminology (allowlist / blocklist family)

The en-US source uses **allowlist** and **blocklist** — the inclusive-language
successors of *whitelist* and *blacklist*. **denylist** is treated as a synonym of
*blocklist* and takes the same translations.

### 1.1 Which term to use (lookup)

| English (source) | de-DE | pl-PL | fr-FR | Status |
|---|---|---|---|---|
| **allowlist** | Positivliste | lista dozwolonych | liste d’autorisation | ✅ decided 2026-12-25 |
| **blocklist** | Blocklist | lista blokowanych | liste de blocage | ✅ decided 2026-12-25 |
| **denylist** *(synonym of blocklist)* | Blocklist | lista blokowanych | liste de blocage | ✅ use the blocklist row |

### 1.2 Traditional forms — avoid

These do **not** appear in the catalog (verified 2026-12-25); they are listed so a
reviewer can flag them on sight. Use the modern term instead.

| Language | traditional *blacklist* | traditional *whitelist* | use instead |
|---|---|---|---|
| pl-PL | czarna lista, blacklista | biała lista | lista blokowanych / lista dozwolonych |
| de-DE | schwarze Liste, Blacklist | weiße Liste, Whitelist | Blocklist / Positivliste |
| fr-FR | liste noire, blacklist | liste blanche, whitelist | liste de blocage / liste d’autorisation |

### 1.3 Declensions & forms

- **pl `lista dozwolonych`** — `listy dozwolonych` (gen.), `listę dozwolonych` (acc.),
  `liście dozwolonych` (loc.); adjective `dozwolone`/`dozwolonych` for "allowed X"
  (`Dozwolone adresy URL`).
- **pl `lista blokowanych`** — `listy`/`listę blokowanych`; symmetric with
  `lista dozwolonych`.
- **de `Positivliste`** — `URL-Positivliste`, `Positivlisten-URLs`,
  `Konfiguration der Positivliste`. **`Blocklist`** (loanword) inflects
  `Blocklisten-Typ`, `Blockliste`.
- **fr `liste d’autorisation`** (typographic apostrophe U+2019), plural
  `listes d’autorisation`; **`liste de blocage`**, plural `listes de blocage`.

### 1.4 The de asymmetry — ❓ open

`allowlist` is **Positivliste** (native), but `blocklist` is **Blocklist** (loanword,
per the maintainer's terminology table). The symmetric native pair would be
**Positivliste / Negativliste**. *Negativliste* is the leading alternative if symmetry
is preferred; until decided, de keeps *Blocklist*.

### 1.5 Technical contexts (DNSBL / RBL)

Proper names of DNSBL/RBL-style services keep their traditional naming (e.g. pl
*czarna lista IP* on an RBL, *domena na RBL*). No DNSBL/RBL strings exist in the
catalog today; the UI references the abuse.ch feed as "blocklist", so the modern term
applies throughout.

## 2. Core entities & all other terms

The consolidated core-entity lookup (Message, Event, Stream, Input, Dashboard,
Collector Source, …) lives in **`GLOSSARY.md` §2.1** and is not duplicated here.
Standing decisions and their full rationale are in **`GLOSSARY.md` §6**.

## 3. Adding or changing a term

1. Add or update the row in the relevant family table above (or add a new family
   section following the shape of §1).
2. Set the status; for a new decision, record the rationale in `GLOSSARY.md` §6 and a
   `HISTORY.md` entry.
3. Migrate the catalogs, re-derive en-GB if en-US changed, and run the i18n gates
   (`yarn i18n:gates`, then the full `yarn jest`).
4. Update the reviewer worksheets for any locale whose term changed.

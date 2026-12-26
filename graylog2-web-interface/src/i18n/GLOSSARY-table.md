# GLOSSARY-table.md — translation terminology (source of truth)

> **What this is.** The single source of truth for per-locale translation terminology.
> Every term family in one place: which translation each locale uses, the policy
> (translate / keep / fixed), traditional forms to avoid, and the decision status.
>
> **How it fits.** This file is the authoritative *lookup*. Prose style rules,
> morphology, and the full rationale for each decision live in `GLOSSARY.md`
> (§1 style, §3 morphology, §6 decisions); reviewer sign-off worksheets in
> `REVIEW-*-worksheet.md`; the change journal in `HISTORY.md`. When this table and
> `GLOSSARY.md` ever disagree, the most recent dated decision here wins — record it
> in `GLOSSARY.md` §6 and update both.
>
> **Policy codes** (used in §2): **T** translate · **K** keep English (loanword) ·
> **F** fixed name (never translate). **⚠N** points at the numbered decision in
> `GLOSSARY.md` §6.
>
> **Status codes** (used in §1): ✅ decided · ⚠️ avoid (traditional/legacy) ·
> 🔒 identity (kept in English, never translated) · ❓ open (pending a decision).
>
> Last verified against the catalogs: 2026-12-26.

## 1. Inclusive-language terminology (allowlist / blocklist family)

The en-US source uses **allowlist** and **blocklist** — the inclusive-language
successors of *whitelist* and *blacklist*. **denylist** is treated as a synonym of
*blocklist* and takes the same translations.

### 1.1 Which term to use (lookup)

| English (source) | de-DE | pl-PL | fr-FR | Status |
|---|---|---|---|---|
| **allowlist** | Positivliste | lista dozwolonych | liste d’autorisation | ✅ decided 2026-12-25 |
| **blocklist** | Blockliste | lista blokowanych | liste de blocage | ✅ decided 2026-12-25 |
| **denylist** *(synonym of blocklist)* | Blockliste | lista blokowanych | liste de blocage | ✅ use the blocklist row |

### 1.2 Traditional forms — avoid

These do **not** appear in the catalog (verified 2026-12-25); they are listed so a
reviewer can flag them on sight. Use the modern term instead.

| Language | traditional *blacklist* | traditional *whitelist* | use instead |
|---|---|---|---|
| pl-PL | czarna lista, blacklista | biała lista | lista blokowanych / lista dozwolonych |
| de-DE | schwarze Liste, Blacklist | weiße Liste, Whitelist | Blockliste / Positivliste |
| fr-FR | liste noire, blacklist | liste blanche, whitelist | liste de blocage / liste d’autorisation |

### 1.3 Declensions & forms

- **pl `lista dozwolonych`** — `listy dozwolonych` (gen.), `listę dozwolonych` (acc.),
  `liście dozwolonych` (loc.); adjective `dozwolone`/`dozwolonych` for "allowed X"
  (`Dozwolone adresy URL`).
- **pl `lista blokowanych`** — `listy`/`listę blokowanych`; symmetric with
  `lista dozwolonych`.
- **de `Positivliste`** — `URL-Positivliste`, `Positivlisten-URLs`,
  `Konfiguration der Positivliste`. **`Blockliste`** (German compound, Block + Liste)
  inflects `der Blockliste` (gen.), `Blocklisten-Typ` (compound).
- **fr `liste d’autorisation`** (typographic apostrophe U+2019), plural
  `listes d’autorisation`; **`liste de blocage`**, plural `listes de blocage`.

### 1.4 The de blocklist term — ✅ decided 2026-12-25: **Blockliste**

`allowlist` = **Positivliste**; `blocklist` = **Blockliste** — a German compound
(Block + Liste), structurally parallel to *Positivliste* / *Negativliste* /
*Sperrliste* and to the catalog's existing *Blocklisten-Typ*. The symmetric-native
alternative *Negativliste* was considered; the maintainer chose *Blockliste*. All de
values are normalized to *Blockliste* (the bare *Blocklist* stragglers fixed).

### 1.5 Technical contexts (DNSBL / RBL)

Proper names of DNSBL/RBL-style services keep their traditional naming (e.g. pl
*czarna lista IP* on an RBL, *domena na RBL*). No DNSBL/RBL strings exist in the
catalog today; the UI references the abuse.ch feed as "blocklist", so the modern term
applies throughout.

## 2. Core entities

One row per concept; policy codes **T / K / F** (see legend). ⚠N → `GLOSSARY.md` §6.
Counts were dropped: the 2026-12-23 scan figures are in `HISTORY.md` and predate
later migrations.

| EN | de-DE | pl-PL | fr-FR | Policy & decisions |
|---|---|---|---|---|
| Message | Nachricht **T** | wiadomość **T** | message **T** | |
| Event | Ereignis **T** | zdarzenie **T** | événement **T** | |
| Notification | Benachrichtigung **T** | powiadomienie **T** | notification **T** | |
| Stream | Stream **K** | strumień/strumienia **T** | **flux** **T** — invariant: un flux / des flux | DE keeps the loanword; PL never "streamu" |
| Input | Input **K** | źródło/źródła **T** — ⚠6; collector-ingest `input*` stays EN; adjectival `dane wejściowe` stays | **entrée** **T** — an fr « source » would collide with the Collector-Source field, so fr uses the entrée/sortie pair | ⚠6 overrode the earlier `wejście`; Output pair stays asymmetric |
| Collector Source | Source **K** | **źródło kolekcji** on bare labels; short *źródło* in fleet/Collectors context — ⚠7; message-field source keeps *Pole źródłowe* / *Źródło wartości* | **source** **K** — fr resolves the Input collision by naming Input *entrée* | |
| Output | Output **K** ("Ausgabe" once — outlier) | wyjście/wyjścia **T** | **sortie** **T** | |
| Node (generic) | Knoten **T** — ⚠4; `Node` only inside the fixed name `Data Node`/`Data-Node` | węzeł/węzła/węzłów **T** | **nœud** **T** | |
| Data Node | Data Node **F** | Data Node **F** | Data Node **F** | fixed; DE compounds hyphenate |
| Dashboard | Dashboard **K** | panel/panelu/panele/paneli **T** — ⚠1 | **tableau de bord** **T** | |
| Rule | Regel **T** | reguła/reguł **T** | règle **T** | |
| Role | Rolle **T** | rola/rolę/ról **T** | rôle **T** | |
| Report | Bericht **T** | raport **T** | rapport **T** | rare |
| Widget | Widget **K** | widżet/widżety **T** | widget **K** | per-language asymmetry intentional |
| Extractor | Extractor **K** — ⚠5 (catalog-dominant 29:18) | ekstraktor/ekstraktory **T** | **extracteur** **T** | DE orthography would prefer `Extraktor`; overruled by the tie-break |
| Index Set | Index-Set **K** (hyphenated) | zestaw indeksów **T** | **jeu d’index** **T** — ⚠8 | |
| Event Definition | Ereignisdefinition **T** | definicja zdarzenia **T** | définition d’événement **T** | |
| Lookup Table | Lookup-Tabelle(n) **K** (hyphenated) | tabela wyszukiwania **T** — ⚠2 | **table de lookup** **T** — ⚠8 | PL distinct from *zapisane wyszukiwania* (saved searches) |
| Fleet | Flotte **T** | flota/flot **T** | **flotte** **T** | |
| Collection | Collections (feature) **K** | Collections (feature) **K** / kolekcja (prose) **T** — ⚠3 | Collections (feature) **K** | |
| Alert | Alarm/Alarme **T**; syslog severities and the `Alerts & Events` page name stay EN | alert **K** | **alerte** **T** | per-language asymmetry intentional |
| Investigation | Investigation **K** | investigation **K** | Investigation **K** | |
| Asset | Asset **K** | Asset **K** | Asset **K** | no occurrences yet |
| Search Cluster | Cluster durchsuchen **T** (label) | Szukaj w klastrze **T** (label) | cluster de recherche **T** | de/pl catalog values are verb-form labels |
| Throughput | Durchsatz **T** | Przepustowość **T** | débit **T** | |
| Rule Builder | Regel-Builder **K** | Kreator reguł **T** | éditeur de règles **T** | |
| Sigma Rule | Sigma-Regel **T** | reguła Sigma **T** | règle Sigma **T** | Sigma is a proper noun (kept in all locales); the common noun is translated. Feminine: de *die Sigma-Regel*, fr *une règle Sigma*; pl also accepts the *Sigma rule* loanword. Ratified by maintainer 2026-12-25 |
| Scratchpad | Scratchpad **K** | Scratchpad **K** | Scratchpad **K** | feature term, kept English in every locale. fr *Bloc-notes* is a 2-key outlier (the standalone `Scratchpad` key + the clear-out message) — catalog-dominant 6:2 keeps *Scratchpad*; the stragglers are flagged for normalization (veto-able), not silently resolved |

## 3. Kept English loanwords (inflection test)

A term belongs here — *kept English but inflected* — if some locale actually inflects
it; if none does, it is a fixed name in §4. The dividing line is **inflection**,
measured across all locales on 2026-12-23 (measurements in `HISTORY.md`).

| term | de-DE | pl-PL | fr-FR | notes |
|---|---|---|---|---|
| Pipeline | **K** invariant | **K**, vowel-final apostrophe exception (`GLOSSARY.md` §3.1) | **K** invariant, `-s` plural | generic technical term |
| Cache | **K** invariant | **K** invariant | **K** invariant | generic technical term, never inflected; kept here despite the test |
| Extractor | **K**, inflected *Extractoren* | **T** *ekstraktor* | **T** *extracteur* | DE is the only inflecting locale |

**Collector, Sidecar and Forwarder are §4 fixed names** (⚠11 / maintainer "C1"), not
loanwords here: de-DE and fr-FR never decline them and pl-PL was normalized to match.
`Enterprise`, `Content Pack` and `Security` likewise moved to §4 (⚠10).

## 4. Fixed names — never translate

Invariant in every locale:

Graylog · Enterprise · Data Lake · Data Node · **Default Stream** (yes — even though
"stream" → strumień in PL, the built-in stream's name stays English) · Input Profile ·
MITRE ATT&CK · Sigma · Illuminate · Watchlist · Detection Chain · Data Tiering ·
Content Hub · **Content Pack** · **Security** (scoped — see below) · **Collector** ·
**Sidecar** · **Forwarder** (⚠11: invariant product names in every locale).

Polish prose reads worse for it — *"Wybierz flotę dla tego Collector"* — but that is
the cost of matching the brand, and it is what the other locales already do.

**What "never translate" does and does not forbid.** It forbids translating the name
and forbids *locale-specific* inflection — but the ordinary English `-s` plural is
fine: `Data Node` appears as "Data Nodes" in de/pl/fr values.

**Why Pipeline and Cache are NOT here:** they are generic technical terms, not product
names; §4 is for proper nouns — one specific thing. The inflection test identifies
candidates; the "is it a product name?" question still decides (⚠10).

**`Security` is scoped, not blanket** — confirmed by the maintainer on 2026-12-23:
*Graylog Security* is the product; the ordinary word is translated.

- "Graylog Security" stays verbatim.
- Generic prose translates: "security reasons" → *Sicherheitsgründen* (de),
  *ze względu na bezpieczeństwo* (pl), *raisons de sécurité* (fr).
- A bare **`Security`** label translates too: *Sicherheit* / *Bezpieczeństwo* /
  *Sécurité* — it is the generic sense and does not join the fixed list.

## 5. Never-translate tokens (data, not prose)

Search syntax & query tokens (`status:failing`, `last_seen:<=…`), field names,
enum/config values (`basic_auth`, `api_secret`, `lookup_table_name`), metric names,
the keyword `mermaid`, shell commands. These appear unchanged inside pl/de/fr values —
that is correct, not a leak.

**Consolidated test** (from `GLOSSARY.md` §4): is it something the user types, or
something the product is called? Both stay English.

## 6. Technical & infrastructure terms

Infrastructural vocabulary used across the cluster / node-status UI — recorded here so
the aria-labels and toasts that wrap them stay consistent. (Not core entities; see §2.)

| EN (source) | de-DE | pl-PL | fr-FR | Notes |
|---|---|---|---|---|
| load balancer | Load Balancer | load balancer | Répartiteur de charge | de/pl keep the English loanword (pl: professional-IT convention); fr native. Process noun *load balancing* → pl *równoważenie obciążenia* (not yet in the catalog). Message key `Load balancer {status}` |
| message processing | Nachrichtenverarbeitung | przetwarzanie wiadomości | traitement des messages | pl follows §2 Message → *wiadomość*. Message key `Message processing {status}` |

**Node-status enum values are identity (🔒), decided 2026-12-25.** The displayed values
stay English and untranslated inside the translated wrapper: `LOAD_BALANCER_STATUS` =
`ALIVE` / `DEAD` / `THROTTLED` (backend enum) and the message-processing badge
`ENABLED` / `DISABLED`. They are technical status values, not prose (like `Debug` / `OK`).

**Catalog stragglers — RESOLVED 2026-12-25:**

- *load balancer*: the bare `Load balancer` key (common.json) normalized to the English
  loanword *Load balancer*; collectors.json:202 was untranslated in de/pl/fr and is now
  translated (provisional — the source's colon clause is ambiguous, flagged for review).
- *message processing* / *processing*: the pl stragglers normalized to *przetwarzanie
  wiadomości* / *przetwarzanie* — Pause/Resume/Stop message processing (server.json), the
  node-status confirm + the migration *data processing* / *stop processing* warnings
  (datanode.json), and *processing pipelines* (inputs-outputs.json). Feature/page names
  (*Failure Processing*, *Processing and Indexing Failures*) stay English. Also fixed the
  en-US source typo `changed do` → `changed to` (key renamed across locales + the
  `system-load-balancer.ts` call site).

## 7. Adding or changing a term

1. Pick the per-language policy (**T / K / F**) for **all four locales** and add or
   update the row in the relevant family table above (or add a new family section
   following the shape of §1/§2).
2. If some locale would inflect the kept English form, add it to §3; if it is a product
   name, add it to §4. If contested, record the decision in `GLOSSARY.md` §6 rather
   than deciding silently.
3. Migrate the catalogs, re-derive en-GB if en-US changed, and run the i18n gates
   (`yarn i18n:gates`, then the full `yarn jest`).
4. Update the reviewer worksheets for any locale whose term changed, and a `HISTORY.md`
   entry.

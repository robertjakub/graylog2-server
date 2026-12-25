# GLOSSARY — terminology, style & rules

Scope: the four Tier-1 locales — **en-US** (source), **de-DE**, **pl-PL**,
**fr-FR**. Every terminology row and every style/morphology section treats all
four as first-class: one consolidated table, parallel per-locale subsections.
Companion to `README.md` (mechanics), `STATUS.md` (state & gates), `IDEAs.md`
(project decisions); resolved history lives in `HISTORY.md`.

**Tie-break principle (maintainer rule):** terminology follows the *dominant usage of the
catalog*. Where a proposal bullet and catalog usage disagree, catalog usage is codified
provisionally and the conflict is flagged in §6 for veto — never silently resolved.

Policy legend: **T** = translate · **K** = keep English (loanword) · **F** = fixed name,
never translate · **⚠n** = the row was contested and decided by §6 decision *n*.
All decisions in §6 are resolved.

## 1. Style rules

### 1.1 en-US (source strings)

- Message ids **are** the English source string; `en-US` values equal the source.
- American English spelling.
- No HTML entities in keys (`&apos;`, `&quot;`, `&mdash;`, …) — they render literally
  (STATUS.md bug class 10).
- Placeholders use typographic quotes ‘{title}’ — ASCII `'` is an ICU escape character
  and silently breaks interpolation (bug class 11).
- No English morphology baked into code (e.g. appending `d` for past tense) — use whole
  messages or ICU `select` (bug class 7).

### 1.2 de-DE

- Formal **`Sie`** throughout (639 `Sie` vs 12 `du`). Never `du`/`dir` in UI text.
- Buttons & menu items: **infinitive** — `Löschen`, `Speichern`, `Bearbeiten`,
  `Abbrechen`, `Erstellen`.
- Confirmation prompts: `Sind Sie sicher, dass …?` / `Möchten Sie …?`.
- Loanwords inside German compounds are **hyphenated** per orthography: `Index-Set`,
  `Lookup-Tabelle`, `Data-Node-Konfiguration`.
- Numbers and dates follow the locale (moment + `getCurrentLocale()`).

### 1.3 pl-PL

- Address the user directly, second person, wherever English does: `możesz`,
  `chcesz`. No impersonals where English says "you".
- Buttons & menu items: **imperative** — `Utwórz`, `Usuń`, `Zapisz`, `Edytuj`,
  `Anuluj`, `Sprawdź`.
- Yes/no confirmation prompts: the **"Czy na pewno chcesz …?"** family; lighter
  prompts may use "Czy chcesz …?".
- Kept English loanwords take **bare Polish endings**: `collectorów`, `alertów` — not
  apostrophe style (except the vowel-final exception in §3.1).
- Translatable terms are **never** used as loanwords: ✗ `inputy`, ✗ `streamu`,
  ✗ `outputów`, ✗ `extractorach`, ✗ `widgetach` → ✓ `wejścia`, `strumieni`, `wyjścia`,
  `ekstraktory`, `widżety`.
- Polish orthography writes the /ks/ sound as **`ks`**, not `x` — `indeks`,
  `indeksować`, `indeksy`. Loanwords follow the same rule, so the agent noun is
  **`indekser`**, never `indexer*`.
- **`pause` → *wstrzymać*, never the loanword *pauzować*** (`Wstrzymaj strumień`,
  `Wstrzymany`, *Nie udało się wstrzymać strumienia*).
- **Process rule:** before writing a new translation, grep the catalogs for the
  **English source term**, not the target language. `grep -r '"Pause stream"'`
  surfaces every established equivalent in one call.
- Numbers and dates follow the selected locale (`getCurrentLocale()` / moment).

### 1.4 fr-FR

- Formal **vous** throughout (French UI standard; never *tu*).
- Buttons & menu items: **infinitive** — Créer, Supprimer, Enregistrer,
  Modifier, Annuler.
- Confirmation prompts: the « Voulez-vous vraiment … ? » family (no guillemets
  around the whole prompt — matches the de/pl catalog style).
- Guillemets **« … »** with spaces around interpolated values and quoted names
  (replaces the EN '…').
- Apostrophes: always the typographic **'** (U+2019) — also ICU-safe (an
  ASCII `'` is an escape character, bug class 11).
- French spacing before `:` `?` `!` `;` with regular spaces (web convention).
- Ellipsis stays `...` (catalog convention, same as de/pl — not `…`).
- Numbers and dates follow the selected locale (`getCurrentLocale()` / moment).

## 2. Terminology

> **Consolidated source of truth:** every per-locale term now lives in
> **`GLOSSARY-table.md`** — the authoritative lookup (term, policy T/K/F, status,
> traditional forms to avoid). The subsections below are kept as the detailed
> rationale and methodology; where the two disagree, `GLOSSARY-table.md` (with its
> decision dates) wins.

### 2.1 Core entities — consolidated (all four locales)

One row per concept; **T** translate, **K** keep English, **F** fixed name. Decision
references point at §6. Counts were dropped from rows: the 2026-12-23 scan figures
are in `HISTORY.md` and predate later migrations.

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

### 2.2 Kept English loanwords (inflection test)

A term belongs here — *kept English but inflected* — if some locale actually
inflects it; if none does, it is a fixed name in §2.3. The dividing line is
**inflection**, measured across all locales on 2026-12-23 (measurements in
`HISTORY.md`).

| term | de-DE | pl-PL | fr-FR | notes |
|---|---|---|---|---|
| Pipeline | **K** invariant | **K**, vowel-final apostrophe exception (§3.1) | **K** invariant, `-s` plural | generic technical term |
| Cache | **K** invariant | **K** invariant | **K** invariant | generic technical term, never inflected; kept here despite the test |
| Extractor | **K**, inflected *Extractoren* | **T** *ekstraktor* | **T** *extracteur* | DE is the only inflecting locale |

**Collector, Sidecar and Forwarder are §2.3 fixed names** (⚠11 / maintainer "C1"),
not loanwords here: de-DE and fr-FR never decline them and pl-PL was normalized to
match. `Enterprise`, `Content Pack` and `Security` likewise moved to §2.3 (⚠10).

### 2.3 Fixed names — never translate

Graylog · Enterprise · Data Lake · Data Node · **Default Stream** (yes — even though
"stream" → strumień in PL, the built-in stream's name stays English) ·
Input Profile · MITRE ATT&CK · Sigma · Illuminate · Watchlist · Detection Chain ·
Data Tiering · Content Hub · **Content Pack** · **Security** (scoped — see below) ·
**Collector** · **Sidecar** · **Forwarder** (⚠11: invariant product names in every
locale).

**These are invariant in every locale.** Polish prose reads worse for it —
*"Wybierz flotę dla tego Collector"* — but that is the cost of matching the brand,
and it is what the other locales already do. Headings and labels, which are most of
the surface, are unaffected.

**What "never translate" does and does not forbid.** It forbids translating the name
and it forbids *locale-specific* inflection — but the ordinary English `-s` plural is
fine: `Data Node` appears as "Data Nodes" in de/pl/fr values.

**Why Pipeline and Cache are NOT here:** they are generic technical terms, not
product names; §2.3 is for proper nouns — one specific thing. The inflection test
identifies candidates; the "is it a product name?" question still decides (⚠10).

**`Security` is scoped, not blanket** — confirmed by the maintainer on 2026-12-23:
*Graylog Security* is the product; the ordinary word is translated.

- "Graylog Security" stays verbatim.
- Generic prose translates: "security reasons" → *Sicherheitsgründen* (de),
  *ze względu na bezpieczeństwo* (pl), *raisons de sécurité* (fr).
- A bare **`Security`** label translates too: *Sicherheit* / *Bezpieczeństwo* /
  *Sécurité* — it is the generic sense and does not join the fixed list.

### 2.4 Never-translate tokens (data, not prose)

Search syntax & query tokens (`status:failing`, `last_seen:<=…`), field names, enum/config
values (`basic_auth`, `api_secret`, `lookup_table_name`), metric names, the keyword
`mermaid`, shell commands. These appear unchanged inside pl/de/fr values — that is
correct, not a leak.

### 2.5 allowlist / blocklist — per-locale terms (decided 2026-12-25, maintainer)

> **Authoritative lookup table:** `GLOSSARY-table.md` §1 — the allowlist/blocklist
> family, the traditional forms to avoid, declensions, and the open de asymmetry.
> This section keeps the rationale; the table is the at-a-glance source of truth.

The en-US source uses `allowlist` (inclusive-language successor of *whitelist*). Decided
terms — all native, consistent with the project's translate-when-established principle
(cf. Input → *źródło*/*entrée*):

| locale | term | forms & notes |
| --- | --- | --- |
| de-DE | **Positivliste** | `URL-Positivliste`, `Positivlisten-URLs`, `Konfiguration der Positivliste`; the old `Whitelist` forms are gone with this change. Chosen over the `Allowlist` loanword: native, colour-neutral, established `Positivliste`/`Negativliste` pair. |
| pl-PL | **lista dozwolonych** | declines: `listy dozwolonych` (gen.), `listę dozwolonych` (acc.), `liście dozwolonych` (loc.); adjective form `dozwolone`/`dozwolonych` for "allowed X" (`Dozwolone adresy URL`); the `allowlista` loanword is gone with this change. |
| fr-FR | **liste d’autorisation** | plural `listes d’autorisation`; typographic apostrophe (U+2019); adjective form `autorisé`/`autorisées` (`URLs autorisées`); was already the established fr catalog term. |

**blocklist** — the antonym of allowlist, decided the same day from the maintainer's
terminology table (traditional *blacklist* → modern *blocklist/denylist*):

| locale | term | forms & notes |
| --- | --- | --- |
| de-DE | **Blocklist** | loanword kept — the first modern option in the maintainer's table and already the established de term (inflects *Blocklisten-Typ*, *Blockliste*). *Negativliste* would be the symmetric native pair to *Positivliste*; raised as an option, not adopted. |
| pl-PL | **lista blokowanych** | native, symmetric with *lista dozwolonych*; declines `listy`/`listę blokowanych`. Migrated 2026-12-25 from the *blocklista* loanword and the mixed *blokada*/*blokowana* forms. |
| fr-FR | **liste de blocage** | native; already the established fr term in every key — no change needed. |

Technical-context note: proper names of DNSBL/RBL-style services keep their traditional
naming (e.g. *czarna lista IP* on an RBL); the Graylog UI references the abuse.ch feed as
"blocklist", so the modern term applies throughout.

## 3. Morphology & inflection

### 3.1 pl-PL

- Kept loanwords with consonant-final stems: bare Polish endings, no apostrophe —
  `collectorów`, `sidecarów`, `alertów`. **Exception:** vowel-final stems keep the
  apostrophe (`pipeline'u`, `pipeline'y`, `pipeline'ach`, `pipeline'ów`) — bare forms
  are orthographically indefensible; straight quotes were normalized to typographic ’.
- Translatable terms: inflect the Polish word, never the English stem (§1.3).
- Compound terms inflect the head noun; genitive complements stay put
  (`zestaw indeksów` → `z zestawami indeksów`, not "zestawami indeksów").
- **The `{entity}` placeholder family is genitive plural.** `PaginatedEntityTable`
  interpolates one entity name into three sentences — `Search for {entity}`,
  `Fetching {entity} failed`, `No {entity} have been found.` — and Polish needs the
  genitive in all three. The entity-name keys in `server.json` therefore hold genitive
  plural forms: *paneli*, *flot*, *zestawów indeksów*, *strumieni*, *źródeł*.
- **Preposition euphony:** Polish takes **`ze`**, not `z`, before a word opening with
  a consonant cluster whose first element is *z, s, ż, sz, ź, ś* — *źródeł* opens with
  that cluster, so the plural is always **`ze źródeł`**. Check the first two letters
  of the following word, not just the first.
- **Coordinated verbs must not share one object unless they govern the same case.**
  *utworzyć* takes the accusative, *użyć* the genitive, so one shared object form can
  silently break the first verb. Repeat the noun, or pick a case both verbs govern.
  Detector: scan en-US for `^[A-Z][a-z]+ (or|and) [a-z]+ …` and check each target.
- A fragment that ends in a preposition is a latent case-agreement bug in every
  language whose interpolated noun inflects — check the fragment's last word (⚠9).

### 3.2 de-DE

- Loanwords stay **invariant**: English singular and English `-s` plural, no declension.
- Loanwords inside compounds are **hyphenated**: `Index-Set`, `Lookup-Tabelle`,
  `Data-Node-Konfiguration` (§1.2).
- Fixed names (§2.3) are invariant; the ordinary English `-s` plural is allowed.

### 3.3 fr-FR

- Plural categories: **one** (0–1), **many** (≥ 10⁶), **other** — plural messages must
  carry all three branches (verified via `Intl.PluralRules('fr-FR')`).
- Loanwords stay **invariant** and add `-s` in the plural ("des Collectors",
  "des Sidecars") — no hyphenation, no bare endings.
- Fixed names (§2.3) are invariant; the ordinary English `-s` plural is allowed.
- Typographic apostrophe U+2019 everywhere — also the ICU-safe form (§1.4).

### 3.4 en-US (source)

- No English morphology baked into code (appended `d` for past tense, etc.) — whole
  messages or ICU `select` (bug class 7).
- Message ids are the source string; `en-US` values equal the source (§1.1).

## 4. Never-translate list (consolidated)

Brands/products (§2.3) + fixed names (§2.3) + kept loanwords per language (§2.1–2.2) +
data tokens (§2.4). When in doubt: is it something the user types, or something the
product is called? Both stay English.

## 5. Normalization backlog

Moved to `HISTORY.md` (done 2026-12-23). The rules it settled now live in §1–§4
and §6; the historical detail of what was normalized and what was deliberately
kept is in `HISTORY.md`.

## 6. Terminology decisions (standing rules)

1. **Dashboard (PL): `dashboard` vs `panel` — RESOLVED 2026-12-23: `panel`.** The
   maintainer overrode the provisional keep-codification (which had followed catalog
   dominance 53:4 and the prior loanword convention); 56 PL values migrated, including
   ICU plural branches (`one{# panel} few{# panele} many{# paneli}`). DE keeps
   `Dashboard`. Side fixes in the same batch: `Usywanie` → `Używanie` typo (2 values)
   and one "panelu bocznym panelu" stutter avoided in a help text.
2. **Lookup Table (PL): `tabela lookup` vs `tabela wyszukiwania` — RESOLVED 2026-12-23:
   `tabela wyszukiwania`.** The maintainer chose the proposal-bullet form despite zero
   catalog precedent; 79 PL values migrated — the term in all cases *and* the bare
   operation ("wykonać wyszukiwanie", "wynik wyszukiwania", "Testuj wyszukiwanie",
   "Wyszukiwanie CIDR", …). The `{lookupKey}` ICU placeholder is untouched. DE keeps
   `Lookup-Tabelle`. Note: `tabela wyszukiwania` now shares its genitive with
   *zapisane wyszukiwania* (saved searches); context disambiguates.
3. **Collection (PL): `kolekcja` vs keep `Collection` — RESOLVED 2026-12-23: split
   by context.** `collection` is a core entity type (`useEntityTypeTitle`), so the
   feature name stays English (`Udostępnione przez Collections`); generic prose keeps
   `kolekcja` (indexer-failures string). The proposal bullet was right about the
   feature; the catalog lean was right about prose.
4. **Generic Node (DE): `Knoten` vs `Node` — RESOLVED 2026-12-23: `Knoten` for
   generic/prose** (13 values migrated). `Node` survives only inside the fixed name
   `Data Node`/`Data-Node` (§2.3). One rule, easy to lint.
5. **Extractor (DE): `Extractor` vs `Extraktor` — RESOLVED 2026-12-23: `Extractor`**
   (English spelling — catalog-dominant 29:18, consistent with §2.2 kept loanwords and
   the product feature name); 18 `Extraktor` values normalized, Extractor added to
   §2.2. German orthography would prefer `Extraktor` — noted, overruled by the
   catalog-dominant tie-break.
6. **Input (PL): `wejście` → `źródło` — RESOLVED 2026-12-23 (decision B).** The
   maintainer chose *źródło/źródła* ("źródła wiadomości" semantics), overriding the
   earlier binding `wejście`/`wyjście` pairing; Output deliberately keeps `wyjście`
   (asymmetric pair accepted). 164 values migrated with case-aware inflection
   (`źródła`, `źródłem`, `źródłami`, `źródle`); collector-ingest `input*` loanwords,
   §2.3 fixed names and adjectival `dane wejściowe` stay English/unchanged.
   Consequence: bare *źródło* in the System area now means Graylog Input — see 7.
7. **Collector Source (PL): disambiguation from Input — RESOLVED 2026-12-23:
   option A, qualified `źródło kolekcji`.** Decision 6B made Input = *źródło*, and
   the Collectors/Fleets "Source" entity (what data Collectors collect) was also
   *źródło* — bare labels collided ("Sources" → *Źródła* for both the Inputs page
   and the Collectors area). Ruling: **bare Collector-Source labels take the
   qualifier *kolekcji***; short *źródło* stays where fleet/Collectors context
   disambiguates. Executed: 11 collectors values qualified (Sources, Source Type,
   Add Source, Delete source, Configure sources, Sources Configured, Unrecognised
   source type, 2 loading errors, 2 "{name}" toasts); 10 kept short (all mention
   fleet/Collectors/instance); "Log Sources" → *Źródła logów* already qualified,
   untouched. Message-field source (*Pole źródłowe*, *Źródło wartości*), rule
   source (*źródło reguły*), source code (*kod źródłowy*), image sources
   (*źródła obrazów*), server-domain widget labels (Top 5 Sources) and pages
   fleet prose untouched. Rejected alternative: keep EN "Source" as a §2.2
   loanword in the Collectors area. Stragglers fixed in the same batch
   (render-site verified): McpConfig "Input validation" → *Walidacja danych
   wejściowych* (adjectival, sibling of "Enable Tool Input Validation");
   datanode "input types" ×3 → *danych wejściowych* (DataNode's input-type table
   is not the Input entity; "wejść" stragglers normalized to the documented
   adjectival form). Earlier: two decision-6B stragglers ("Could not retrieve
   Inputs", "Inputs documentation") fixed in `f96f414a96`.
8. **fr-FR terminology (§2.5 at the time; now consolidated in §2.1): as proposed —
   RESOLVED 2026-12-23.** The
   maintainer confirmed the whole §2.5 table unchanged: Input → *entrée*,
   Output → *sortie*, Stream → *flux*, Dashboard → *tableau de bord*, Node →
   *nœud*, Event → *événement*, Index Set → *jeu d'index*, Lookup Table →
   *table de lookup*; Collector/Sidecar/Pipeline/Forwarder/Content Pack/Cache
   stay EN (§2.2), Default Stream/Data Lake stay EN (§2.3). Style: vous,
   infinitive buttons, « » guillemets, U+2019 apostrophes (ICU-safe),
   one/many/other plural branches (`many` fires at ≥ 10⁶).
   *(Post-dating note: Content Pack later moved §2.2 → §2.3 on the inflection test;
   the ruling itself — keep EN — is unchanged.)*
9. **Fragment composition reusing shared keys as nouns — RESOLVED 2026-12-23:
   as proposed ("it should be language correct").** A fr-FR browser check found
   `FavoriteItemsList.tsx` assembling "Make any ⟨Search⟩ or ⟨Dashboard⟩
   favorite…" from fragments plus the *shared* nav keys `Search`/`Dashboard`/`or`.
   In fr those resolve to the infinitive *Rechercher*, giving "Marquez n'importe
   quel Rechercher…" — ungrammatical while every fragment was individually
   correct and no gate flagged it (STATUS.md bug class 13).

   **Rule adopted:** a message fragment must not interpolate a shared nav/label
   key when the target language gives that key a different part of speech or
   gender. The fix is to collapse the composition into **one whole ICU message
   with the links passed as interpolated elements**, reusing the existing
   lowercase entity-noun keys (`search`, `dashboard`) rather than the nav keys.

   Applied to two sites — `FavoriteItemsList.tsx` and `LastOpenList.tsx`, which
   had the identical shape. Dropped the now-unused `Make any`,
   `favorite to show up here.` and `Dashboard` keys and added the two whole
   messages, taking the catalog 4,550 → 4,548 (the `Unsaved Search` /
   `Unsaved Dashboard` keys added for the `ViewTitle` fix brought it back to
   4,550).

   **Two further instances of the same class surfaced and were fixed:**
   `DashboardActions.tsx` composed "…collaborator on this ⟨ViewTypeLabel⟩." from
   an untranslated enum label (whole-message keys for both variants already
   existed and are now used); and de-DE/pl-PL had *inlined* the `{shareText}`
   fragment in `4. {share} {shareText} {reuse} by using parameters` instead of
   interpolating it, so that placeholder never rendered. Both now interpolate.

   **A related case-agreement bug, also fixed:** pl `{reuse}` is nominative
   (*ponowne użycie*), but the `{shareText}` fragment ended in *do*, which forces
   the genitive — so the sentence rendered "przygotuj go **do ponowne użycie**".
   Rather than touch the shared `{reuse}` key (used elsewhere as nominative), the
   pl fragment now ends in *na*, which takes the accusative and therefore matches
   an inanimate-masculine noun exactly: "przygotuj go **na ponowne użycie**".
   Verified by rendering the composed sentence, not by reading the catalog.

   **Lesson:** a fragment that ends in a preposition is a latent case-agreement
   bug in every language whose interpolated noun inflects. Check the fragment's
   last word, not just its meaning.

10. **Content Pack, Security, Enterprise: §2.2 loanwords → §2.3 fixed names —
    RESOLVED 2026-12-23 (maintainer: "keep #2.3 … add SECURITY, Content Pack,
    cleanup #2.2 according to #2.3").** The dividing line was made empirical
    rather than editorial: §2.2 means "kept English but inflected", §2.3 means
    "fixed", so the test is whether any locale actually inflects the term.
    Measured across 4,550 keys × 3 locales — Collector 86 inflected forms,
    Sidecar 34, Extractor 14, Pipeline via the §3 apostrophe exception, against
    **zero** for Content Pack, Security and Enterprise. Those three therefore
    behave as fixed names and moved to §2.3; `Enterprise` had been double-listed
    in both sections and is now only in §2.3.

    Two deliberate non-moves: `Cache` stays a loanword despite never being
    inflected, because it is a generic technical term rather than a product name;
    `Forwarder` (12 occurrences) is too few to be worth churning.

    **Scope caveat, confirmed by the maintainer the same day:** *Graylog Security*
    is the product; the ordinary word translates — “security reasons” →
    *Sicherheitsgründen* / *ze względu na bezpieczeństwo* / *raisons de sécurité*.
    Not a blanket rule.

    **Sub-question resolved (same day):** the bare `Security` key in `server.json`
    is translated (*Sicherheit* / *Bezpieczeństwo* / *Sécurité*) and is **correct as
    it stands** — it is the generic sense, not the product name. It does not join
    the fixed list. Verified against the catalogs: all three locales already match
    the maintainer's mapping, and 7 pl values use *bezpieczeństwo*.* for the
    ordinary word.

    **Follow-up, same day — “should Collector, Sidecar, Pipeline move to §2.3?”
    Answer: no.** They are product features but common nouns, not proper nouns;
    §2.3 is for names you never decline. Moving them would revert **105 pl-PL
    values** (Collector 77, Sidecar 28) from correct Polish inflection to
    un-inflected English (“dla Collector” for *dla collectora*). Recorded in §2.3
    so the question is not re-asked.

    **Violation fixed (same day):** pl rendered the term as *“Pakiety treści …
    Pakiet treści…”* in one `pages.json` value while de and fr both kept
    “Content Packs” / “Content Pack” and 35 other pl values kept it English.
    Now reads “Content Packs przyspieszają…”. Residual scan for a translated
    Content Pack across all 4 locales: 0.

    **Refinement to §2.3 found while testing the rule:** “never translate” forbids
    *locale-specific* inflection, not the ordinary English `-s` plural —
    `Data Node` appears 196× as “Data Nodes”. Stated explicitly in §2.3 so the
    inflection test is not over-read.

11. **Collector, Sidecar, Forwarder: §2.2 loanwords → §2.3 fixed names —
    RESOLVED 2026-12-23 (maintainer: "C1").** These are Graylog product components
    and are treated as **invariant product names** in every locale.

    **Decision 10's reasoning is corrected here.** I had argued these stayed §2.2
    loanwords *because* they were inflected — Collector 86 forms, Sidecar 34. That
    measurement was Polish-only. Checked across all three translated locales, de-DE
    and fr-FR inflect **none** of them at all (their apparent extra forms are
    capitalisation alone); pl-PL was the sole decliner, through eight cases. The
    premise was wrong, so the conclusion was reversed rather than defended.

    pl-PL normalized to match: 155 values across 8 files. Singular cases
    (*collectora, collectorze*) → `Collector`; plural cases (*collectorów,
    collectory, collectorami, collectorom, collectorach*) → `Collectors`; same for
    Sidecar → `Sidecar`/`Sidecars` and Forwarder → `Forwarder`. Original
capitalisation preserved; code tokens (`collectorId`, `collectorUrl`, `sidecarId`)
untouched.

    **Trade-off accepted:** Polish prose reads worse — *"Wybierz flotę dla tego
    Collector"* — because Polish grammar wants declension. Chosen because two of
    three locales already behave this way and brand consistency beats local fluency
    for a product name. Headings and labels, most of the surface, are unaffected.

    **Not applied to Pipeline or Cache.** Both are also uninflected everywhere, so
    the inflection test alone would move them — but they are generic technical terms,
    not product names, and §2.3 is for names. The test identifies candidates; the
    "is it a product name?" question still decides.

## 7. Adding a term

Pick the per-language policy (T/K/F) for **all four locales** and add the row to
**`GLOSSARY-table.md`** (the consolidated SoT: §2 core entities, §3 loanwords,
§4 fixed names) — and if some locale would inflect the kept English form, add it to
§3 per the inflection test. If contested, add an entry to §6 rather than deciding
silently. The future jest linter (IDEAs.md, phase 2) will enforce these patterns once
the table is settled.

## 8. Open questions

Everything in §6 is decided. These are **not** — each needs a ruling before any
catalog change, and each is recorded here so it cannot be lost between sessions.

### Not questions — queued work

Nothing above is open, so nothing here is blocked. Recorded so the remaining work
is not lost between sessions.

- **Raw-rendered strings.** The sweep reports ~39 distinct RAW hits, but triage
  (2026-12-23) showed most are not ours: ~13 are react-aria/table library a11y
  strings (`Select all visible entities`, `Sort title descending`, `Drag handle
  for X`, `Open next page`) that the app does not own. The true app-side backlog
  is single digits. Two known template-literal fragment-composition cases
  (`useNavItems.ts:61`, `use-actions.tsx:62`) need re-wording, not wrapping.
- **Server-provided descriptions — open-ended sets.** The stable ones are keyed
  (built-in role descriptions, input-type descriptive names). What remains is
  open-ended backend data (stream descriptions, migration-persisted text) which
  falls back to English by decision; a catalog key can only match a fixed
  backend string exactly.
- **fr-FR human reviewer pass.** Not automatable. Two terms (de *Decoratoren*,
  fr *Décorateurs*) are explicitly marked provisional pending it, and every
  screenshot-driven find so far came from a human reading the UI.

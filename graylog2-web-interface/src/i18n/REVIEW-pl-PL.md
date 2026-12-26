# pl-PL review packet

Generated 2026-12-24 from the i18n tooling. This is the first execution of the
quality-bar decision (IDEAs.md, "Quality bar & sourcing"): a native-speaker
review must complete before pl-PL is advertised as supported.

**How to use this packet.** Section 2 lists strings that are NOT bugs -- do not
re-flag them. Section 3 is the actual work list: for each English source term,
the catalog currently mixes Polish variants; pick the canonical form (or confirm
the mix is deliberate). Section 4 lists what is knowingly untranslated. Sign-off
means: section 3 dispositions recorded, plus a spot-check of the high-traffic
pages (search, streams, inputs, system configurations) for wrong-but-well-formed
translations -- the one failure class no gate can catch.

## 1. Gate results (mechanical, all green)

- Catalog: 5514 keys x 5 locales (en-US, en-GB — derived from en-US, spelling only,
  not review-bound — de-DE, pl-PL, fr-FR), 18 domain files.
- Catalog gates: 42/42 jest tests (key order, placeholder parity, script purity,
  ICU validity, render-through-react-intl, variable-id gate).
- Full suite: 946/946 jest suites (5,388 passed).
- (Gate numbers refreshed 2026-12-25: en-GB derived catalog + 3 dialog-render
  suites + variable-id gate landed after this packet was generated.)
- (Gate numbers refreshed 2026-12-26: catalog 5260 -> 5514 keys — the R5
  object-literal + quick-jump scratchpad provisional batches landed; catalog
  gates 42/42; full suite 946/946 (5,388 passed).)
- Render sweep: LEAK class closed -- 5 distinct strings remain, all adjudicated
  in section 2. RAW tail: third-party a11y strings + open-ended backend sets
  (section 4).
- Dropdown sweep: 0 findings after fixes (16 routes, menus opened).
- Screenshot sweep: only finding is the third-party drag-and-drop announcement.

## 2. Adjudicated non-bugs -- do NOT re-flag

| String | Why it is correct |
| --- | --- |
| `Default index set`, `Events` | Backend index-set *titles* from data; the dev database contains sets literally named that. |
| `events` | Index-type name from the backend (data). |
| `Role` (H2, pl-PL) | `t('Roles')` rendering its correct Polish plural. |
| `Sources` | Dashboard title from data (welcome-page quick-link card). |
| `To pick up a draggable item...` | Third-party (react-aria/table) a11y string; left untranslated by decision. |

Patterns that produced these (STATUS.md, "Patterns worth keeping"): translate at
the render site and key backend strings exactly; never translate user content;
a half-translated string means the *template* key is missing; interpolated
backend strings are rebuilt from parts with an exact-suffix guard.

## 3. Terminology shortlist (the work list)

`termAudit.js` groups catalog messages by English source term and lists the
Polish variants in use. Where a term shows several forms, the reviewer must pick
the canonical form (or record why the mix is deliberate, e.g. grammatical case).
Glossary ruling C1 applies: Collector, Sidecar and Forwarder are invariant
product names in every locale -- pl-PL does not decline them.

18 terms flagged; the heaviest by message count:

| Term | Messages | Variants seen (top) |
| --- | --- | --- |
| failed | 327 | nieudany/nieudane family |
| error | 259 | błąd/błędy family |
| field | 159 | pole/pola family |
| node | 140 | węzeł family vs Data Node (product) |
| lookup | 100 | lookup (loanword) vs wyszukiwanie (glossary: tabela wyszukiwania) |
| data node | 87 | Data Node (product) -- check declensions |
| delete | 79 | usuń family vs delete |
| remove | 38 | usuń family -- check delete/remove consistency |
| view | 30 | widok family vs panel (glossary: Dashboard -> panel) |

Full per-term output: appendix below.

## 4. Knowingly untranslated (do not flag)

- Third-party a11y strings (react-aria / table internals): "To pick up a
  draggable item...", "Sort title descending" -- override points are
  library-internal; upstream contribution is the correct path (decision
  recorded in IDEAs.md).
- Product and protocol names: Collector, Sidecar, Forwarder, Data Node, Beats,
  CEF, GELF, Syslog, Kafka, AMQP, AWS, Palo Alto, OpenTelemetry, TCP/UDP --
  English in every locale by ruling.
- Input-type display names that are product names ("Beats", "GELF Kafka"...);
  only descriptive ones were translated ("JSON path value from HTTP API").
- Natural-language date ranges: the backend parser (Natty) is English-only; the
  UI caveat says so. Backend follow-up recorded in IDEAs.md.
- Backend-provided strings with interpolated values that could not be keyed
  stably (none remain open; the port-help case is rebuilt from parts).
- Security teaser feature bullets (Graylog Security demo page feature list)
  — marketing/product copy, EN by maintainer decision 2026-12-26
  (GLOSSARY §2.2 note); not a leak.

## 5. Sign-off criteria

1. Every term in section 3 has a recorded disposition (canonical form, or
   "mix deliberate because ...").
2. Spot-check of search / streams / inputs / system configurations found no
   wrong-but-well-formed translation (the class gates cannot catch).
3. Section 4 items confirmed as acceptable for a supported-locale advertise.
4. STATUS.md updated: pl-PL moves from "review pending" to "reviewed".

## 6. Provisional strings awaiting ratification (message level)

This section is the **consolidated native-review queue** for pl-PL: it
mirrors `STATUS.md → Open items` filtered to this locale, so the packet
is self-contained. Gate-clean but provisional until your sign-off; tick
each once ratified or corrected (`STATUS.md` remains the index).

- [ ] QueryValidationDisplay — `Toggle validation warning/information` (pl
      *informację walidacji* ⚠); the third key was renamed (decision C,
      applied 2026-12-26) to `Toggle validation error` = *Przełącz błąd
      walidacji* — lighter parallel form; sign off on the new value
- [ ] MoveRange — `Show previous` / `Show next` (+`{duration}` variants): pl
      *Pokaż poprzednie/następne* / *…{duration}* ⚠ provisional (case
      government with numerals); duration stays English (plugin limitation)
- [ ] Pagination — `Active page` / `Open page {page}` / `Open first|previous|`
      `next|last page`: pl *Aktywna strona* / *Otwórz stronę {page}* /
      *Otwórz pierwszą|poprzednią|następną|ostatnią stronę* ⚠ provisional
- [ ] R2 attribute batch — "Show surrounding messages" = *Pokaż otaczające
      wiadomości*, "server input select" = *Wybór inputu serwera*, "input type
      select" = *Wybór typu inputu*, "Remove matches from 'Default Stream'" =
      *Usuń dopasowania z 'Default Stream'*, "cache details" = *Szczegóły
      pamięci podręcznej*, "adapter details" = *Szczegóły adaptera*, "Hex
      color" = *Kolor hex*, "Main" = *Główna treść*, "Utility" = *Narzędzia*,
      "Type a metric name to filter…" = *Wpisz nazwę metryki do filtrowania…*
      ⚠ provisional
- [ ] Datanode migration intro + cluster filter — "{product} Data Nodes offer …"
      = *…oferują lepszą integrację z {product} i upraszczają…*, "All Nodes" =
      *Wszystkie węzły*, "{product} Nodes" = *Węzły {product}* ⚠ provisional
- [ ] R4 burn-down slice 1 — "Found {total} roles on the system." = *Znaleziono
      {total} role w systemie.*; "This {entityTypeTitle} is not shared with
      others." = *Ten element {entityTypeTitle} nie jest udostępniony innym.*;
      "Could not load sharing information." = *Nie udało się załadować
      informacji o udostępnianiu.*; "{segments} segments, …" = *{segments}
      segmentów, {contexts} otwarte konteksty wyszukiwania, {deleted} usunięte
      wiadomości*; "You have removed all events …" = *Wszystkie zdarzenia
      zostały usunięte z listy. Możesz teraz wrócić, klikając*; "Do not
      hesitate to consult …" = *Jeśli odpowiedzi na Twoje pytania nie znalazły
      się w*; "needs access to" = *potrzebuje dostępu do* ⚠ provisional
- [ ] AbsoluteTimeInput — `Hours/Minutes/Seconds (from|to)` ×6: confirm they
      follow the ratified Od/Do terms
- [ ] SharedEntitiesOverview — **Viewer** as pl loanword ⚠; Found-sentence
      instrumental (`znajdzniono …` case government) ⚠
- [ ] RestrictedAccessTooltip — the 10 `view this …` sentences + generic
      fallback frames (sigma-rule term ✅ ratified)
- [ ] `collectors.json:202` ⚠ provisional
- [ ] CollectorsAdministrationFilters — raw `OS` dropdown-trigger label: keep
      `OS` or localize ⚠ (detector-adjudicated as non-prose meanwhile)

- [ ] UserDetails/UserEdit SegmentedControl — new key `Teams & Roles`
      (pl-PL *Zespoły i role* ⚠ provisional; added 2026-12-26 from the pl-PL crawl
      candidate list; the raw module-scope label constant was wrapped at
      the render sites)
- [ ] threatintel adapter option labels — 12 new keys (2026-12-26), provisional:
      Domain/URL/IP blocklist, IP Auto-Detect, IP v4, IP v6, Domain, File, URL,
      CVE, NIDS, Correlation-Rule — pl-PL: Lista blokowanych domen / Lista blokowanych URL-i / Lista blokowanych IP / Automatyczne wykrywanie IP / IP v4 / IP v6 / Domena / Plik / URL / CVE / NIDS / Reguła korelacji

- [ ] Security teaser hotspot copy — 19 sentences (Overview, User Activity,
      Host Activity, Network Activity, Anomalies) plus the 2 data-tiering
      'Deleted/Archived … after {count, plural, one{# day} other{# days}}'
      keys (2026-12-26) — provisional pl-PL values in integrations.json /
      indices.json; wrapped in TeaserSearch / parameterized plural
- [ ] Datanode-migration wizard labels (provisional 2026-12-26, machine-
      drafted pl-PL values): `Configure certificate renewal policy`, `Go to
      migration steps`, `Run directory compatibility check`, `Provision Data
      Nodes with certificates` — ratify wording; the en source typo
      'compatibilty' was corrected to 'compatibility' in the key id
- [ ] `Load balancer` — pl value *Load balancer* keeps the English loanword ⚠ (the de packet carries the de item); ratify a
      native term (fr *Répartiteur de charge* is translated)
- [ ] CreateEventDefinitionModal / CheckBoxGroup — 4 new keys (2026-12-26),
      provisional: `Show strategy details` / `Hide strategy details` /
      `Aggregation settings` / `Search query` — pl-PL: Pokaż szczegóły
      strategii / Ukryj szczegóły strategii / Ustawienia agregacji /
      Zapytanie wyszukiwania (leaks found during the spacer→CSS cleanup;
      the detector misses ternary children + object-constant indirection)

### 6.x System → Configurations dialogs (2026-12-26) — 12 provisional keys

From the pl screenshot triage: help texts and modal titles of the
/system/configurations section dialogs (search, message processors, URL
allowlist, user, welcome page, markdown, permissions), the
"Exact match"/"Regex" type options, and the {productName} normalisation help.
Values in this locale are provisional until ratified.

- [ ] `system-config.json` ⚠ provisional (8 keys)
      `Update User Configuration` · `Update Markdown Configuration` ·
      `Configure Permissions` · `Enable normalisation of timestamps …
      {productName} …` · `A ',' separated list … surrounding messages query.` ·
      `A ',' separated list … QuickValues … web UI.` · `Select the interval …
      auto-refresh …` · `If disabled, the message, alert, and event count widgets …`
- [ ] `users-auth.json` ⚠ provisional (2 keys)
      `Session automatically end … Example, for 60 seconds: PT60S …` ·
      `Tokens will be automatically invalidated … Example, for 24 hours: PT24H …`
- [ ] `common.json` ⚠ provisional (2 keys)
      `Exact match` (⚠) · `Regex` (⚠ identity loanword — ratify or translate)

### 6.x Follow-up sweep (2026-12-26) — 8 more provisional keys

Cluster-health summary, index-set-template modal, and five more hardcoded
modal titles found while verifying the screenshot leaks. (`Configure
Certificate Renewal Policy` reused an existing datanode.json key.)

- [ ] `common.json` ⚠ provisional (3 keys)
      `{distribution} cluster {clusterName} is {status}.` (status word
      interpolated raw — green/yellow/red kept as ES status terms, ratify) ·
      `Built-in Templates` · `Custom Templates`
- [ ] `system-config.json` ⚠ provisional (2 keys)
      `Update Geo-Location Processor Configuration` · `Update Default
      Decorators Configuration`
- [ ] `content-packs.json` ⚠ provisional (2 keys)
      `Download Content Pack` · `Please right click the download link below…`
- [ ] `search.json` ⚠ provisional (1 key)
      `Create new widget`

### 6.x Index-set template card (2026-12-26) — 2 provisional keys

`Select` / `Selected` — the template-card buttons, raw ternary strings found
via the new auto-open modal trigger (the static rules cannot see ternary
children, and never-cataloged strings are invisible to the runtime filter).
Values provisional until ratified.

- [ ] `indices.json` ⚠ provisional (2 keys)
      `Select` · `Selected`

### 6.x R2 scope-widening burn-down (2026-12-26) — 4 provisional keys

- [ ] `search.json` ⚠ provisional: `Select a field`
- [ ] `datanode.json` ⚠ provisional: `Start rolling upgrade`
- [ ] `indices.json` ⚠ provisional: `Disable dynamic mapping`
- [ ] `lookup-tables.json` ⚠ provisional: `Maximum entries`

### 6.x R5 validation-string burn-down (2026-12-26) — 14 provisional keys

Form-validation error strings (the FleetFormModal class) wrapped in
translate(); values provisional until ratified.

- [ ] `collectors.json` ⚠ (3): `Fleet is required` · `Max poll interval must be at least 1 seconds.` · `Max log age must be 0 or a positive value.`
- [ ] `common.json` ⚠ (1): `Minimum length must be at least 1`
- [ ] `content-packs.json` ⚠ (3): `Must use a URL starting with http or https.` · `Invalid URL` · `Select at least one entity.`
- [ ] `events.json` ⚠ (1): `Field must be a positive number.`
- [ ] `indices.json` ⚠ (2): `Profile name is required` · `Template title is required`
- [ ] `search.json` ⚠ (4): `Must be selected.` · `Must be present.` · `Must be a number.` · `Must be higher than lowest value.`

### 6.x R5 object-literal validation burn-down (2026-12-26) — 12 provisional keys

Validation error strings in the object-literal/spread assignment form
(`errors = { ...errors, title: '...' }`), which the R5 PropertyAccess-only
rule was missing; wrapped in t()/translate(). Found while widening the
detector to .ts. Values provisional until ratified.

- [ ] `events.json` ⚠ (4): `Function must be set` · `Threshold must be a valid number` · `Field must be set` · `Condition must be set`
- [ ] `indices.json` ⚠ (5): `Index Analyzer is required` · `Index Shards is required` · `Maximum Number of Segments is required` · `Please select a retention strategy` · `Please select a rotation strategy`
- [ ] `streams.json` ⚠ (2): `The "Title" field is required.` · `Rule needs to contain at least one condition.`
- [ ] `users-auth.json` ⚠ (1): `Please select an entity.`

### 6.x Quick-jump scratchpad toggle (2026-12-26) — 2 provisional keys

The quick-jump scratchpad toggle rendered `Hide/Show Scratchpad` raw (a
template literal); now wrapped in translate(). Distinct from the pre-existing
lowercase `Show scratchpad` key; values provisional until ratified.

- [ ] `server.json` ⚠ (2): `Hide Scratchpad` · `Show Scratchpad`

## Appendix: termAudit.js output (pl-PL)

```

? "pause"  (8 messages)
       8  wstrzymać/wstrzymaj
       5  wiadomości
       5  przetwarzanie/przetwarzania/przegląd
       3  strumień/strumienia
       3  przyjmą/przychodzące/przy
       2  udało

? "resume"  (11 messages)
       8  wznowić/wznowisz
       5  wiadomości
       5  przetwarzanie/przetwarzania/przegląd
       4  udało
       4  product
       4  uruchamianie/uruchamiania

? "node"  (140 messages)
      91  węzła/węzłów/węzły
      80  danych/danymi
      72  node/nodes/nodeid
      67  data/datanodeid/datanode
      32  przez/przetwarzania/przed
      26  udało

? "role"  (21 messages)
       9  rolę
       9  rolename/role/roleid
       9  przypisać/przyznawać/przyznaje
       7  użytkownikom/użytkowników/użytkownik
       6  roli
       5  rola

? "field"  (159 messages)
      79  pola/polach
      58  indeksów/indeksu/indeks
      51  profil/profilu/profile
      45  pole/polem
      38  typu
      31  zestawu/zestawów/zestaw

? "delete"  (79 messages)
      53  usunąć/usunie/usunięte
      33  usuń
      21  pewno
      19  chcesz
      18  udało
      17  indeksów/indeks/index

? "remove"  (38 messages)
      29  usunąć/usunięcie
      20  usuń
      17  pewno
      17  chcesz
      10  strumieni/strumienie/strumień
       6  wyjścia/wyjście/wyjść

? "view"  (30 messages)
      13  widoku/widok/widoczne
       9  możesz/może
       8  wyświetl/wyświetlić
       8  wiadomości/wiadomość
       7  indeksów/indeksie
       6  zestawów/zestawu

? "error"  (259 messages)
     215  error/erroratinput
     143  status/statusem/statusu
     142  udało
      63  powiodło/powiodła/powiadomienia
      45  błąd
      37  błędem/błędu/błędów

? "failed"  (327 messages)
     235  udało
     193  error/errormessage/erroratinput
     152  status/statusem/statystyk
     108  wczytać/wczytywanie
      91  powiodło/powiodła/powiadomienia
      35  indeksów/indeksera/indeksowania

? "active"  (29 messages)
      21  aktywny/aktywnego/aktywne
      19  indeksów/index/indeksu
      10  uwierzytelniania
      10  usługi/usługę/usług
       9  active
       8  directory

? "inactive"  (7 messages)
       7  nieaktywne/nieaktywności/nieaktywny
       6  sidecars/sidecar/sidecarid
       3  czas
       2  którym
       2  próg
       1  znaleziono

? "buffer"  (8 messages)
       8  bufora/bufor
       5  procesu
       4  zrzutu/zrzut
       2  udało
       2  pobrać
       2  pobieranie/pobierz

? "adapter"  (41 messages)
      42  adaptera/adapter/adapterów
      31  danych
       8  klucz/klucza/kluczy
       5  żądania/żądać
       5  adresów/adresu
       5  używany/używasz/używa

? "lookup"  (100 messages)
     103  wyszukiwania/wyszukiwanie/wyszukać
      66  tabeli/tabelę/tabel
      20  klucz/klucza/kluczu
      19  wartości/wartość/wartością
      18  maili/mail/maila
      17  wynik/wyników/wyniku

? "alert"  (11 messages)
      11  zdarzeń/zdarzenia/zdarzenie
      10  alertów/alert/alerty
       9  powiadomienia/powiadomień/powiadomienie
       4  definicje/definicji
       4  tworzyć/tworzenia
       4  podstawie/podsumowań

? "content pack"  (26 messages)
      30  pack/packa/packs
      29  content
       5  zainstalować/zainstaluj/zainstalowaną
       4  error
       4  źródła
       4  wersję/wersje/wersji

? "data node"  (87 messages)
      76  danych/danymi
      63  data/datanodeid/datanode
      59  węzła/węzłów/węzły
      58  node/nodes
      20  udało
      20  uruchomić/uruchamianie/uruchamiasz

18 term(s) with competing pl-PL renderings — needs a native to pick.
A high count here is NOT automatically a bug: plurals, declensions and
genuine synonym pairs all look like this. It is a shortlist, not a verdict.
```

# i18n verification tooling

Two tiers. **Use tier 1 first** — it runs in CI and needs no server.

## Tier 1 — catalog gates (CI-enforced, no server)

```bash
yarn jest src/i18n          # fast: parity, placeholders, ICU escapes, render
yarn jest                   # full suite; the i18n gates are part of it
```

| File | What it enforces |
|---|---|
| `src/i18n/messages.test.ts` | a catalog per locale, identical keys across locales, no empty/non-string values, identical domain-file sets, no key in two domains, merge count |
| `src/i18n/catalogGates.test.ts` | identical key **order** vs en-US, identical placeholder **names**, balanced braces, no ASCII apostrophe where ICU would escape it, typographic apostrophes in fr-FR, and every message formatting through real react-intl in every locale (`THREW` / `LEAKED`) |

These were ad-hoc `/tmp` scripts before 2026-12-23, which meant they only ran
when someone remembered. A sabotaged fr value now trips four of them at once.

## Tier 2 — needs a running app, or a human reading output

```bash
yarn start                                  # backend :9000 + webpack :8080
NODE_PATH="$PWD/node_modules" node dev/i18n/sweep.js       # runtime English-prose sweep
NODE_PATH="$PWD/node_modules" node dev/i18n/localeCheck.js # per-locale coverage
NODE_PATH="$PWD/node_modules" node dev/i18n/sentences.js   # read composed sentences
NODE_PATH="$PWD/node_modules" node dev/i18n/mixed.js       # mixed-language sentences
NODE_PATH="$PWD/node_modules" node dev/i18n/termAudit.js   # term consistency shortlist (any locale)
```

| File | What it is for |
|---|---|
| `catalog.js` | shared loader — merges `messages/<locale>/*.json` in the app's `DOMAIN_ORDER` |
| `sweep.js` | renders the live app across routes and flags text still in English where a translation exists. Writes `/tmp/i18n_sweep_report.json` |
| `localeCheck.js` | per-domain key coverage vs en-US + react-intl format check for one locale |
| `sentences.js` | renders **composed** sentences through react-intl so you can read them |
| `mixed.js` | **mixed-language sentences** — a translated fragment inside an untranslated sentence (bug class 13). Unit of analysis is an element's rendered text, not a text node, because the defect only exists in the concatenation. Writes `/tmp/i18n_mixed_report.json` |
| `variableIds.js` | **static** (no app needed): finds `translate(CONST)`/`t(CONST)`/`CONST[key]` call sites, resolves the constant's members, reports ids missing from the en-US catalog. CI-enforced via `src/i18n/variableIds.test.ts`; `--strict` exits 1 on gaps |
| `deriveCatalog.js` | **static** (no app needed): derives a catalog for a *derived locale* (en-GB today, pt-PT later) from a source locale — copies the catalog and applies an explicit US→GB spelling table to values, placeholder-safe, prints every change for review. Re-run after any en-US key change; never hand-edit `en-GB` |
| `rawStrings.js` | **static** (no app needed): TypeScript-AST scanner for the prop-level leak shape — R1 raw JSX text in display components, R2 raw string/template literals in display-ish props, R3 `window.confirm`/`alert` with non-translated arguments. Backlog burned down 2026-12-25 (first run: 318 findings); the remaining R1 findings are adjudicated non-prose (`JSON`/`OS` labels) in the detector's `ADJUDICATED` allowlist — the 5 whitespace-spacer findings were replaced with CSS margins on 2026-12-26. **CI-enforced** via `src/i18n/rawStrings.test.ts`; `--strict` exits 1 on unadjudicated findings *or* stale allowlist entries (an entry that matches nothing means the code changed or the detector broke — both fail, so the list cannot rot) Known blind spots: raw literals in ternary children and object-constant indirection (see the script header) |
| `fixRawLabels.js` | **codemod** for R1: wraps raw JSX labels in `translate('…')` — but only when the text is an existing en-US catalog key (data-driven allowlist; everything else is deferred and reported, never invented). Adds the `translate` import when missing. `--apply` to write; run `oxfmt` + `eslint --fix` afterwards |

`sentences.js` exists because of a specific gap: no automated gate can tell
whether a sentence is *grammatical*. Fragment composition that interpolates a
shared nav key produced "Marquez n'importe quel Rechercher…" in fr-FR with
every gate green (GLOSSARY decision 9, STATUS.md bug class 13). The same gap
hid a `translate(variable)` whose catalog keys were never added, so the
breadcrumb rendered English everywhere while tsc, jest and the render check all
passed. When you change how a message is composed, render it and read it.

## Browser automation

`sweep.js` uses `puppeteer-core` against the Chrome for Testing build under
`.cache/puppeteer/`. Run it with `NODE_PATH="$PWD/node_modules"` so it resolves
the repo's dependencies.


## `mixed.js` — the detector for bug class 13

Fragment composition is invisible to every other tool here. Each individual
`t()` call is correct in isolation, and `sweep.js` classifies **per text node**,
where every node in a mixed sentence is either fully English or fully
translated. The defect exists only in the concatenated sentence.

```js
<EnterpriseProductLink>{t('Learn More')}</EnterpriseProductLink> about {product} Enterprise features.
```

renders `Dowiedz się więcej about Graylog Enterprise features.` — a correct
Polish link inside an English sentence.

**How it works.** For each locale it walks elements and takes `innerText`, then
flags the element when the text contains **both** a target-language marker
(`[ąćęłńóśźż]` / `[äöüß]` / `[àâçèêëîïôûùüÿœ«»’]`) **and** English function
words. Two thresholds: one strong word (`please`, `about`, `cannot`…) is
conclusive, otherwise two weak words are needed.

**Two design decisions that took a run each to get right:**

1. **The analysis unit.** The first version skipped containers only when
   `children.length > 1`, which let page-level `<div>`s through — their
   `innerText` glued the whole nav onto the description, so unrelated English
   elsewhere in the subtree looked like a mix. It reported **42** findings, of
   which one was real. The rule is now: skip any element with a *block-level
   descendant*, and cap text at 400 chars. That takes it to the real signal.
2. **The word list.** `do` was in the English list and is a **Polish
   preposition**; the first clean run reported a correct Polish sentence as
   MIXED. Any word added must be checked against all three target languages.

**It is validated by sabotage**, the same way `catalogGates.test.ts` is:
reintroduce the known EnterprisePage bug, run the checker, confirm it flags
`Dowiedz się więcej about Graylog Enterprise features.` and nothing else. It
does. A detector that has never caught anything is not evidence of cleanliness.

**Scope boundary.** `mixed.js` reports *within-sentence* mixing only. Two
adjacent elements where one is translated and its neighbour is not — e.g. a
French label beside an English paragraph — is bug class 5 and belongs to
`sweep.js`. The first version conflated the two, which is why its 42 findings
were mostly noise.


## `termAudit.js` — Polish terminology consistency

For the class of error no other tool here can see, and the one that actually bit:
**the same English term rendered two different ways in one catalog.**

`pauzować` (a loanword) vs `wstrzymać` (the established term) — both valid
Polish, each string individually fine, and the only defect is that a dialog
contradicted the button that opened it.

Method: for a seed English term, gather every catalog message whose EN value
contains it, tally the Polish content words across those values, and flag terms
whose top candidates are close in frequency.

**Inflection has to be collapsed first, or the tool is useless.** Polish declines
everything, so the first run compared raw tokens and reported `panel/panelu/paneli`
and `reguly/regul/regule` as competing renderings — every term looked broken and
the real signal was buried. Candidates are now grouped by a shared 4-character
prefix, which makes `pause` read as one family (`wstrzymać/wstrzymaj`, 8
messages) instead of four.

**What it cannot do:** decide which candidate is correct. That needs a native
speaker. Its value is turning "somewhere in 4,800 strings there is a wrong word"
into "here are four candidates, pick one" — and on a healthy term it produces a
single dominant family, which is positive evidence rather than absence of it.

An earlier version also tried to detect English words left inside Polish values.
That was removed: without a Polish/English dictionary it cannot tell `udało` from
an English word, so it reported Polish content words as leaks. The sound version
of that check is `sweep.js`, which classifies against the catalog instead of
guessing from word shape.

Run with `yarn i18n:terms`; pass terms as arguments to narrow it.

### Locale-parameterised

Every shipped language gets a human pass, and more may be added, so the audit is
not Polish-only:


? "pause"  (8 messages)
       8  pausieren/pausiert
       5  nachrichten/nachrichtenverarbeitung
       3  stream
       3  knoten
       2  konnte
       2  überblick/über

? "node"  (136 messages)
     122  node/nodes/nodeid
     117  data/datanodeid/datanode
      60  knoten/knotens/knotendetails
      27  dieser/diese/diesem
      24  opensearch/opensearchlink
      24  product/productname

? "view"  (30 messages)
      14  diese/dieses/diesen
      12  anzeigen
       7  index
       6  view/views
       5  ansicht/ansichtsoption
       5  streams/stream

? "error"  (257 messages)
     215  error/erroratinput
     147  status/state
     146  fehlgeschlagen/fehler/fehlermeldung
     130  konnte/konnten
      31  aktualisiert/aktualisieren/aktualisierung
      28  stream/streams

? "failed"  (325 messages)
     194  konnte/konnten
     193  error/errormessage/erroratinput
     185  status/statistiken/statusübersicht
     157  fehlgeschlagen/fehler/fehlgeschlagene
      69  geladen
      45  laden

? "active"  (27 messages)
      19  aktiven/aktive/aktives
      17  index/indexen
      10  authentifizierungsdienst/authentifizierungsdienste/authentifizierungsdienstes
       9  write
       8  active
       8  directory

? "inactive"  (7 messages)
       8  inaktive/inaktiv/inaktivitätsschwelle
       6  sidecars/sidecar/sidecarid
       2  zeitraum
       1  wurde
       1  gefunden
       1  möglicherweise

? "buffer"  (7 messages)
       5  process
       5  buffer
       4  dump
       2  konnte
       2  abgerufen
       2  abrufen

? "converter"  (4 messages)
       3  konverter
       2  teilt/teil
       1  hinzufügen
       1  zeit
       1  auswählen
       1  split

? "adapter"  (41 messages)
      28  adapter/adapters
      22  data
      18  datenadapter/datei/datenbanken
       7  verwendet/verwenden
       6  schlüssel/schlüssels
       6  diesen/dieses/dieser

? "lookup"  (100 messages)
      96  lookup/lookups/lookupkey
      61  tabelle/tabellen
      24  verwenden/verwendet
      20  schlüssel/schlüsselsuche/schlüsselfeld
      18  mails/mail
      16  ergebnis/ergebnisse/ergebnisliste

? "alert"  (12 messages)
      11  alarm/alarme/alarmieren
       7  benachrichtigungen/benachrichtigung
       6  event
       5  ereignisdefinitionen/ereignis/ereignisse
       4  erstellen
       4  diese/dieses

? "content pack"  (26 messages)
      30  content
      30  pack/packs
       7  installiert/installation/installieren
       5  erforderlich/erfolgreich
       4  error
       4  diesen/dieses

? "data node"  (85 messages)
     113  data/datanodeid/datanode
     108  node/nodes
      18  konfiguration/konfiguriert/konfigurationsparameter
      17  migration/migriert/migrieren
      16  opensearch
      16  cluster/clusters

14 term(s) with competing de-DE renderings — needs a native to pick.
A high count here is NOT automatically a bug: plurals, declensions and
genuine synonym pairs all look like this. It is a shortlist, not a verdict.

? "pause"  (8 messages)
       6  mettre
       6  pause
       6  messages/message
       4  traitement
       3  flux
       3  vous

1 term(s) with competing fr-FR renderings — needs a native to pick.
A high count here is NOT automatically a bug: plurals, declensions and
genuine synonym pairs all look like this. It is a shortlist, not a verdict.

Each locale needs its own stop-word list. Without one the tool **exits with an
error rather than silently comparing against the wrong language** — the Polish
stop list is meaningless for German, and a PL-only tool that merely looks general
is worse than no tool, because its clean output reads as evidence.

```bash
node dev/i18n/termAudit.js --locale=de-DE
node dev/i18n/termAudit.js --locale=fr-FR pause stream
```

Current shortlists: pl-PL 18 terms, de-DE 14, fr-FR 17. Mostly inflection and
product names, which is why the output calls itself a shortlist and not a
verdict. The useful signal is the *negative* case: `pause` resolves to a single
family in all three locales (`wstrzymac/wstrzymaj`, `pausieren/pausiert`, and the
French equivalent), which is positive evidence the terminology fix held
everywhere - not merely absence of a complaint.

Two bugs found while making it general, both worth recording:

- `--locale=` was being consumed as a *search term*, so every locale reported 0
  findings. A clean run caused by argument parsing looks identical to a clean
  catalog.
- The stop-word table was spliced in below the code that reads it, so the script
  threw `Cannot access STOP_WORDS before initialization`.

Both are the same shape as earlier mistakes this session: a detector reporting
nothing because it never ran, which is indistinguishable from success. **Check
"0 findings" against "did it actually look at anything" before believing it.**

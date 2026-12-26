# fr-FR review packet

Generated 2026-12-24 from the i18n tooling (French). This is the French execution
of the quality-bar decision (IDEAs.md, "Quality bar & sourcing"): a native-speaker
review must complete before this locale is advertised as supported.

**How to use this packet.** Section 2 lists strings that are NOT bugs -- do not
re-flag them. Section 3 is the actual work list. Section 4 lists what is knowingly
untranslated. Sign-off means: section 3 dispositions recorded, plus a spot-check of
the high-traffic pages for wrong-but-well-formed translations -- the one failure
class no gate can catch. The fill-in worksheet is `REVIEW-{loc}-worksheet.md`.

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
  in section 2 (four are backend data or third-party; the fifth, the Polish
  plural of `t('Roles')`, is pl-PL-only and does not apply to this locale).
- Dropdown sweep: 0 findings after fixes (16 routes, menus opened).
- Screenshot sweep: only finding is the third-party drag-and-drop announcement.

## 2. Adjudicated non-bugs -- do NOT re-flag

| String | Why it is correct |
| --- | --- |
| `Default index set`, `Events`, `events` | Backend data titles / index-type names; the dev database contains sets literally named that. |
| `Sources` | Dashboard title from data (welcome-page quick-link card). |
| `To pick up a draggable item...` | Third-party (react-aria/table) a11y string; left untranslated by decision. |

Patterns that produced these (STATUS.md, "Patterns worth keeping"): translate at
the render site and key backend strings exactly; never translate user content; a
half-translated string means the *template* key is missing; interpolated backend
strings are rebuilt from parts with an exact-suffix guard.

## 3. Terminology shortlist (the work list)

`termAudit.js` groups catalog messages by English source term and lists the French
variants in use. Where a term shows several forms, pick the canonical form (or
record why the mix is deliberate, e.g. grammatical gender or politeness register).
Glossary rulings apply: Collector/Sidecar/Forwarder invariant (C1); for de-DE the
Sie-form + infinitive button convention (decision 6); Lookup Table follows the
glossary term for this locale.

17 terms flagged; heaviest by message count:

| Term | Messages |
| --- | --- |
| failed | 327 |
| error | 260 |
| node | 139 |
| lookup | 100 |
| data node | 86 |
| update | 83 |

Full per-term output: appendix below.

## 4. Knowingly untranslated (do not flag)

- Third-party a11y strings (react-aria / table internals): "To pick up a
  draggable item...", "Sort title descending" -- override points are
  library-internal; upstream contribution is the correct path (decision
  recorded in IDEAs.md).
- Product and protocol names: Collector, Sidecar, Forwarder, Data Node, Beats,
  CEF, GELF, Syslog, Kafka, AMQP, AWS, Palo Alto, OpenTelemetry, TCP/UDP --
  English in every locale by ruling (glossary C1).
- Input-type display names that are product names ("Beats", "GELF Kafka"...);
  only descriptive ones were translated ("JSON path value from HTTP API").
- Natural-language date ranges: the backend parser (Natty) is English-only; the
  UI caveat says so. Backend follow-up recorded in IDEAs.md.
- Security teaser feature bullets (Graylog Security demo page feature list)
  — marketing/product copy, EN by maintainer decision 2026-12-26
  (GLOSSARY §2.2 note); not a leak.

## 5. Sign-off criteria

1. Every term in section 3 has a recorded disposition (canonical form, or
   "mix deliberate because ...").
2. Spot-check of search / streams / inputs / system configurations found no
   wrong-but-well-formed translation (the class gates cannot catch).
3. Section 4 items confirmed as acceptable for a supported-locale advertise.
4. STATUS.md updated: fr-FR moves from "review pending" to "reviewed".

## 6. Provisional strings awaiting ratification (message level)

This section is the **consolidated native-review queue** for fr-FR: it
mirrors `STATUS.md → Open items` filtered to this locale, so the packet
is self-contained. Gate-clean but provisional until your sign-off; tick
each once ratified or corrected (`STATUS.md` remains the index).

- [ ] RelativeRangeValueInput — `Set the from value` / `Set the to value`: fr
      word order ⚠
- [ ] ViewHeader — `Edit search/dashboard {title} metadata`: fr inherits the
      awkward en-US word order (low risk, reuses GLOSSARY §2 terms)
- [ ] QueryValidationDisplay — `Toggle validation warning/information`; the
      third key was renamed (decision C, applied 2026-12-26) to
      `Toggle validation error` = *Basculer l’erreur de validation* — lighter
      parallel form; sign off on the new value
- [ ] MoveRange — `Show previous` / `Show next` (+`{duration}` variants): fr
      *Afficher la période précédente/suivante*, duration in parentheses —
      avoids adjective agreement across unit genders; ⚠ provisional
- [ ] Pagination — `Active page` / `Open page {page}` / `Open first|previous|`
      `next|last page`: fr *Page active* / *Ouvrir la page {page}* /
      *Ouvrir la première|précédente|suivante|dernière page* ⚠ provisional
- [ ] R2 attribute batch — "Show surrounding messages" = *Afficher les messages
      environnants*, "server input select" = *Sélection de l'input serveur*,
      "input type select" = *Sélection du type d'input*, "Remove matches from
      'Default Stream'" = *Supprimer les correspondances de 'Default Stream'*,
      "cache details" = *Détails du cache*, "adapter details" = *Détails de
      l'adaptateur*, "Hex color" = *Couleur hexadécimale*, "Main" = *Contenu
      principal*, "Utility" = *Utilitaires*, "Type a metric name to
      filter…" = *Saisissez un nom de métrique à filtrer…* ⚠ provisional
- [ ] Datanode migration intro + cluster filter — "{product} Data Nodes offer …"
      = *…offrent une meilleure intégration avec {product} et simplifient…*,
      "All Nodes" = *Tous les nœuds*, "{product} Nodes" = *Nœuds {product}* ⚠
      provisional
- [ ] R4 burn-down slice 1 — "Found {total} roles on the system." = *{total}
      rôles trouvés dans le système.*; "This {entityTypeTitle} is not shared
      with others." = *L’élément {entityTypeTitle} n’est pas partagé avec
      d’autres.*; "Could not load sharing information." = *Impossible de
      charger les informations de partage.*; "{segments} segments, …" =
      *{segments} segments, {contexts} contextes de recherche ouverts, {deleted}
      messages supprimés*; "You have removed all events …" = *Vous avez supprimé
      tous les événements de la liste. Vous pouvez maintenant revenir en
      cliquant sur*; "Do not hesitate to consult …" = *N’hésitez pas à
      consulter la communauté Graylog si vos questions ne trouvent pas de
      réponse dans la*; "needs access to" = *a besoin d’accès à* ⚠ provisional
- [ ] RestrictedAccessTooltip — the 10 `view this …` sentences + generic
      fallback frames (sigma-rule term ✅ ratified)
- [ ] AbsoluteTimeInput — `Hours/Minutes/Seconds (from|to)` ×6: fr
      *début*/*fin* ⚠ especially
- [ ] SharedEntitiesOverview — **Viewer** = fr *Lecteur* ⚠; Found-sentence
      articles (`Trouvé {total} entités … partagées avec …`) ⚠
- [ ] `collectors.json:202` ⚠ provisional
- [ ] CollectorsAdministrationFilters — raw `OS` dropdown-trigger label: keep
      `OS` or fr *SE* ⚠ (detector-adjudicated as non-prose meanwhile)

- [ ] UserDetails/UserEdit SegmentedControl — new key `Teams & Roles`
      (fr-FR *Équipes et rôles* ⚠ provisional; added 2026-12-26 from the pl-PL crawl
      candidate list; the raw module-scope label constant was wrapped at
      the render sites)
- [ ] threatintel adapter option labels — 12 new keys (2026-12-26), provisional:
      Domain/URL/IP blocklist, IP Auto-Detect, IP v4, IP v6, Domain, File, URL,
      CVE, NIDS, Correlation-Rule — fr-FR: Liste de blocage de domaines / Liste de blocage d’URL / Liste de blocage d’IP / Détection automatique d’IP / IP v4 / IP v6 / Domaine / Fichier / URL / CVE / NIDS / Règle de corrélation

- [ ] Security teaser hotspot copy — 19 sentences (Overview, User Activity,
      Host Activity, Network Activity, Anomalies) plus the 2 data-tiering
      'Deleted/Archived … after {count, plural, one{# day} other{# days}}'
      keys (2026-12-26) — provisional fr-FR values in integrations.json /
      indices.json; wrapped in TeaserSearch / parameterized plural
- [ ] Datanode-migration wizard labels (provisional 2026-12-26, machine-
      drafted fr-FR values): `Configure certificate renewal policy`, `Go to
      migration steps`, `Run directory compatibility check`, `Provision Data
      Nodes with certificates` — ratify wording; the en source typo
      'compatibilty' was corrected to 'compatibility' in the key id
- [ ] CreateEventDefinitionModal / CheckBoxGroup — 4 new keys (2026-12-26),
      provisional: `Show strategy details` / `Hide strategy details` /
      `Aggregation settings` / `Search query` — fr-FR: Afficher les détails
      de la stratégie / Masquer les détails de la stratégie / Paramètres
      d’agrégation / Requête de recherche (leaks found during the
      spacer→CSS cleanup; the detector misses ternary children +
      object-constant indirection)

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

## Appendix: termAudit.js output

```

? "pause"  (8 messages)
       6  mettre
       6  pause
       6  messages/message
       4  traitement
       3  flux
       3  vous

? "dashboard"  (45 messages)
      53  bord
      53  tableau/tableaux
      10  utile/utilisateurs/utilisez
       9  page/pages
       9  supprimer/supprimés/suppression
       8  vous

? "node"  (139 messages)
     131  node/nodes/nodeid
     126  data/datanodeid/datanode
      62  nœud/nœuds
      37  vous
      29  configuration/configuré/configurer
      27  vers/version/versions

? "permission"  (7 messages)
       6  permission
       5  vous
       5  configuration/configuré/configurer
       3  modifier
       3  régions
       3  collectors/collector

? "update"  (83 messages)
      83  jour
      75  mettre/mettra
      26  impossible
      23  configuration/configclass/configtype
       9  règle/règles
       8  mise

? "remove"  (38 messages)
      27  retirer/retire/retirez
      21  supprimer/supprimera/suppression
      15  vous
      12  voulez
      12  vraiment
       9  flux

? "error"  (260 messages)
     216  error/erroratinput
     191  échoué/échouent/échoués
     141  statut
      78  erreur/erreurs
      37  suppression/support/supprimé
      34  jour/journal

? "failed"  (327 messages)
     308  échoué/échouées/échouée
     230  statut/stats/statistiques
     193  error/errormessage/erroratinput
     111  chargement/charge
      39  index/indexation/indexeur
      34  mise

? "active"  (29 messages)
      30  actif/active/actives
      19  index
      12  service/services/serveur
      12  utilisateur/utiliser/utilisés
      10  authentification
       9  écriture

? "inactive"  (7 messages)
       8  inactifs/inactivité/inactif
       6  sidecars/sidecar/sidecarid
       3  durée
       2  après
       2  laquelle
       2  seuil

? "buffer"  (8 messages)
       7  buffer
       5  processus
       4  obtenir/obtention
       3  vidage
       2  impossible
       1  nœud

? "converter"  (4 messages)
       4  convertisseur
       2  découper/découpe
       1  ajouter
       1  heure
       1  sélectionner
       1  compter

? "adapter"  (41 messages)
      42  adaptateur/adaptateurs
      39  données/donnée
       8  utilisé/utiliser/utilisez
       6  type
       6  indicateur/indicateurs/indicator
       5  vous

? "lookup"  (100 messages)
      66  lookup/lookupkey
      66  table/tables
      41  recherche/rechercher
      27  utiliser/utilisée/utilisant
      21  valeur/valeurs
      18  mail/mails

? "alert"  (12 messages)
      12  alerte/alertes/alert
      11  événement/événements
      10  vous
       7  notifications/notification
       5  utilisez/utilisé/utiliser
       4  définitions/définition

? "content pack"  (26 messages)
      31  content/contacter
      30  pack/packs
       7  installer/installation/installée
       6  impossible/importer/importé
       4  error
       3  saisissez

? "data node"  (86 messages)
     122  data/datanodeid/datanode
     117  node/nodes
      22  vers/version/versions
      19  vous
      19  configuration/configuré/conflits
      17  migration/migrer/migrées

17 term(s) with competing fr-FR renderings — needs a native to pick.
A high count here is NOT automatically a bug: plurals, declensions and
genuine synonym pairs all look like this. It is a shortlist, not a verdict.
```

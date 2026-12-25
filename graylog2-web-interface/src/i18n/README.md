# Internationalization (i18n)

The web interface supports multiple UI languages. Currently shipped:

| Locale  | Language    | Status                                   |
| ------- | ----------- | ---------------------------------------- |
| `en-US` | English     | complete (default / fallback)            |
| `en-GB` | English (UK)| derived from `en-US` — British spelling  |
| `de-DE` | German      | initial                                  |
| `pl-PL` | Polish      | initial                                  |
| `fr-FR` | French      | initial                                  |

`en-GB` is a *derived* catalog: terminology identical to `en-US`, values carry
British spelling only. It is regenerated from `en-US` with
`dev/i18n/deriveCatalog.js` (explicit conversion table, placeholder-safe);
new `en-US` keys must be re-derived, never hand-edited in `en-GB`.

The implementation is based on [react-intl](https://formatjs.github.io/docs/react-intl/) (FormatJS, ICU MessageFormat).

## How it works

- `AppIntlProvider` (mounted in `src/index.tsx`, wrapping the whole app) provides the current locale via
  react-intl's `IntlProvider` and a `LanguageContext` with `{ locale, setLocale, supportedLocales }`.
- The locale is resolved in this order:
  1. the `locale` **user preference** stored on the server (logged-in users, persisted via
     `PUT /users/{username}/preferences` — the backend accepts arbitrary preference keys),
  2. the **localStorage** key `locale` (also used for logged-out and read-only users, mirroring the
     `usePersistedSetting` pattern),
  3. the **browser language** (`navigator.languages`), if it matches a supported locale
     (regional variants fall back to the language, e.g. `de-AT` → `de-DE`),
  4. **`en-US`** (`DEFAULT_LOCALE` in `locales.ts`).
- `useTranslation()` gives components a `t()` function:

  ```tsx
  import useTranslation from 'i18n/useTranslation';

  const { t } = useTranslation();

  t('Log out');
  t('User Menu for {fullName}', { fullName });
  ```

- `LanguageSelect` (in `src/components/common`) renders the language picker; it is used in the user menu
  and on the login page (`LoginChrome`).

## Message ids are the English source strings

We use the English source string itself as the message id (a gettext-style convention), e.g.
`"Log out": "Abmelden"` in `messages/de-DE/common.json`.

Why:

- Navigation entries and help-menu entries come from the **plugin system** (`PluginExports.navigation`,
  `helpMenu`) as plain `description` strings. Those strings are also used for *matching* against
  plugin-provided items (see `useNavigationItems`), so they must not be replaced by ids at the
  definition site. Translating at **render time** (`NavigationLink`, `NavigationItem`,
  `CollapsedMainNavbar`, `HelpMenu`) keeps matching intact and translates plugin-provided entries
  for free.
- Migrating the rest of the codebase is then mechanical: wrap the literal in `t('…')` and add the
  same string as a key to the catalogs.

## Translating a string

1. Wrap the literal: `t('Some message')` (for interpolations use ICU syntax: `t('Hello {name}', { name })`).
2. Add the English source string as a key to the **same domain file** in **every** locale
   directory (`messages/en-US/<domain>.json`, `messages/en-GB/<domain>.json`,
   `messages/de-DE/<domain>.json`, `messages/pl-PL/<domain>.json`,
   `messages/fr-FR/<domain>.json`). The value in
   `en-US/<domain>.json` is the source string itself. For `en-GB`, re-run
   `node dev/i18n/deriveCatalog.js en-US en-GB` instead of hand-editing.

### Which domain file?

The catalogs are split into 18 functional domain files per locale (fixed merge order in
`messages/index.ts`). Pick the file that matches the feature area the string is rendered in:

| Domain | Feature area |
|---|---|
| `common` | shared components, hooks, api, util, routing, stores — and anything used across multiple areas |
| `server` | strings only reachable through render-site chokepoints (server-provided column titles, config field labels) |
| `search` | search page, dashboards/views, widgets, extractors, grok patterns, simulator |
| `indices` | index sets, index sets overview, indexers |
| `events` | event definitions, event notifications, events list, notifications |
| `datanode` | Data Node configuration, cluster configuration, nodes, cluster overview |
| `collectors` | collector overview, fleets, sources, instances, deployment |
| `integrations` | integrations page, AWS, threat intel, maps, security app |
| `pages` | page-level strings defined directly in `src/pages/*` |
| `lookup-tables` | lookup tables, adapters, caches, lookup-table parameters |
| `inputs-outputs` | inputs, outputs, message loaders, GCS setup |
| `users-auth` | users, roles, permissions, authentication (directory services) |
| `system-config` | System > Configurations |
| `streams` | streams overview, stream details, stream rules |
| `pipelines-rules` | pipelines, processing, rules |
| `content-packs` | content packs, welcome page, content stream |
| `sidecars` | sidecars (collectors administration) |
| `preflight` | preflight/setup bundle, domain actions |

When in doubt: a string rendered by more than one feature area goes into `common`. Tests
(`messages.test.ts`) enforce that all locales ship the same domain files, that no key appears in
two domain files of one locale, and that all catalogs have the same keys.

Missing translations fall back to `en-US`, and ultimately to the message id itself, so an unfinished
migration never breaks the UI. In development (`NODE_ENV === 'development'`) missing translations are
additionally reported via `console.warn` through the `IntlProvider` `onError` handler.

## Adding a language

1. Add the BCP-47 tag to `SUPPORTED_LOCALES` in `locales.ts` and a display name (written in the
   language itself) to `LOCALE_DISPLAY_NAMES`.
2. Create `messages/<xx-XX>/` with one file per domain (copy `messages/en-US/*.json` and translate
   the values — keep the same file names and keys), then register the files in `messages/index.ts`
   (one import per domain file, following the existing pattern).
3. **moment:** add `import 'moment/locale/<xx>'` to `momentLocale.ts`, extend the language mapping
   in `setMomentLocale`, and add `declare module 'moment/locale/<xx>';` to
   `src/@types/moment/locales.d.ts`. moment ships its locale bundles as plain JS with no
   per-locale typings, so skipping that declaration fails `tsc` with `TS2882`.
4. Detection, persistence and the picker adapt automatically — but **check the test suite for a
   locale used as an "unsupported" sentinel** first: `locales.test.ts` and
   `AppIntlProvider.test.tsx` used `fr-FR` for that until fr-FR became real, which inverted six
   assertions. Pick a sentinel that is not on the roadmap.

Everything else follows from `SUPPORTED_LOCALES`: `messages.test.ts` iterates it, so catalog
parity, empty-value, domain-file-set and duplicate-key checks start enforcing the new locale with
no test edits, and the catalog gates pick it up from `SUPPORTED_LOCALES`.

## Migrating a component

- Function components: `const { t } = useTranslation();` + `t('...')`.
- Class components, expression-bodied components (`const X = () => (<JSX/>)`), module-level
  helpers and constants cannot host hooks — use the hook-free escape hatch instead:
  `import { translate } from 'i18n/translate';` + `translate('...')`. It reads the active
  `IntlShape` registered by `AppIntlProvider` and falls back to the message id.
- `translate()`-based components pick up a new language on their next render; because the tree
  is remounted when the language changes (`IntlRegistrar` is keyed by locale), they stay in sync.

## Dynamic strings (ICU)

Prefer ICU plural/interpolation syntax over template literals:

```js
t('{count, plural, one{# dashboard was deleted successfully.} other{# dashboards were deleted successfully.}}', {
  count,
})
```

- `#` is the shorthand for the numeric value inside a plural form.
- Polish needs the `one`/`few`/`many`/`other` categories (CLDR rules) — provide all four
  (see the existing dashboard/event-notification bulk-action keys for examples).
- French needs `one` (0–1) / `many` (≥ 10⁶) / `other` — `many` is a real fr category, so every
  fr plural carries all three branches even when `many` and `other` read identically.
- Non-translatable interpolated values (raw error objects, ids) go in as parameters:
  `t('… failed with status: {status}', { status })`.
- Text nodes sitting between elements need explicit spaces: `<El />{' '}{t('phrase')}{' '}<El />`
  — JSX trims whitespace that contains newlines.

## Bulk migration tooling

Large areas (slices 11–13, collectors/sidecars/datanode/rules/pipelines, streams/common/pages/views
leftovers) were migrated with a codemod script (attribute + JSX-text replacement, hook insertion
where anchorable, `translate()` conversion elsewhere). The proven workflow, including every trap
hit so far:

1. Run the codemod → `tsgo` → **fix syntax errors first**: a single syntax error suppresses
   semantic analysis project-wide and hides the true error list.
2. Convert files whose hooks could not be anchored (expression bodies, classes, module scope,
   render props) to `translate()`.
3. `tsgo` until 0 errors → `eslint --fix` → `lint` (compare against `HEAD` with in-project
   `.headcheck.tsx` copies to separate pre-existing errors from new ones) → string-literal
   parity scan (catches replacements inside quoted strings) → area tests → full suite.
4. Known codemod traps: text nodes losing meaningful spaces (fix with `{' '}`), multi-line JSX
   attributes, TypeScript generic syntax (`=> Promise<…>`, `<T,>(…)`), HTML inside string
   literals (e.g. the OpenStreetMap attribution), duplicate imports in already-migrated files,
   `function X({` parameter lists mistaken for bodies.

## Caveats / not covered yet

- **Remaining hardcoded strings**: the large mechanical pockets are migrated — variable-verb
  bulk-action toasts (`streams`/`event-definitions`), error toasts interpolating raw `${error}`,
  and the `.ts` logic/hooks/util/api/stores files. A comprehensive hard-coded-string audit of the
  whole codebase has **not** been done, so a few literals may remain; they fall back to the English
  source string and never break the UI. The standing detector for what is left is the runtime
  English-prose sweep (see `dev/i18n/README.md`).
- **Mantine**: the app does not use `@mantine/dates`, and the `@mantine/dropzone` wrapper only
  renders app-provided children — there are no built-in Mantine locale strings to wire. If
  `@mantine/dates` is ever added, map `SUPPORTED_LOCALES` to its locale objects.
- **Dates/numbers**: the app formats dates via `util/DateTime` (moment). For locale-aware
  formatting prefer `intl.formatDate` / `intl.formatNumber` / `<FormattedDate>` from the `intl`
  instance returned by `useTranslation()`. Not yet applied app-wide.
- **Locale switch remount**: changing the language remounts the app tree (unsaved form state is
  lost). This guarantees every component — including `translate()`-based ones — immediately
  shows the new language.
- **Server-side rendered text** (e.g. emails, backend messages) is not part of this system.

// Static detector for the leak shape that produced every prop-level leak found
// on 2026-12-25 (STATUS.md/HISTORY.md): a raw string, template literal or JSX
// text node in a position that renders to the screen, where a t()/translate()
// call belongs. The catalog render check iterates catalog *entries* and the
// missing-key sweep only sees literal translate('…') call sites, so these
// shapes were invisible to every gate — they were found by hand, by writing
// dialog-render tests.
//
// Three rules (TypeScript compiler API, no app needed):
//   R1 raw-jsx-text   — JSX text with letters inside display components
//                       (Button, MenuItem, DeleteMenuItem, Headline, Label, h1-h6)
//   R2 raw-prop-literal — string/template literals in display-ish props
//                       (title, label, placeholder, …), plus template literals
//                       in any other attribute that look like prose.
//                       (2026-12-26: the string branch now also reads UNBRACED
//                       attributes — title="…" carries a StringLiteral
//                       initializer, not a JsxExpression, and had never been
//                       checked; that gap hid every attribute leak of the
//                       2026-12-26 session. aria-label joined DISPLAY_PROPS.
//                       Later that day the unbraced scope was widened from
//                       title/aria-label/placeholder to the full DISPLAY_PROPS
//                       list.)
//   R3 native-dialog  — window.confirm/alert (or confirm/alert) whose first
//                       argument is NOT a t()/translate() call
//   R4 interpolated-jsx-text — JSX text that reads as prose (>=3 word-like
//                       tokens, no code punctuation) while its element
//                       interleaves {expression} children: the datanode-
//                       migration class, a sentence split by interpolated
//                       values. Was REPORT-ONLY during burn-down (60 findings
//                       measured 2026-12-26); the backlog emptied with slice 8
//                       on 2026-12-26 and R4 is now GATED. The one intentional
//                       English fragment (EventSummaryTemplateHelp's example
//                       output) is adjudicated in KEEP_EN below.
//
// Known limits: heuristic by design — brands ("Graylog" in an <h1>) and test
// fixtures can show up; triage the report, don't gate blindly. Test files are
// skipped (leaks live in production code). Exits 0 by default; --strict exits
// 1 on any *unadjudicated* finding or stale adjudication.
//
// Known blind spots (2026-12-26): raw literals in JSX-expression children
// (e.g. ternaries), object-constant indirection (a literal inside a const
// object that reaches a display prop), and interpolated JSX text (a raw
// sentence split by {expression} children) are invisible to R1/R2 — the
// CreateEventDefinitionModal leak had the first two shapes (the strategy-
// details ternary; SECTION_LABELS -> groupLabel -> header) and the
// DataNodesMigrationPage intro had the third (now covered by R4). Triage the
// rest manually; the crawler's text harvest catches rendered instances of all
// of them.
//
// CI-enforced via src/i18n/rawStrings.test.ts (the jest gates run in the
// "Frontend Tests" CI job). The 2 adjudicated non-prose findings (JSON/OS
// labels) live in ADJUDICATED below; the gate fails on new findings AND on
// adjudications that no longer match anything, so the list cannot rot.
// (2026-12-26: the 5 whitespace-spacer findings were replaced with CSS
// margins and their allowlist entries removed.)
// (2026-12-26: walker widened from .tsx-only to .ts + .tsx (excluding
// .test/.spec/.d.ts); .ts is parsed with ScriptKind.TS so <Type> casts are
// not misread as JSX. Scans 3,444 files; yielded 0 new findings — there are
// no R5 validation strings in .ts files (validation lives in .tsx forms).
// Raw display strings that DO exist in .ts are the object-constant-
// indirection class above — invisible to R1-R5 by design, manual triage.)
//
// Usage: node dev/i18n/rawStrings.js [--strict]
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const { ROOT } = require('./catalog');

const SRC_DIR = path.join(ROOT, 'src');

const DISPLAY_COMPONENTS = new Set([
  'Button',
  'DeleteMenuItem',
  'MenuItem',
  'Headline',
  'Label',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
]);

// attributes whose literal values render to the screen
const DISPLAY_PROPS = new Set([
  'title',
  'aria-label',
  'label',
  'placeholder',
  'placeholderText',
  'description',
  'summary',
  'tooltip',
  'header',
  'headerTitle',
  'submitButtonText',
  'cancelText',
  'btnConfirmText',
  'confirmButtonText',
  'noDataText',
  'emptyText',
  'aria-label',
  'ariaLabel',
  'alt',
  'caption',
]);

// template literals in these attributes are structural, never prose
const SKIP_TEMPLATE_PROPS = new Set(['className', 'style', 'class']);

const TRANSLATORS = new Set(['t', 'translate']);

// The detector cannot resolve local declarations, so wrappers it cannot see
// through are allowlisted here. `confirmMessage` is the known translated-text
// helper pattern (local function/variable building the confirm string via
// translate()); audit it when it changes.
const KNOWN_TRANSLATED_WRAPPERS = new Set(['confirmMessage']);
const PROSE_IN_ATTR = /([A-Za-z]{2,}\s+){1,}[A-Za-z]{2,}/;
const LONG_WORD = /\b[A-Za-z]{7,}\b/;

// Adjudicated findings (2026-12-25): non-prose shapes that must NOT be
// translated — whitespace-entity spacers and technical/brand labels that are
// identical in every locale. Keyed by `rule|file|snippet` (line numbers drift;
// snippets are stable); the count allows the same shape twice in one file.
// Audit when this list changes — the CI gate
// (src/i18n/rawStrings.test.ts) fails on unadjudicated findings and on
// entries that no longer match anything.
const ADJUDICATED = new Map([
  ['R1 raw-jsx-text|src/components/rules/RuleSimulation.tsx|<Button>JSON</Button>', 1],
  ['R1 raw-jsx-text|src/components/sidecars/administration/CollectorsAdministrationFilters.tsx|<Button>OS</Button>', 1],
  // 2026-12-26 R2 unbraced-string findings: non-prose examples and data values.
  ['R2 raw-prop-literal|src/components/common/LocaleSelect.tsx|title={option.value} [{option.value}]', 1], // dynamic locale code
  ['R2 raw-prop-literal|src/components/configurationforms/TitleField.tsx|title=title', 1], // stable data key
  ['R2 raw-prop-literal|src/components/extractors/converters_configuration/CSVConverterConfiguration.tsx|placeholder=field1,field2,field3', 1], // example list
  ['R2 raw-prop-literal|src/components/extractors/converters_configuration/DateConverterConfiguration.tsx|placeholder=yyyy-MM-dd HH:mm:ss.SSS', 1], // format example
  ['R2 raw-prop-literal|src/components/extractors/extractors_configuration/RegexExtractorConfiguration.tsx|placeholder=^.*string(.+)$', 1], // regex example
  ['R2 raw-prop-literal|src/components/extractors/extractors_configuration/RegexReplaceExtractorConfiguration.tsx|placeholder=^.*string(.+)$', 1], // regex example
  ['R2 raw-prop-literal|src/integrations/aws/authentication/ARN.tsx|placeholder=arn:aws:sts::123456789012:assumed-role/some-role', 1], // ARN example
  // 2026-12-26 R2 scope widening (unbraced -> full DISPLAY_PROPS): acronyms,
  // identical across locales, stay raw by design
  ['R2 raw-prop-literal|src/components/authentication/directoryServices/BackendWizard/ServerConfigStep.tsx|label=TLS', 1], // acronym
  ['R2 raw-prop-literal|src/components/collectors/overview/onboarding/CollectorFactsSection.tsx|label=OS', 1], // acronym
  ['R2 raw-prop-literal|src/components/content-packs/ContentPackSelection.tsx|label=URL', 1], // acronym
  ['R2 raw-prop-literal|src/components/event-notifications/event-notification-details/HttpNotificationDetails.tsx|label=URL', 1], // acronym
  ['R2 raw-prop-literal|src/components/event-notifications/event-notification-details/HttpNotificationDetailsV2.tsx|label=URL', 1], // acronym
  ['R2 raw-prop-literal|src/components/event-notifications/event-notification-types/HttpNotificationForm.tsx|label=URL', 1], // acronym
  ['R2 raw-prop-literal|src/components/event-notifications/event-notification-types/HttpNotificationFormV2.tsx|label=URL', 1], // acronym
  ['R2 raw-prop-literal|src/integrations/aws/authentication/KeySecret.tsx|placeholder=AK****************', 1], // masked example
]);

// Adjudicated "keep English" findings: the English text is intentional and
// must NOT be translated. Excluded from the gated channel and from the
// report-only backlog; entries that stop matching anything are stale, same
// canary as ADJUDICATED (so the list cannot rot).
// Keyed by `rule|file|snippet`, count allows repeats — same shape as above.
const KEEP_EN = new Map([
  // Event summary template help: the example output illustrates the rendered
  // event-summary shape whose variables resolve to backend (non-translated)
  // values, so the example sentence stays English by intent.
  [
    'R4 interpolated-jsx-text|src/components/event-definitions/event-definition-form/EventSummaryTemplateHelp.tsx|failed to login',
    1,
  ],
]);

const findingKey = (f) => `${f.rule}|${f.file}|${f.snippet}`;

// Rules measured but not yet gated. R4 was promoted to the gated channel on
// 2026-12-26 (burn-down slices 1-8); R5 (raw TS-logic validation strings —
// the FleetFormModal `errors.name = '...'` class) was promoted the same day
// after its 18-finding backlog burned in a single slice. The mechanism stays
// for future report-only rules.
const REPORT_ONLY_RULES = new Set();

// R4 prose heuristic: >=3 word-like tokens, no code punctuation, printable
// charset only. Population burned to zero 2026-12-26 (60 measured, slices 1-8);
// the heuristic stays in force for new code.
const R4_WORD = /[A-Za-z]{2,}/;
const R4_CODE = /[=>{}()[\]`|]/;
const R4_CHARSET = /^[A-Za-z0-9 ,.'’\-–—/&…:;!%?#*+]+$/;

// Splits findings into the actionable ones and the allowlist state:
//   unadjudicated — findings with no matching ADJUDICATED entry (gate fails);
//                   REPORT_ONLY rules are reported but never gate
//   reportOnly   — findings of report-only rules (the burn-down backlog)
//   keepEn       — findings matched by KEEP_EN (intentional English; excluded
//                   from gating and backlog)
//   stale         — ADJUDICATED or KEEP_EN entries that matched nothing (gate
//                   fails; also a canary that the detector itself still works)
function adjudicate(findings) {
  const remaining = new Map(ADJUDICATED);
  const remainingKeepEn = new Map(KEEP_EN);
  const unadjudicated = [];
  const reportOnly = [];
  const keepEn = [];
  for (const f of findings) {
    const key = findingKey(f);
    const keepCount = remainingKeepEn.get(key) ?? 0;
    if (keepCount > 0) {
      remainingKeepEn.set(key, keepCount - 1);
      keepEn.push(f);
      continue;
    }
    const count = remaining.get(key) ?? 0;
    if (REPORT_ONLY_RULES.has(f.rule)) {
      reportOnly.push(f);
    } else if (count > 0) {
      remaining.set(key, count - 1);
    } else {
      unadjudicated.push(f);
    }
  }
  const stale = [
    ...[...remaining.entries()].filter(([, n]) => n > 0).map(([key]) => key),
    ...[...remainingKeepEn.entries()].filter(([, n]) => n > 0).map(([key]) => key),
  ];
  return { unadjudicated, stale, reportOnly, keepEn };
}

function walkSourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__snapshots__') continue;
      walkSourceFiles(full, out);
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.(test|spec)\.(ts|tsx)$/.test(entry.name) &&
      !entry.name.endsWith('.d.ts')
    ) {
      out.push(full);
    }
  }
  return out;
}

function lastTagSegment(name) {
  const parts = name.split('.');
  return parts[parts.length - 1];
}

function analyzeFile(filePath) {
  const findings = [];
  const text = fs.readFileSync(filePath, 'utf8');
  // .tsx -> TSX (JSX syntax); .ts -> TS (no JSX; parses <Type> casts correctly
  // instead of misreading them as JSX). The JSX rules (R1/R2/R4) find nothing
  // in pure .ts files either way; R3/R5 are the rules that matter there.
  const isTsx = filePath.endsWith('.tsx');
  const sourceFile = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    isTsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const rel = path.relative(ROOT, filePath);

  const push = (rule, node, snippet) => {
    const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
    findings.push({ rule, file: rel, line: line + 1, snippet: snippet.slice(0, 120) });
  };

  const isTranslatorCall = (node) =>
    ts.isCallExpression(node) && ts.isIdentifier(node.expression) && TRANSLATORS.has(node.expression.text);

  // an argument counts as translated if it is a translator call, a known
  // wrapper (identifier or call), or a ternary whose both branches are
  const isTranslatedArgument = (node) => {
    if (isTranslatorCall(node)) return true;
    if (
      (ts.isIdentifier(node) && KNOWN_TRANSLATED_WRAPPERS.has(node.text)) ||
      (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && KNOWN_TRANSLATED_WRAPPERS.has(node.expression.text))
    ) {
      return true;
    }
    if (ts.isConditionalExpression(node)) {
      return isTranslatedArgument(node.whenTrue) && isTranslatedArgument(node.whenFalse);
    }
    return false;
  };

  // R5 extension helper: scan an object literal bound to an errors-ish target
  // for raw prose string values — the object-literal/spread assignment form
  // (errors = { ...errors, title: '...' }) and the declaration form
  // (const error = { message: '...' }) that the PropertyAccess-only check
  // below misses. Nested object literals recurse (TemplateForm's
  // index_set_config). Translated values are t()/translate() CallExpressions,
  // not StringLiterals, so they skip naturally; spread elements are skipped.
  const scanErrorObjectLiteral = (objNode, contextText) => {
    for (const prop of objNode.properties) {
      if (!ts.isPropertyAssignment(prop)) continue; // skips ...spread elements
      const init = prop.initializer;
      if (ts.isObjectLiteralExpression(init)) {
        scanErrorObjectLiteral(init, contextText);
        continue;
      }
      if ((ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) && /[A-Za-z]{3,}/.test(init.text)) {
        const propName = ts.isIdentifier(prop.name) ? prop.name.text : prop.name.getText();
        push('R5 raw-ts-validation-string', prop, `${contextText}.{${propName}}='${init.text.slice(0, 50)}'`);
      }
    }
  };

  const visit = (node) => {
    // R1: raw JSX text inside display components
    if (ts.isJsxText(node)) {
      const parent = node.parent;
      if (parent && ts.isJsxElement(parent)) {
        const tag = lastTagSegment(parent.openingElement.tagName.getText());
        if (DISPLAY_COMPONENTS.has(tag) && /[A-Za-z]{2,}/.test(node.getText())) {
          const trimmed = node.getText().trim();
          if (trimmed) push('R1 raw-jsx-text', node, `<${tag}>${trimmed}</${tag}>`);
        }
      }
    }

    // R2: literals in display-ish props
    if (ts.isJsxAttribute(node) && node.initializer) {
      const attrName = node.name.getText();
      // unbraced string attributes (title="…") carry a StringLiteral directly;
      // they were invisible while the check required a JsxExpression wrapper
      const bare = ts.isStringLiteral(node.initializer) ? node.initializer : null;
      const expr = ts.isJsxExpression(node.initializer) ? node.initializer.expression : null;
      // 2026-12-26 hardening: the unbraced scope is the full DISPLAY_PROPS
      // list, not just title/aria-label/placeholder — a future label="raw"
      // would otherwise slip past both the static and runtime layers (Mantine
      // tooltips render their portal on hover only).
      if (bare && DISPLAY_PROPS.has(attrName) && /[A-Za-z]{2,}/.test(bare.text)) {
        push('R2 raw-prop-literal', node, `${attrName}=${bare.text.slice(0, 60)}`);
      }
      if (expr && ts.isStringLiteral(expr)) {
        if (DISPLAY_PROPS.has(attrName) && /[A-Za-z]{2,}/.test(expr.text)) {
          push('R2 raw-prop-literal', node, `${attrName}=${expr.text.slice(0, 60)}`);
        }
      }
      if (expr && (ts.isTemplateExpression(expr) || ts.isNoSubstitutionTemplateLiteral(expr))) {
        const literalText = expr.getText();
        const skip = SKIP_TEMPLATE_PROPS.has(attrName) || attrName.startsWith('data-');
        if (!skip && (PROSE_IN_ATTR.test(literalText) || (DISPLAY_PROPS.has(attrName) && LONG_WORD.test(literalText)))) {
          push('R2 raw-prop-literal', node, `${attrName}=${literalText.slice(0, 80)}`);
        }
      }
    }

    // R5: raw string literals assigned to error-ish targets in TS logic
    // (errors.name = '...') — the FleetFormModal class: invisible to R1/R2
    // (JSX scanners) and to the runtime harvest (validation strings render
    // only when validation fires). Narrow by design: property-access LHS on
    // an errors-ish object or an error-ish property, literal RHS.
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      const lhs = node.left;
      const rhs = node.right;
      if (ts.isPropertyAccessExpression(lhs) && (ts.isStringLiteral(rhs) || ts.isNoSubstitutionTemplateLiteral(rhs))) {
        const objName = lhs.expression.getText();
        const propName = lhs.name.text;
        if ((/^errors?$/i.test(objName) || /error/i.test(propName)) && /[A-Za-z]{3,}/.test(rhs.text)) {
          push('R5 raw-ts-validation-string', node, `${lhs.getText()}=${rhs.text.slice(0, 60)}`);
        }
      } else if (ts.isIdentifier(lhs) && /^errors?$/i.test(lhs.text) && ts.isObjectLiteralExpression(rhs)) {
        // object-literal/spread assignment form: errors = { ...errors, title: '...' }
        scanErrorObjectLiteral(rhs, lhs.text);
      }
    }

    // R5 extension: variable-declaration form — const error = { message: '...' }
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      /^errors?$/i.test(node.name.text) &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      scanErrorObjectLiteral(node.initializer, node.name.text);
    }

    // R5 extension: return-form validation messages — `return { message: '...' }`
    // and conditional returns (`return cond ? {} : { message: '...' }`). The only
    // instances in the tree were AggregationExpressionValidation's (already
    // wrapped); this closes the class for future regressions. Narrow by design:
    // message/error properties with raw literal values, in a return position
    // (directly or via a conditional/parenthesized branch) only.
    if (ts.isObjectLiteralExpression(node)) {
      let parent = node.parent;
      let inReturn = false;
      while (parent) {
        if (ts.isReturnStatement(parent)) {
          inReturn = true;
          break;
        }
        if (ts.isConditionalExpression(parent) || ts.isParenthesizedExpression(parent)) {
          parent = parent.parent;
          continue;
        }
        break;
      }
      if (inReturn) {
        for (const prop of node.properties) {
          if (
            ts.isPropertyAssignment(prop) &&
            /^message$|^error$/i.test(ts.isIdentifier(prop.name) ? prop.name.text : '') &&
            (ts.isStringLiteral(prop.initializer) || ts.isNoSubstitutionTemplateLiteral(prop.initializer)) &&
            /[A-Za-z]{3,}/.test(prop.initializer.text)
          ) {
            push(
              'R5 raw-ts-validation-string',
              prop,
              `return.{${prop.name.getText()}}='${prop.initializer.text.slice(0, 50)}'`,
            );
          }
        }
      }
    }

    // R4: prose JSX text interleaved with {expression} children
    if (ts.isJsxText(node)) {
      const text = node.getText().trim();
      const words = text.split(/\s+/).filter((w) => R4_WORD.test(w));
      if (words.length >= 3 && !R4_CODE.test(text) && R4_CHARSET.test(text)) {
        const parent = node.parent;
        if (parent && ts.isJsxElement(parent) && parent.children.some((k) => ts.isJsxExpression(k))) {
          push('R4 interpolated-jsx-text', node, text.slice(0, 80));
        }
      }
    }

    // R3: untranslated native dialogs
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText();
      if (/^(window\.)?(confirm|alert)$/.test(callee)) {
        const first = node.arguments[0];
        if (first && !isTranslatedArgument(first)) {
          push('R3 native-dialog', node, `${callee}(${first.getText().slice(0, 80)})`);
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  ts.forEachChild(sourceFile, visit);
  return findings;
}

function findRawStrings() {
  const findings = [];
  for (const file of walkSourceFiles(SRC_DIR).sort()) {
    findings.push(...analyzeFile(file));
  }
  return findings;
}

if (require.main === module) {
  /* eslint-disable no-console */
  const findings = findRawStrings();
  const { unadjudicated, stale, reportOnly, keepEn } = adjudicate(findings);
  const byRule = findings.reduce((acc, f) => {
    (acc[f.rule] = acc[f.rule] || []).push(f);
    return acc;
  }, {});
  for (const [rule, items] of Object.entries(byRule).sort()) {
    console.log(`\n${rule}: ${items.length}`);
    for (const item of items) {
      console.log(`  ${item.file}:${item.line}  ${item.snippet}`);
    }
  }
  if (findings.length === 0) console.log('rawStrings: no findings');
  const gated = findings.filter((f) => !REPORT_ONLY_RULES.has(f.rule));
  console.log(
    `\ntotal: ${findings.length}  (gated: ${gated.length}, adjudicated: ${gated.length - unadjudicated.length}, kept-en: ${keepEn.length}, unadjudicated: ${unadjudicated.length}, stale: ${stale.length}, report-only: ${reportOnly.length})`,
  );
  for (const key of stale) console.log(`  STALE adjudication (no longer matches): ${key}`);
  if (reportOnly.length) {
    console.log(`\nREPORT-ONLY backlog: ${reportOnly.length} findings (promotion gate: burn to zero)`);
    for (const f of reportOnly.slice(0, 12)) console.log(`  R4 ${f.file}:${f.line}  ${f.snippet}`);
  }
  /* eslint-enable no-console */
  process.exit(process.argv.includes('--strict') && (unadjudicated.length > 0 || stale.length > 0) ? 1 : 0);
}

module.exports = { findRawStrings, adjudicate, ADJUDICATED, KEEP_EN };

// Detector for the "translate(variable)" blind spot (STATUS.md, "Known tooling
// limits"): the missing-key sweep only sees translate('literal') call sites, so
// ids reached through a constant — the shape behind the Unsaved View incident
// and bug class 1 — were never checked. This script closes that hole:
//
//   1. scan src/**\/*.{ts,tsx} for translate(CONST) / t(CONST) / CONST[key]
//      call sites where the first argument is an UPPER_SNAKE constant;
//   2. resolve each constant's declaration (const / enum) anywhere in src;
//   3. extract the string-literal members of the initializer;
//   4. report members missing from the merged en-US catalog (ids ARE the
//      English source string, so en-US membership is the check).
//
// Known limits (audit tool, not a compiler):
//   - initializers built from runtime data (server values, spreads, function
//     calls) yield no members; those constants are listed under `dynamic`;
//   - template literals containing ${} are skipped;
//   - matches inside comments/strings are not filtered out — triage by hand.
//
// Usage:
//   node dev/i18n/variableIds.js          # human-readable report
//   node dev/i18n/variableIds.js --json   # machine-readable
// The CI gate is src/i18n/variableIds.test.ts, which asserts `gaps` is empty.
const fs = require('fs');
const path = require('path');
const { loadLocale, ROOT } = require('./catalog');

const SRC_DIR = path.join(ROOT, 'src');
const MAX_INITIALIZER = 4000;

// translate(CONST) / translate(CONST[...]) / t(CONST) / t(CONST[...])
const CALL_RE = /\b(?:translate|t)\(\s*([A-Z][A-Z0-9_]{2,})\s*(\[|\))/g;
const CONST_DECL_RE = /(?:export\s+)?(?:const|let|var)\s+([A-Z][A-Z0-9_]{2,})\s*(?::[^=;\n]+)?=\s*/g;
const ENUM_DECL_RE = /(?:export\s+)?(?:const\s+)?enum\s+([A-Z][A-Z0-9_]{2,})\s*\{/g;

function walkSourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__snapshots__') continue;
      walkSourceFiles(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      out.push(full);
    }
  }
  return out;
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

// Capture a declaration initializer: bracket-matched when it starts with a
// bracket/quote, otherwise up to the terminating `;` (capped, newline-tolerant).
function captureInitializer(text, from) {
  const start = from;
  let i = from;
  const stack = [];
  let quote = null;
  let blankLines = 0;
  while (i < text.length && i - start < MAX_INITIALIZER) {
    const c = text[i];
    if (quote) {
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (c === quote) {
        quote = null;
        if (stack.length === 0 && c !== '`') {
          i += 1;
          return text.slice(start, i);
        }
      }
      i += 1;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      i += 1;
      continue;
    }
    if (c === '(' || c === '[' || c === '{') {
      stack.push(c);
      i += 1;
      continue;
    }
    if (c === ')' || c === ']' || c === '}') {
      if (stack.length > 0) stack.pop();
      i += 1;
      if (stack.length === 0) return text.slice(start, i);
      continue;
    }
    if (c === ';' && stack.length === 0) {
      i += 1;
      return text.slice(start, i);
    }
    if (c === '\n') {
      blankLines += 1;
      if (stack.length === 0 && blankLines > 1) break;
    } else if (c !== ' ' && c !== '\t' && c !== '\r') {
      blankLines = 0;
    }
    i += 1;
  }
  return text.slice(start, i);
}

function unescape(s) {
  return s.replace(/\\(['"\\`])/g, '$1');
}

function extractStringLiterals(text) {
  // Quote-aware single pass. The old per-quote regexes ran independently, so an
  // apostrophe inside a double-quoted string (e.g. "You don't …") was read as a
  // single-quote delimiter and paired with the next entry's apostrophe, reporting
  // garbage as a missing id. English message ids are full of such apostrophes, so
  // this must not mis-delimit. Template literals are still skipped when they
  // contain `$` (i.e. `${…}` interpolation), matching the documented limit; the
  // member set for correctly-quoted code is unchanged, only the order (source
  // order now) — gaps are checked against a Set, so order is irrelevant.
  const members = [];
  let i = 0;
  let quote = null;
  let buf = '';
  while (i < text.length) {
    const c = text[i];
    if (quote) {
      if (c === '\\') {
        buf += c + (text[i + 1] ?? '');
        i += 2;
        continue;
      }
      if (c === quote) {
        if (quote !== '`' || !buf.includes('$')) members.push(unescape(buf));
        quote = null;
        buf = '';
        i += 1;
        continue;
      }
      buf += c;
      i += 1;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      i += 1;
      continue;
    }
    i += 1;
  }
  return members;
}

function extractEnumMembers(body) {
  const members = [];
  const re = /=\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g;
  let m;
  while ((m = re.exec(body))) members.push(unescape(m[1] ?? m[2]));
  return members;
}

function findConstantIdGaps() {
  const catalogKeys = new Set(Object.keys(loadLocale('en-US')));
  const files = walkSourceFiles(SRC_DIR);
  const contents = new Map(files.map((f) => [f, fs.readFileSync(f, 'utf8')]));

  // declaration index: NAME -> [{ file, line, members, kind }]
  const decls = new Map();
  const addDecl = (name, file, line, members, kind) => {
    if (!decls.has(name)) decls.set(name, []);
    decls.get(name).push({ file: path.relative(ROOT, file), line, members, kind });
  };
  for (const [file, text] of contents) {
    CONST_DECL_RE.lastIndex = 0;
    let m;
    while ((m = CONST_DECL_RE.exec(text))) {
      const init = captureInitializer(text, m.index + m[0].length);
      addDecl(m[1], file, lineOf(text, m.index), extractStringLiterals(init), 'const');
    }
    ENUM_DECL_RE.lastIndex = 0;
    while ((m = ENUM_DECL_RE.exec(text))) {
      const body = captureInitializer(text, m.index + m[0].length);
      addDecl(m[1], file, lineOf(text, m.index), extractEnumMembers(body), 'enum');
    }
  }

  // call sites
  const callSites = new Map(); // NAME -> [{ file, line }]
  for (const [file, text] of contents) {
    CALL_RE.lastIndex = 0;
    let m;
    while ((m = CALL_RE.exec(text))) {
      const name = m[1];
      if (!callSites.has(name)) callSites.set(name, []);
      callSites.get(name).push({ file: path.relative(ROOT, file), line: lineOf(text, m.index) });
    }
  }

  const gaps = [];
  const unresolved = [];
  const dynamic = [];
  for (const [name, sites] of [...callSites].sort()) {
    const declarations = decls.get(name) ?? [];
    if (declarations.length === 0) {
      unresolved.push({ constant: name, usedAt: sites });
      continue;
    }
    const members = [...new Set(declarations.flatMap((d) => d.members))];
    if (members.length === 0) {
      dynamic.push({ constant: name, usedAt: sites, declaredAt: declarations[0] });
      continue;
    }
    const missing = members.filter((id) => !catalogKeys.has(id));
    if (missing.length > 0) {
      gaps.push({ constant: name, usedAt: sites, declaredAt: declarations[0], missing });
    }
  }

  return { gaps, unresolved, dynamic, callSiteCount: [...callSites.values()].flat().length };
}

function formatReport({ gaps, unresolved, dynamic, callSiteCount }) {
  const lines = [];
  lines.push(`translate(variable) call sites: ${callSiteCount}`);
  if (gaps.length === 0) lines.push('GAPS: none — every constant member resolves in the en-US catalog.');
  for (const g of gaps) {
    lines.push('');
    lines.push(`MISSING  ${g.constant}  (declared ${g.declaredAt.file}:${g.declaredAt.line})`);
    for (const site of g.usedAt) lines.push(`  used at ${site.file}:${site.line}`);
    for (const id of g.missing) lines.push(`  missing id: ${JSON.stringify(id)}`);
  }
  if (unresolved.length > 0) {
    lines.push('');
    lines.push(`UNRESOLVED declarations (${unresolved.length}) — constant not found in src, check by hand:`);
    for (const u of unresolved) lines.push(`  ${u.constant}  used at ${u.usedAt[0].file}:${u.usedAt[0].line}`);
  }
  if (dynamic.length > 0) {
    lines.push('');
    lines.push(`DYNAMIC (${dynamic.length}) — initializer yields no string literals, check by hand:`);
    for (const d of dynamic) lines.push(`  ${d.constant}  declared ${d.declaredAt.file}:${d.declaredAt.line}`);
  }
  return lines.join('\n');
}

if (require.main === module) {
  const result = findConstantIdGaps();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatReport(result));
  }
  const strict = process.argv.includes('--strict');
  process.exit(strict && (result.gaps.length > 0 || result.unresolved.length > 0) ? 1 : 0);
}

module.exports = { findConstantIdGaps, formatReport };

// Dead-key sweep (report-only): catalog keys whose exact string never appears
// as a string literal in production source. The membership heuristic (not
// call-site analysis) catches every indirection that feeds t(): constants
// (t(UPDATE_WIDGET_BTN_TEXT)), arrays (t(item)), registries (entityCreator
// titles). A key missing from production literals is either truly dead, or
// referenced only via dynamic composition the scanner cannot see (backend
// data, template-built ids) — triage the report before deleting anything.
// Test-only usage is reported separately: with id-as-message fallback such a
// key still "works" in tests, so it is dead weight in production but must not
// be deleted blindly. Usage: node dev/i18n/deadKeys.js [--json]
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const { ROOT } = require('./catalog');

const SRC_DIR = path.join(ROOT, 'src');
const MESSAGES_DIR = path.join(SRC_DIR, 'i18n', 'messages');

const isTestFile = (f) => /\.test\.|__tests__|\.stories\./.test(f);

function collectLiterals(file) {
  const out = [];
  const text = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      out.push(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      walk(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

// Files with t()/translate() calls whose argument is NOT a string literal:
// these consume backend data (role descriptions, config-schema labels, …)
// through dynamic ids, so literal membership cannot prove their catalog keys
// dead. Reported as a warning next to the dead list.
function dynamicConsumerFiles() {
  const hits = new Map();
  for (const file of walk(SRC_DIR)) {
    if (isTestFile(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        (node.expression.text === 't' || node.expression.text === 'translate') &&
        node.arguments.length > 0 &&
        !ts.isStringLiteral(node.arguments[0]) &&
        !ts.isNoSubstitutionTemplateLiteral(node.arguments[0])
      ) {
        const rel = path.relative(ROOT, file);
        hits.set(rel, (hits.get(rel) || 0) + 1);
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  return hits;
}

function main() {
  const ids = new Set();
  for (const f of fs.readdirSync(MESSAGES_DIR + '/en-US')) {
    if (!f.endsWith('.json')) continue;
    for (const k of Object.keys(JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, 'en-US', f), 'utf8')))) ids.add(k);
  }
  const prod = new Set();
  const testOnly = new Set();
  for (const file of walk(SRC_DIR)) {
    const target = isTestFile(file) ? testOnly : prod;
    for (const lit of collectLiterals(file)) {
      if (ids.has(lit)) target.add(lit);
    }
  }
  const dead = [...ids].filter((k) => !prod.has(k));
  const deadTestOnly = dead.filter((k) => testOnly.has(k));
  const deadHard = dead.filter((k) => !testOnly.has(k));
  console.log(`catalog ids: ${ids.size}`);
  console.log(`dead candidates: ${dead.length}  (test-only: ${deadTestOnly.length}, hard-dead: ${deadHard.length})`);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ deadTestOnly, deadHard }, null, 2));
    return;
  }
  for (const k of deadHard.sort()) console.log(`  HARD  ${JSON.stringify(k)}`);
  for (const k of deadTestOnly.sort()) console.log(`  TEST  ${JSON.stringify(k)}`);
  const dyn = dynamicConsumerFiles();
  if (dyn.size) {
    console.log(`\nWARNING ${dyn.size} files call t()/translate() with non-literal ids (backend-data consumption - literal membership cannot prove their keys dead):`);
    for (const [f, n] of [...dyn.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${n}x ${f}`);
  }
}

main();

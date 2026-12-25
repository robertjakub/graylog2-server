// Codemod for the R1 leak shape (dev/i18n/rawStrings.js): wrap raw JSX text
// nodes inside display components with translate('...') — but ONLY when the
// text is an existing en-US catalog key. Unknown texts (missing keys,
// fragments, proper nouns, entities) are left untouched and reported as
// deferred, so a run can never invent a key or translate a fragment blindly.
//
// Why translate and not the t() hook: translate is module-level — there is no
// hook scope to get wrong (the R3 batch hit exactly that), and ConfirmDialog
// already establishes translate() inside component code. Files missing the
// import get it added; prettier + eslint --fix normalize afterwards.
//
// Usage:
//   node dev/i18n/fixRawLabels.js           # dry run: report what would change
//   node dev/i18n/fixRawLabels.js --apply   # rewrite files in place
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const { ROOT, loadLocale } = require('./catalog');

const SRC_DIR = path.join(ROOT, 'src');
const TRANSLATE_IMPORT = "import { translate } from 'i18n/translate';";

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

const catalogKeys = new Set(Object.keys(loadLocale('en-US')));

function walkSourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__snapshots__') continue;
      walkSourceFiles(full, out);
    } else if (/\.(tsx)$/.test(entry.name) && !entry.name.endsWith('.test.tsx')) {
      out.push(full);
    }
  }
  return out;
}

function lastTagSegment(name) {
  const parts = name.split('.');
  return parts[parts.length - 1];
}

function processFile(filePath, apply) {
  const text = fs.readFileSync(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const rel = path.relative(ROOT, filePath);
  const edits = [];
  const deferred = [];

  const visit = (node) => {
    if (ts.isJsxText(node)) {
      const parent = node.parent;
      if (parent && ts.isJsxElement(parent)) {
        const tag = lastTagSegment(parent.openingElement.tagName.getText());
        if (DISPLAY_COMPONENTS.has(tag)) {
          const trimmed = node.getText().trim();
          if (trimmed && /[A-Za-z]{2,}/.test(trimmed)) {
            if (catalogKeys.has(trimmed)) {
              edits.push({
                start: node.getStart(sourceFile),
                end: node.getEnd(),
                replacement: `{translate(${JSON.stringify(trimmed)})}`,
              });
            } else {
              deferred.push({ file: rel, text: trimmed });
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(sourceFile, visit);

  if (apply && edits.length > 0) {
    // apply in reverse so earlier offsets stay valid
    edits.sort((a, b) => b.start - a.start);
    let out = text;
    for (const edit of edits) {
      out = out.slice(0, edit.start) + edit.replacement + out.slice(edit.end);
    }
    if (!/from 'i18n\/translate'/.test(out)) {
      const lines = out.split('\n');
      let lastImport = -1;
      for (let i = 0; i < lines.length; i += 1) {
        if (/^import .*;$/.test(lines[i].trim())) lastImport = i;
      }
      lines.splice(lastImport + 1, 0, TRANSLATE_IMPORT);
      out = lines.join('\n');
    }
    fs.writeFileSync(filePath, out);
  }

  return { edits: edits.length, deferred };
}

const apply = process.argv.includes('--apply');
let totalEdits = 0;
const deferredByFile = new Map();

for (const file of walkSourceFiles(SRC_DIR).sort()) {
  const result = processFile(file, apply);
  totalEdits += result.edits;
  for (const item of result.deferred) {
    if (!deferredByFile.has(item.file)) deferredByFile.set(item.file, []);
    deferredByFile.get(item.file).push(item.text);
  }
}

/* eslint-disable no-console */
console.log(`${apply ? 'APPLIED' : 'WOULD APPLY'}: ${totalEdits} label wrap(s)`);
const deferredUnique = [...new Set([...deferredByFile.values()].flat())];
console.log(`DEFERRED (not a catalog key — needs a key or adjudication): ${deferredUnique.length} unique text(s)`);
for (const text of deferredUnique.sort()) console.log(`  ${JSON.stringify(text)}`);
/* eslint-enable no-console */

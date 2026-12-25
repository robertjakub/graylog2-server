// Derives a catalog for a *derived locale* from a source locale.
//
// Derived locales (en-GB today; pt-PT from pt-BR later, per the locale-tier
// roadmap in src/i18n/IDEAs.md) share the source terminology and differ only
// in spelling. Date order is NOT a catalog concern — it lives in the locale
// mapping in dateFnsLocale.ts / momentLocale.ts (en-GB maps date-fns to
// `enGB`, which is day-first; moment's `en` fallback already is).
//
// The script copies the source catalog file-by-file and applies the explicit
// US->GB conversion table below to the *values*. Keys are never touched: ids
// are the English source strings, and the parity/order gates compare against
// en-US. Every applied change is printed for human review — a derived catalog
// is only as good as its conversion table.
//
// Rules:
//   - whole-word matches, case preserved (Color -> Colour)
//   - {placeholder} regions are masked — identifiers like {licenseLink} are
//     never rewritten
//   - deliberately conservative: feature names (Analyzer), product concepts
//     (capitalized "License usage") and verb forms identical in British
//     English (licensed/licensing) are intentionally NOT in the table
//
// Usage: node dev/i18n/deriveCatalog.js <source-locale> <target-locale>
const fs = require('fs');
const path = require('path');
const { MESSAGES_DIR, DOMAIN_ORDER } = require('./catalog');

const SPELLING_MAP = [
  ['color', 'colour'],
  ['colors', 'colours'],
  ['colored', 'coloured'],
  ['coloring', 'colouring'],
  ['Color', 'Colour'],
  ['Colors', 'Colours'],
  ['Colored', 'Coloured'],
  ['Coloring', 'Colouring'],
  ['organize', 'organise'],
  ['organizes', 'organises'],
  ['organized', 'organised'],
  ['organizing', 'organising'],
  ['organization', 'organisation'],
  ['organizations', 'organisations'],
  ['Organization', 'Organisation'],
  ['Organizations', 'Organisations'],
  ['analyze', 'analyse'],
  ['analyzes', 'analyses'],
  ['analyzed', 'analysed'],
  ['analyzing', 'analysing'],
  // noun only, lowercase only: the verb forms (licensed, licensing) are identical
  // in British English, and capitalized "License" is a product concept ("License
  // usage") that stays English by decision — do NOT make this entry case-insensitive
  ['license', 'licence'],
  ['licenses', 'licences'],
  ['catalog', 'catalogue'],
  ['catalogs', 'catalogues'],
  ['canceled', 'cancelled'],
];

// capture group required: String.split keeps the delimiters at odd indices,
// which is what protects {placeholder} regions from conversion
const PLACEHOLDER_RE = /(\{[^}]*\})/g;

function convertValue(value) {
  let changed = false;
  // split keeps the placeholders at odd indices; only even (prose) parts convert
  const parts = value.split(PLACEHOLDER_RE);
  const converted = parts.map((part, index) => {
    if (index % 2 === 1) return part;
    let out = part;
    for (const [us, gb] of SPELLING_MAP) {
      const re = new RegExp(`\\b${us}\\b`, 'g');
      out = out.replace(re, (match) => {
        changed = true;
        return match[0] === match[0].toUpperCase() ? gb[0].toUpperCase() + gb.slice(1) : gb;
      });
    }
    return out;
  });
  return { value: converted.join(''), changed };
}

const [source, target] = process.argv.slice(2);
if (!source || !target) {
  console.error('usage: node dev/i18n/deriveCatalog.js <source-locale> <target-locale>');
  process.exit(2);
}

const srcDir = path.join(MESSAGES_DIR, source);
const dstDir = path.join(MESSAGES_DIR, target);
fs.mkdirSync(dstDir, { recursive: true });

const changes = [];
for (const domain of DOMAIN_ORDER) {
  const file = `${domain}.json`;
  const srcPath = path.join(srcDir, file);
  if (!fs.existsSync(srcPath)) {
    console.error(`missing ${file} in ${source}`);
    process.exit(1);
  }
  const catalog = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
  let fileChanged = false;
  for (const [key, value] of Object.entries(catalog)) {
    const result = convertValue(value);
    if (result.changed) {
      changes.push({ domain, key, from: value, to: result.value });
      catalog[key] = result.value;
      fileChanged = true;
    }
  }
  fs.writeFileSync(path.join(dstDir, file), `${JSON.stringify(catalog, null, 2)}\n`);
  console.log(`${fileChanged ? 'CHANGED' : 'copy   '} ${file}`);
}

console.log('');
console.log(`${changes.length} value change(s):`);
for (const change of changes) {
  console.log(`  [${change.domain}] ${change.key}`);
  console.log(`    - ${change.from}`);
  console.log(`    + ${change.to}`);
}

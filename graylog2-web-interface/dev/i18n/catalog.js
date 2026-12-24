// Shared loader for the split message catalogs.
//
// Merges src/i18n/messages/<locale>/*.json in the fixed DOMAIN_ORDER used by
// src/i18n/messages/index.ts, so a script sees exactly the catalog the app sees.
//
// NOTE: the catalog *quality* gates (parity, placeholders, ICU escapes,
// apostrophes, render) live in src/i18n/catalogGates.test.ts and run in CI.
// The scripts here are the ones that need a live app or a human reading output.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const MESSAGES_DIR = path.join(ROOT, 'src', 'i18n', 'messages');

const DOMAIN_ORDER = [
  'common',
  'server',
  'search',
  'indices',
  'events',
  'datanode',
  'collectors',
  'integrations',
  'pages',
  'lookup-tables',
  'inputs-outputs',
  'users-auth',
  'system-config',
  'streams',
  'pipelines-rules',
  'content-packs',
  'sidecars',
  'preflight',
];

function loadLocale(locale) {
  const dir = path.join(MESSAGES_DIR, locale);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  const ordered = [
    ...DOMAIN_ORDER.filter((d) => files.includes(`${d}.json`)),
    ...files.filter((f) => !DOMAIN_ORDER.includes(path.basename(f, '.json'))).map((f) => path.basename(f, '.json')),
  ];
  const merged = {};
  for (const domain of ordered)
    Object.assign(merged, JSON.parse(fs.readFileSync(path.join(dir, `${domain}.json`), 'utf8')));
  return merged;
}

module.exports = { loadLocale, MESSAGES_DIR, DOMAIN_ORDER, ROOT };

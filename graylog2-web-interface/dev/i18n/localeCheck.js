const { createIntl, createIntlCache } = require('react-intl');
const fs = require('fs');
const path = require('path');
const { loadLocale, MESSAGES_DIR, DOMAIN_ORDER } = require('./catalog');

const locale = 'fr-FR';
const cat = loadLocale(locale);
const cache = createIntlCache();
const intl = createIntl(
  {
    locale,
    messages: cat,
    onError: (e) => {
      throw e;
    },
  },
  cache,
);

const PLURAL_OK = new Set(['one', 'other', 'few', 'many', 'zero', 'two']);
function autoValues(msg) {
  const values = {};
  const re = /\{\s*([A-Za-z_][A-Za-z0-9_]*)/g;
  let m;
  while ((m = re.exec(String(msg)))) {
    const name = m[1];
    if (PLURAL_OK.has(name)) continue;
    values[name] = /\b(count|total|n|maxLength|failed)\b/.test(name) ? 3 : 'X-' + name;
  }
  values.count = 3;
  return values;
}

// per-domain coverage vs en-US
const enDir = path.join(MESSAGES_DIR, 'en-US');
let totalFr = 0;
const missing = [];
for (const d of DOMAIN_ORDER) {
  const p = path.join(MESSAGES_DIR, 'fr-FR', `${d}.json`);
  if (!fs.existsSync(p)) {
    missing.push(d);
    continue;
  }
  const fr = JSON.parse(fs.readFileSync(p, 'utf8'));
  const en = JSON.parse(fs.readFileSync(path.join(enDir, `${d}.json`), 'utf8'));
  const ek = Object.keys(en),
    fk = Object.keys(fr);
  totalFr += fk.length;
  const orderOk = JSON.stringify(ek) === JSON.stringify(fk);
  console.log(`${orderOk ? 'OK ' : 'BAD'} ${d.padEnd(16)} en=${ek.length} fr=${fk.length}`);
}
console.log('---');
console.log('missing domains:', missing.join(', ') || '(none)');
console.log('fr total keys:', totalFr);

let checked = 0;
const threw = [];
const leaked = [];
for (const [id, msg] of Object.entries(cat)) {
  checked++;
  try {
    const out = String(intl.formatMessage({ id, defaultMessage: String(msg) }, autoValues(msg)));
    const leftover = out.match(/\{[A-Za-z_][A-Za-z0-9_]*\}/g);
    if (leftover) leaked.push({ id: id.slice(0, 70), leftover: leftover.slice(0, 3) });
  } catch (e) {
    threw.push({ id: id.slice(0, 70), err: String(e.message).slice(0, 140) });
  }
}
console.log('fr messages checked:', checked);
console.log('THREW:', threw.length);
for (const t of threw.slice(0, 15)) console.log('   ', t.id, '|', t.err);
console.log('LEAKED placeholder:', leaked.length);
for (const l of leaked.slice(0, 15)) console.log('   ', l.id, JSON.stringify(l.leftover));

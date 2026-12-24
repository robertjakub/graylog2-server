// Polish terminology-consistency audit.
//
// This exists because of a specific failure mode that no other tool here can
// catch: the SAME English term rendered two different ways inside one catalog.
// That is what `pauzować` (a loanword) vs `wstrzymać` (the established term)
// was -- both are valid Polish, the string is individually fine, and the only
// defect is that the UI contradicts itself between the dialog and the button
// that opened it.
//
// Method: for a seed English term, collect every catalog message whose EN value
// contains it, then tally the Polish content words that appear across those
// values. A term with one established translation should produce one dominant
// candidate; several candidates of similar frequency mean the catalog is
// inconsistent, and the list is what a reviewer needs to see.
//
// It cannot decide which candidate is correct -- that needs a native speaker.
// What it does is turn "somewhere in 4,800 strings there is a wrong word" into
// "here are the 4 candidates, pick one".
//
// Usage:
//   NODE_PATH="$PWD/node_modules" node dev/i18n/termAudit.js                 # pl-PL
//   NODE_PATH="$PWD/node_modules" node dev/i18n/termAudit.js pause input     # narrow terms
//   NODE_PATH="$PWD/node_modules" node dev/i18n/termAudit.js --locale=de-DE
//
// Locale-parameterised on purpose: every shipped language gets a human pass, and
// more may be added, so the shortlist has to be generatable per language rather
// than being a Polish-only tool that merely looks general.
const fs = require('fs');
const path = require('path');

const BASE = path.join(__dirname, '..', '..', 'src', 'i18n', 'messages');

const load = (locale) => {
  const out = {};
  for (const f of fs.readdirSync(path.join(BASE, locale))) {
    Object.assign(out, JSON.parse(fs.readFileSync(path.join(BASE, locale, f), 'utf8')));
  }
  return out;
};
const STOP_WORDS = {
  'pl-PL': new Set(
    'i w na z ze do dla czy to jest nie tak albo lub aby sie się jako jak ten ta te tego tej tym tych każdy kazda wszystkie every any all the a an of and or for with from into no yes not can will would should could must may might do does did have has had more most less least only also please note now here there then than when where which what why how each some'.split(' '),
  ),
  'de-DE': new Set(
    'der die das den dem des ein eine einen einer eines und oder für mit von nach aus bei auf ob in im am zum zur als ist sind war waren sein wird werden kann können soll sollte muss müssen darf nicht nur auch schon noch sehr hier dort wann wo wie was wer wenn dann weil dass damit keine kein mein deine wire haben hat hatte haben ihre sein sein ihre wird'.split(' '),
  ),
  'fr-FR': new Set(
    'le la les un une des du au aux et ou pour avec sans dans sur sous par plus moins tout tous toute toutes ce cet cette ces est sont était étaient être a ont avait il elle ils elles ne pas se sa son ses leur leurs que qui dont où quand comment pourquoi chaque some all the a an of and or for with from into no yes not can will would should could must may might do does did have has had'.split(' '),
  ),
};


const LOCALE_ARG = process.argv.find((a) => a.startsWith('--locale='));
const LOCALE = LOCALE_ARG ? LOCALE_ARG.split('=')[1] : 'pl-PL';

if (!STOP_WORDS[LOCALE]) {
  console.error(`No stop-word list for ${LOCALE}. Add one to STOP_WORDS -- without it`);
  console.error('the audit silently compares against the wrong language.');
  process.exit(1);
}

const en = load('en-US');
const pl = load(LOCALE);

// Function words / inflection endings per locale -- not candidates for "the
// translation of X". A single list cannot serve all locales: the Polish list is
// meaningless for German, and shipping only the Polish one would make the tool
// silently PL-only while looking general.

const DEFAULT_TERMS = [
  'pause', 'resume', 'dashboard', 'input', 'output', 'index', 'stream', 'source', 'node',
  'server', 'search', 'filter', 'rule', 'stage', 'pipeline', 'collector', 'sidecar', 'fleet',
  'token', 'user', 'role', 'permission', 'message', 'field', 'value', 'delete', 'create',
  'edit', 'update', 'save', 'remove', 'show', 'hide', 'select', 'view', 'refresh', 'enable',
  'disable', 'default', 'error', 'warning', 'failed', 'active', 'inactive', 'throughput',
  'shard', 'journal', 'buffer', 'extractor', 'converter', 'cache', 'adapter', 'lookup',
  'event', 'alert', 'notification', 'content pack', 'data node',
];

const ARGS = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const terms = ARGS.length ? ARGS : DEFAULT_TERMS;

const wordRe = /[\p{L}]+/gu;
const STOP = STOP_WORDS[LOCALE];
const contentWords = (text) =>
  (text.toLowerCase().match(wordRe) || []).filter((w) => w.length > 3 && !STOP.has(w));

let flagged = 0;
for (const term of terms) {
  const needle = new RegExp('(^|[^\\p{L}])' + term.replace(/ /g, '\\s+') + '($|[^\\p{L}])', 'iu');
  const tally = new Map();
  let hits = 0;

  for (const [k, v] of Object.entries(en)) {
    if (!needle.test(v)) continue;
    const plv = pl[k];
    if (!plv || plv === v) continue; // untranslated or deliberately kept
    hits += 1;
    for (const w of contentWords(plv)) tally.set(w, (tally.get(w) || 0) + 1);
  }

  if (hits < 3) continue; // too few to be meaningful

  const ranked = [...tally.entries()].sort((a, b) => b[1] - a[1]);

  // Collapse inflection before comparing. Polish declines everything, so
  // panel/panelu/paneli and reguly/regul/regule are ONE word. Comparing raw
  // tokens made every term look inconsistent and buried the real signal; a
  // shared 4-character prefix is a crude but effective family key here.
  const families = new Map();
  for (const [w, n] of ranked) {
    const key = w.slice(0, 4);
    const cur = families.get(key) || { count: 0, forms: [] };
    cur.count += n;
    cur.forms.push(w);
    families.set(key, cur);
  }
  const famRanked = [...families.entries()].sort((a, b) => b[1].count - a[1].count);
  const top = famRanked.slice(0, 6).map(([k, v]) => [v.forms.slice(0, 3).join('/'), v.count]);

  const inconsistent = top.length >= 2 && top[0][1] - top[1][1] <= Math.max(2, top[0][1] * 0.4);

  if (inconsistent) {
    flagged += 1;
    console.log(`\n? "${term}"  (${hits} messages)`);
    for (const [w, n] of top) console.log(`    ${String(n).padStart(4)}  ${w}`);
  }
}

// NOTE: an earlier version of this file also tried to detect "English words left
// inside pl-PL values". That is not implementable here without a Polish/English
// dictionary -- with no way to tell `udało` from an English word it reported
// Polish content words as leaks. The sound version of that check (English prose
// in a translated UI) is `sweep.js`, which classifies against the catalog rather
// than guessing from the word shape. Removed rather than shipped broken.

console.log(`\n${flagged} term(s) with competing ${LOCALE} renderings — needs a native to pick.`);
console.log('A high count here is NOT automatically a bug: plurals, declensions and');
console.log('genuine synonym pairs all look like this. It is a shortlist, not a verdict.');

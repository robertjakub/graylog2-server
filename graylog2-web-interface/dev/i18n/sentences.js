const { createIntl, createIntlCache } = require('react-intl');
const { loadLocale } = require('./catalog');

const cache = createIntlCache();
const intls = {};
for (const loc of ['en-US', 'de-DE', 'pl-PL', 'fr-FR'])
  intls[loc] = createIntl({ locale: loc, messages: loadLocale(loc), onError: () => {} }, cache);

// Each case mirrors the exact call site + args the component passes.
const CASES = [
  [
    'FavoriteItemsList',
    'Make any {search} or {dashboard} a favorite to show up here.',
    (t) => ({ search: t('search'), dashboard: t('dashboard') }),
  ],
  [
    'LastOpenList',
    'From now on, whenever you open a saved search/dashboard, it will show up here. In the meantime, you can start a new {search} or {dashboard}.',
    (t) => ({ search: t('search'), dashboard: t('dashboard') }),
  ],
  [
    'Query step 4',
    '4. {share} {shareText} {reuse} by using parameters',
    (t) => ({
      share: t('Share'),
      shareText: t('the dashboard with your colleagues. Prepare it for'),
      reuse: t('reuse'),
    }),
  ],
  ['ViewTitle search', 'Unsaved Search', () => ({})],
  ['ViewTitle dashboard', 'Unsaved Dashboard', () => ({})],
  ['collaborator dashboard', 'Search for a User or Team to add as collaborator on this dashboard.', () => ({})],
  ['RawMessageLoader', 'Select an Input profile from the list below then select an Input.', () => ({})],
  ['auto-refresh state', 'Not updating', () => ({})],
  [
    'msg errors sentence',
    'If Input is running on all nodes, messages are reaching the Input, but some (or all) are showing as Message Errors.',
    () => ({}),
  ],
  [
    'msg errors panel',
    'On Licensed Enterprise clusters, Failure Processing can be enabled to allow storage of messages that error at each stage - input, processing, and writing to the search cluster, along with details of the failure - see the failure_cause and failure_details fields. Navigate to the Message Error panel and click on the message count to examine individual failed messages.',
    () => ({}),
  ],
  [
    'processing pipeline',
    'Messages can fail to process at the Input, at the processing pipeline, or when being indexed to the Search Cluster.',
    () => ({}),
  ],
];

for (const loc of ['fr-FR', 'pl-PL', 'de-DE']) {
  console.log('\n================ ' + loc + ' ================');
  const intl = intls[loc];
  for (const [name, id, mk] of CASES) {
    let out;
    try {
      out = intl.formatMessage(
        { id, defaultMessage: id },
        mk((x) => intl.formatMessage({ id: x, defaultMessage: x })),
      );
    } catch (e) {
      out = 'THREW: ' + e.message;
    }
    console.log('\n[' + name + ']');
    console.log('  ' + String(out));
  }
}

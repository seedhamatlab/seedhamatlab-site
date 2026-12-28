const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const term = (slug) => `/shabdkosh/${slug}/`;
const hindi = [
  ['रेपो रेट', term('repo-rate')],
  ['महंगाई', term('inflation')],
  ['महँगाई', term('inflation')],
  ['मुद्रास्फीति', term('inflation')],
  ['जीएसटी', term('gst')],
  ['जी एस टी', term('gst')],
  ['सिबिल स्कोर', [term('cibil'), term('credit-score')]],
  ['नॉमिनी', term('nominee')],
  ['नोमिनी', term('nominee')],
  ['पासपोर्ट', term('passport')],
  ['बीमा राशि', term('sum-assured')],
  ['पीनल चार्ज', term('penal-charges')],
  ['एमएसएफ', term('msf')],
  ['एम एस एफ', term('msf')],
  ['केवाईसी', term('kyc')],
  ['यूपीआई', term('upi')],
  ['यूपीआई पिन', term('upi-pin')],
  ['आयकर', term('income-tax')],
  ['एफडी', term('fd')],
  ['एफ डी', term('fd')],
  ['म्यूचुअल फंड', term('mutual-fund')],
  ['म्यूचुअल फ़ंड', term('mutual-fund')],
  ['होम लोन', term('home-loan')],
  ['ईएमआई', term('emi')],
  ['बजट', [term('union-budget'), term('budgeting')]],
  ['जीडीपी', term('gdp')],
  ['जी डी पी', term('gdp')],
  ['डिजिटल अरेस्ट', '/p/digital-arrest/'],
  ['क्रेडिट कार्ड', term('credit-card')],
  ['डेबिट कार्ड', term('debit-card')],
  ['होम   लोन', term('home-loan')],
  ['रेपो\tरेट', term('repo-rate')],
  ['एनईएफटी', term('neft')],
  ['एन ई एफ टी', term('neft')],
  ['आरटीजीएस', term('rtgs')],
  ['आर टी जी एस', term('rtgs')],
];

const variants = [
  ['repo rat', term('repo-rate')],
  ['infaltion', term('inflation')],
  ['nomine', term('nominee')],
  ['pasport', term('passport')],
  ['penal charge', term('penal-charges')],
  ['sum asured', term('sum-assured')],
  ['gst ka matlab', term('gst')],
  ['mutal fund', term('mutual-fund')],
  ['hom loan', term('home-loan')],
  ['fixd deposit', term('fd')],
  ['incom tax', term('income-tax')],
  ['digitial arrest', '/p/digital-arrest/'],
  ['kyc kya hai', term('kyc')],
];

// Ordered term, post, and page URLs captured from HEAD ed44d60.
const english = [
  ['otp', [
    ['/shabdkosh/otp/', '/shabdkosh/vishing/', '/shabdkosh/sim-swap/'],
    ['/p/online-fraud-kya-kare/', '/p/ai-encryption-chetavni-sach/', '/p/call-par-otp/'],
    ['/contact/', '/privacy/', '/faq/'],
  ]],
  ['upi pin', [
    ['/shabdkosh/upi-pin/', '/shabdkosh/autopay/', '/shabdkosh/upi-id/'],
    ['/p/online-fraud-kya-kare/', '/p/call-par-otp/', '/p/fake-customer-care/'],
    ['/faq/'],
  ]],
  ['repo', [
    ['/shabdkosh/repo-rate/', '/shabdkosh/cybercrime-gov-in/', '/shabdkosh/suspect-registry/'],
    ['/p/online-fraud-kya-kare/', '/p/credit-report-muft-kaise/', '/p/credit-report-shikayat-kahan/'],
    ['/how-to-check/', '/contact/', '/disclaimer/'],
  ]],
  ['inflation', [
    ['/shabdkosh/inflation/', '/shabdkosh/monetary-policy/', '/shabdkosh/wpi/'],
    [],
    ['/pariksha/'],
  ]],
  ['gst', [
    ['/shabdkosh/gst/', '/shabdkosh/account-aggregator/', '/shabdkosh/direct-indirect-tax/'],
    ['/p/gst-sanshodhan-bill-2026-chhote-dukandar/', '/p/upi-mdr-15-october/'],
    ['/pariksha/', '/shabdkosh/group/budget-tax-law/', '/shabdkosh/category/tax-gst/'],
  ]],
  ['cibil', [
    ['/shabdkosh/cibil/', '/shabdkosh/credit-rating-agency/'],
    ['/p/credit-report-muft-kaise/', '/p/credit-report-shikayat-kahan/', '/p/credit-report-kab-update/'],
    ['/pariksha/'],
  ]],
  ['nominee', [
    ['/shabdkosh/nominee/', '/shabdkosh/legal-heir/', '/shabdkosh/indemnity-bond/'],
    ['/p/epf-e-nomination/'],
    ['/faq/'],
  ]],
  ['passport', [
    ['/shabdkosh/passport/'],
    [],
    [],
  ]],
  ['credit card', [
    ['/shabdkosh/credit-card/', '/shabdkosh/kisan-credit-card/', '/shabdkosh/form-60/'],
    ['/p/credit-report-muft-kaise/', '/p/credit-report-kab-update/', '/p/cibil-galat-entry/'],
    ['/pariksha/'],
  ]],
  ['digital arrest', [
    [],
    ['/p/digital-arrest/'],
    [],
  ]],
];

async function main() {
  const dist = path.resolve(process.argv[2] || path.join(__dirname, '../dist'));
  const index = JSON.parse(fs.readFileSync(path.join(dist, 'search.json'), 'utf8'));
  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const script = html.match(/var SMX=\(function\(\)\{[\s\S]*?\n\}\)\(\);/);
  assert.ok(script, 'Could not find built XSEARCH_JS in index.html');
  const exposed = script[0].replace('return {load:load,fill:fill,', 'return {aliases:QUERY_ALIASES,find:find,load:load,fill:fill,');
  const browser = vm.createContext({
    fetch: async (url) => {
      assert.equal(url, '/search.json');
      return { ok: true, json: async () => index };
    },
  });
  vm.runInContext(exposed, browser);
  const search = browser.SMX;
  assert.equal(typeof search.find, 'function');
  await new Promise((resolve) => search.load(resolve));
  assert.equal(search.pending(), false, 'Search index did not load');

  const aliases = new Map();
  for (const [queries, target] of search.aliases) {
    for (const query of queries) aliases.set(query, target);
  }
  assert.equal(aliases.size, 24, 'Expected 24 whole-query aliases');
  const cases = [...hindi, ...variants];
  for (const query of aliases.keys()) {
    assert.ok(cases.some(([tested]) => tested === query), `Missing alias test for ${query}`);
  }

  const topUrls = (query, kind, limit) =>
    Array.from(search.find(query, kind).slice(0, limit), (item) => item.u);
  for (const limit of [1, 3]) {
    const group = cases.filter(([query]) => aliases.has(query) === (limit === 1));
    let passed = 0;
    for (const [query, expected] of group) {
      const expectedUrls = Array.isArray(expected) ? expected : [expected];
      const entries = expectedUrls.map((url) => {
        const entry = index.find((item) => item.u === url);
        assert.ok(entry, `Missing index entry ${url}`);
        assert.ok(fs.existsSync(path.join(dist, url, 'index.html')), `Missing page ${url}`);
        return entry;
      });
      const top = topUrls(query, entries[0].k, limit);
      const target = aliases.get(query);
      const agreesWithTarget = !target || expectedUrls.includes(topUrls(target, entries[0].k, 1)[0]);
      if (expectedUrls.some((url) => top.includes(url)) && agreesWithTarget) {
        passed++;
      } else {
        console.log(`MISS ${JSON.stringify(query)} → ${expected} (top ${limit}: ${top.join(', ') || '—'})`);
      }
    }
    console.log(`Top ${limit}: ${passed}/${group.length} PASS`);
    if (passed !== group.length) process.exitCode = 1;
  }

  for (const [query, expected] of english) {
    const actual = ['t', 'p', 's'].map((kind) => topUrls(query, kind, 3));
    assert.deepEqual(actual, expected, `English top 3 changed from HEAD for ${query}`);
  }
  console.log(`English top 3: ${english.length}/${english.length} match HEAD`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

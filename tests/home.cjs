const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { specs } = require('../tools.cjs');
const { posts } = require('../data/posts.json');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const read = (file) => fs.readFileSync(path.join(dist, file), 'utf8');
const html = read('index.html');
const logoHash = createHash('sha256').update(fs.readFileSync(path.join(dist, 'shabdkosh-logo.webp'))).digest('hex');
assert.equal(logoHash, 'b4bf7a5f6f31d59eda2335434ea087bc703008e19b885548e7354a57b0c0e118', 'Unexpected Shabdkosh logo SHA-256');

const site = 'https://seedhamatlab.com';
const links = (markup) => [...markup.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map(([, href]) => href);
const internalLinks = (markup) => links(markup).filter(
  (href) => href.startsWith('/') && !href.startsWith('//') || href.startsWith('#') || href.startsWith(site + '/'),
);
const section = (id) => {
  const markup = html.match(new RegExp(`<section[^>]*aria-labelledby="${id}"[^>]*>([\\s\\S]*?)</section>`))?.[1];
  assert.ok(markup, `Missing section ${id}`);
  return markup;
};

// Captured from HEAD 75b2ee6's built dist/index.html. Pass a baseline dist directory
// to compare directly with that build instead of using the captured link set.
const headLinks = `
#main
/
/shabdkosh/
/pariksha/
/tools/
/#articles
/news/
/how-to-check/
/faq/
/?q=CIBIL#sres
/?q=OTP#sres
/?q=${encodeURIComponent('डिजिटल अरेस्ट')}#sres
/?q=EPFO#sres
/p/ai-encryption-chetavni-sach/
/p/call-par-otp/
/p/credit-report-muft-kaise/
/p/credit-report-shikayat-kahan/
/p/credit-report-kab-update/
/p/upi-mdr-15-october/
/p/purana-khata-udgam/
/p/khata-freeze-cyber/
/p/cibil-galat-entry/
/p/online-fraud-kya-kare/
/p/fake-customer-care/
/p/electricity-kyc-apk/
/p/upi-pin-refund/
/p/boss-whatsapp-payment/
/p/task-job-scam/
/p/trai-sim-threat/
/p/fake-echallan/
/p/report-suspect/
/p/screen-share-containment/
/p/sim-connections-check/
/p/digital-arrest/
/p/golden-hour-3-din/
/p/free-look-30-din/
/p/epf-e-nomination/
/p/consumer-1915/
/shabdkosh/upi-pin/
/shabdkosh/kyc/
/shabdkosh/cibil/
/shabdkosh/nominee/
/shabdkosh/fir/
/shabdkosh/repo-rate/
/shabdkosh/group/indian-economy/
/shabdkosh/group/banking-money-payments/
/shabdkosh/group/budget-tax-law/
/shabdkosh/group/investment-personal-finance/
/shabdkosh/group/global-economy/
/shabdkosh/group/sectors-development/
/shabdkosh/group/consumer-cyber-safety/
/scam-safety/
${site}/
/paise-ke-adhikar/
/about/
/source-policy/
/how-we-verify/
/sudhaar/
/contact/
/privacy/
/disclaimer/
/feed.xml
`.trim().split('\n');

if (process.argv[2]) {
  const baseline = fs.readFileSync(path.join(process.argv[2], 'index.html'), 'utf8');
  const nowLinks = new Set(internalLinks(html));
  assert.deepEqual([...new Set(internalLinks(baseline))].filter((href) => !nowLinks.has(href)), [], 'Baseline Home links missing from this build');
}
const homeLinks = new Set(internalLinks(html));
if (!process.argv[2]) { // baseline diya ho to wahi maanak hai
  assert.equal(new Set(headLinks).size, 62);
  assert.deepEqual(headLinks.filter((href) => !homeLinks.has(href)), [], 'Missing HEAD Home links');
}

assert.deepEqual([...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/g)].map(([, text]) => text),
  ['सही जानकारी। सरल हिंदी। पक्का स्रोत।']);
let heading = 0;
for (const [, level] of html.matchAll(/<h([1-6])(?:\s|>)/g)) {
  assert.ok(Number(level) <= heading + 1, `Heading skips from H${heading} to H${level}`);
  heading = Number(level);
}
for (const id of ['sres', 'xterms', 'xpages', 'listhead', 'empty', 'home-more']) {
  assert.equal([...html.matchAll(new RegExp(` id="${id}"`, 'g'))].length, 1, `Expected one #${id}`);
}
assert.match(html, /<input id="q"[^>]*placeholder="जैसे CIBIL, OTP, EMI"[^>]*aria-label="शब्द या सवाल लिखिए"/);

const calculators = section('home-calculators-title');
assert.deepEqual(links(calculators), [...Object.keys(specs).map((id) => `/tools/${id}/`), '/tools/']);
assert.match(calculators, /<a href="\/tools\/"[^>]*>.*<h3>All Tools<\/h3><small>सभी Calculator एक जगह<\/small><\/a>/);
assert.match(calculators, /<span class="home-calculator-icon home-percent" aria-hidden="true">%<\/span>/);
assert.match(section('home-routes-title'), new RegExp(`>${Object.keys(specs).length} calculator<`));

const emergency = section('home-sos-title');
const actions = emergency.match(/<div class="home-sos-actions">([\s\S]*?)<\/div>/)?.[1] || '';
assert.deepEqual(links(actions), ['tel:1930', 'https://cybercrime.gov.in', 'https://cms.rbi.org.in']);
assert.match(actions, /class="home-cyber"[^>]*>.* cybercrime\.gov\.in<\/a>/);
const consumer = emergency.match(/<p class="home-consumer">([\s\S]*?)<\/p>\s*<\/div>\s*$/)?.[1] || '';
assert.match(consumer, /^सामान या सेवा की शिकायत\? <a [^>]*>Consumer Helpline<\/a> <a [^>]*>1915<\/a>$/);
assert.deepEqual(links(consumer), ['https://consumerhelpline.gov.in', 'tel:1915']);
assert.ok(links(emergency).includes('https://www.pib.gov.in/PressReleasePage.aspx?PRID=2301973'));
assert.ok(emergency.includes('Online ठगी है तो तुरंत अपने bank को बताइए, 1930 पर call कीजिए और cybercrime.gov.in पर शिकायत कीजिए। जल्दी शिकायत से पैसा खोजने और वापस पाने की संभावना बढ़ती है, गारंटी नहीं।'));
assert.ok(emergency.includes('Bank की सेवा से शिकायत? पहले bank में दर्ज कीजिए। जवाब संतोषजनक न हो, या 30 दिन अथवा नियमों में तय इससे ज़्यादा समय में न मिले, तो पात्र मामलों में RBI शिकायत।'));
assert.doesNotMatch(html, /जितनी\s+जल्दी/);

assert.equal(links(section('home-groups')).length, 7);
const guides = section('home-help-title').match(/<nav class="quickpaths"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
assert.deepEqual(links(guides), ['/how-to-check/', '/p/online-fraud-kya-kare/', '/scam-safety/', '/faq/', '/pariksha/']);
assert.match(guides, /<strong>FAQ<\/strong>/);
assert.match(guides, /<strong>Exams<\/strong>/);

const dataDir = path.join(root, 'data');
const termIds = new Set(fs.readdirSync(dataDir).filter((file) => /^terms(?:-\d+)?\.json$/.test(file))
  .flatMap((file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8')).terms.map(({ id }) => id)));
assert.match(section('home-routes-title'), new RegExp(`>${termIds.size} शब्द<`));
assert.deepEqual(links(section('home-routes-title')), ['/shabdkosh/', '/tools/', '/news/', '/sampadakiya/', '/bank-karmchari/', '/how-to-check/']);
assert.match(html, new RegExp(`<b>${termIds.size} ज़रूरी शब्द</b>`));

const articleSection = section('articles');
const [preview, articleActions] = articleSection.split('<div class="home-article-actions">');
const more = articleActions?.match(/^\s*<details class="home-more" id="home-more">\s*<summary>All Articles<\/summary>([\s\S]*?)<\/details>\s*<a id="all-news" href="\/news\/">All News →<\/a>\s*<\/div>/)?.[1];
assert.ok(more, 'All Articles and All News must share the article actions row');
const latestLinks = posts.slice().sort((a, b) => b.date.localeCompare(a.date)).map(({ id }) => `/p/${encodeURIComponent(id)}/`);
assert.deepEqual(links(preview), latestLinks.slice(0, 6));
assert.deepEqual(links(more), latestLinks.slice(6));
const articles = [...articleSection.matchAll(/<li class="home-post"[^>]*>\s*<a href="\/p\/([^/]+)\/"[^>]*>[\s\S]*?✓ स्रोत सहित<\/span><span>(\d+) मिनट पढ़ाई<\/span>[\s\S]*?<\/li>/g)];
assert.deepEqual(articles.map(([, id]) => decodeURIComponent(id)).sort(), posts.map(({ id }) => id).sort());

for (const [, id, minutes] of articles) {
  // Count the text shown on the article page up to its source/history section.
  const body = read(`p/${decodeURIComponent(id)}/index.html`).split('<div class="prose wk">')[1]?.split(/<h2 id="(?:src|hist)">/)[0];
  assert.ok(body, `Missing published body for ${id}`);
  const text = body.replace(/<sup class="ref">[\s\S]*?<\/sup>/g, '')
    .replace(/<(i|span) aria-hidden="true">[^<]*<\/\1>/g, '')
    .replace(/<\/?(?:p|li|ul|ol|div|h2|small|b|span)\b[^>]*>/g, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|quot|#39);/g, '!');
  const words = text.match(/[^\s]*[\p{L}\p{N}][^\s]*/gu) || [];
  assert.equal(Number(minutes), Math.max(1, Math.ceil(words.length / 180)), `Incorrect reading time for ${id}`);
}

console.log(`Home PASS (${headLinks.length} HEAD links, ${articles.length} reading times, ${termIds.size} terms)`);

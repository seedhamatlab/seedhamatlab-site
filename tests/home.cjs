const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { specs, calculate } = require('../tools.cjs');
const posts = require('../data/posts.json').posts.filter(p => !p.mergedInto);

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const read = (file) => fs.readFileSync(path.join(dist, file), 'utf8');
const html = read('index.html');
assert.ok(html.includes("https://www.googletagmanager.com/gtag/js?id=G-D69S4RQ299"));
assert.ok(html.includes("gtag('config','G-D69S4RQ299',{allow_google_signals:false,allow_ad_personalization_signals:false})"));
assert.doesNotMatch(html, /<meta[^>]+http-equiv="Content-Security-Policy"/i);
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
  const allLinks = new Set(links(html));
  assert.deepEqual(links(baseline).filter(href => !allLinks.has(href)), [], 'Missing baseline link');
  for (const pattern of [/<title>.*?<\/title>/g, /<meta name="description"[^>]*>/g,
    /<link rel="canonical"[^>]*>/g, /<script type="application\/ld\+json">[\s\S]*?<\/script>/g]) {
    assert.deepEqual(html.match(pattern), baseline.match(pattern), String(pattern));
  }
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

assert.equal(links(section('home-groups')).length, 8);
const guides = section('home-help-title').match(/<nav class="quickpaths"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
assert.deepEqual(links(guides), ['/how-to-check/', '/p/online-fraud-kya-kare/', '/scam-safety/', '/faq/', '/pariksha/']);
assert.match(guides, /<strong>FAQ<\/strong>/);
assert.match(guides, /<strong>Exams<\/strong>/);

const dataDir = path.join(root, 'data');
const termIds = new Set(fs.readdirSync(dataDir).filter((file) => /^terms(?:-\d+)?\.json$/.test(file))
  .flatMap((file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8')).terms.map(({ id }) => id)));
assert.match(section('home-routes-title'), new RegExp(`>${termIds.size} शब्द<`));
assert.deepEqual(links(section('home-routes-title')), ['/shabdkosh/', '/tools/', '/bank-karmchari/', '#home-insurance-staff', '/pariksha/', '/sampadakiya/']);
assert.match(html, new RegExp(`<b>${termIds.size} ज़रूरी शब्द</b>`));

assert.equal((html.match(/ id="q"/g) || []).length, 1);
const menu = html.match(/<nav id="site-menu"[^>]*>([\s\S]*?)<\/nav>/)[1];
assert.deepEqual(links(menu), ['/', '/news/', '/bank-karmchari/', '/pariksha/', '/shabdkosh/', '/tools/', '/#articles', '/en/', '/faq/', '/how-to-check/']);
assert.ok(html.includes('id="home-insurance-staff"'));
assert.equal((section('home-routes-title').match(/<svg /g) || []).length, 6);

assert.ok(section('home-routes-title').includes('<h3>Bank कर्मचारी</h3><small>विलय, पेंशन, नए नियम</small>'));
assert.ok(html.includes('href="#main">Skip to main content</a>'));
const main = html.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/)?.[1] || '';
assert.doesNotMatch(main, /<header\b/);
const news = posts.filter(p => p.khabar === true);
const top = main.match(/<section class="front"[^>]*>([\s\S]*?)<\/section>/)[1];
const postLink = p => `/p/${encodeURIComponent(p.id)}/`;
const topLinks = links(top);
assert.equal(topLinks[0], postLink(news[0]));
assert.equal(topLinks.length, 4);
assert.equal(new Set(topLinks).size, 4);
const topPosts = topLinks.map(href => news.find(p => postLink(p) === href));
assert.equal(new Set(topPosts.map(p => p.cat)).size, Math.min(4, new Set(news.map(p => p.cat)).size));
const distinct = news.filter((post, i) => news.findIndex(other => other.cat === post.cat) === i);
assert.deepEqual(topPosts, [...distinct, ...news.filter(post => !distinct.includes(post))].slice(0, 4));
const useful = section('useful-title');
const otherNews = news.filter(p => !topPosts.includes(p)).slice(0, 2);
const editorial = posts.filter(p => p.cat === 'editorial').sort((a, b) => b.date.localeCompare(a.date))[0];
assert.deepEqual(links(useful), ['/news/', ...otherNews.map(postLink), postLink(editorial)]);
const escapeText = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
for (const post of [...topPosts, ...otherNews, editorial]) {
  assert.ok((top + useful).includes('>' + escapeText(post.title) + '</h'), post.id);
}

assert.doesNotMatch(html, /class="story [^"]*no-photo/);
// Only article thumbnails may repeat. Keep the rest of the section and page in scope.
const articleSection = section('articles');
const outsideCards = html.replace(articleSection, () =>
  articleSection.replace(/<li class="home-post"[^>]*>[\s\S]*?<\/li>/g, ''));
assert.ok(!outsideCards.includes('/home-photos/lead-') || !outsideCards.includes('/home-photos/phone-'));
const photos = require('../data/home-photos.json');
const photoMap = require('../data/home-photo-map.json');
for (const [id, count] of [['home-trust-title', 3], ['home-groups', 8], ['home-help-title', 5]]) {
  const markup = section(id);
  assert.equal(links(markup).length, count, id);
  assert.equal(markup.match(/<img\b/g)?.length, count, id);
  for (const [, url, body] of markup.matchAll(/<a\b[^>]* href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const { key, alt } = photoMap.boxes[url];
    const file = `home-photos/${key}-${photos[key].sha256.slice(0, 8)}.webp`;
    const [img] = body.match(/<img\b[^>]*>/g) || [];
    assert.ok(alt.trim() && img?.includes(` alt="${escapeText(alt)}"`), url);
    assert.ok(img.includes(` src="/${file}"`) && fs.statSync(path.join(dist, file)).size > 0, url);
    assert.match(img, / loading="lazy"/);
    assert.match(img, / decoding="async"/);
  }
}
const catalogLists = read('shabdkosh/index.html').match(/<ul class="catalog-links">[\s\S]*?<\/ul>/g);
assert.ok(catalogLists?.length, 'Missing Shabdkosh catalog links');
for (const list of catalogLists) assert.doesNotMatch(list, /<img\b/);

const cards = [...html.matchAll(/<a class="story [^"]+" href="\/p\/([^/]+)\/">([\s\S]*?)<\/a>/g)]
  .map(([, slug, body]) => {
    const id = decodeURIComponent(slug);
    const [, key, alt] = body.match(/<img src="\/home-photos\/([a-z-]+)-[a-f0-9]{8}\.webp"[^>]* alt="([^"]*)"/);
    return { id, key, alt, entry: photoMap.posts[id] };
  });
assert.ok(cards.length >= topPosts.length + otherNews.length);
const taken = new Set();
for (const { id, key, alt, entry } of cards) {
  if (!entry || taken.has(entry.key)) continue;
  assert.equal(key, entry.key, `Reserved Home photo for ${id}`);
  assert.equal(alt, escapeText(entry.alt), id);
  taken.add(key);
}
if (taken.has('lead')) taken.add('phone');
for (const { id, key, alt, entry } of cards) {
  if (entry?.key === key) continue;
  const { cat } = posts.find(post => post.id === id);
  const available = photoMap.categories[cat].find(k => k !== 'library' && !taken.has(k));
  assert.equal(key, available, `First remaining category photo for ${id}`);
  assert.equal(alt, escapeText(photoMap.alt[key]), id);
  taken.add(key);
}
const photoFiles = markup => [...markup.matchAll(/(?:src|srcset)="\/home-photos\/([^"]+)"/g)].map(m => m[1]);
const files = [...new Set(photoFiles(html))];
assert.deepEqual(files.sort(), fs.readdirSync(path.join(dist, 'home-photos')).sort());
assert.equal((html.match(/fetchpriority="high"/g) || []).length, 1);
const imageUrls = [...outsideCards.matchAll(/<img\b[^>]* src="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(imageUrls).size, imageUrls.length, 'Repeated Home image outside article cards');
for (const [, url] of html.matchAll(/<img\b[^>]* src="([^"]+)"/g)) assert.match(url, /^\/[^/]/);
const hashes = new Set();
const outsideFiles = photoFiles(outsideCards);
const uniqueOutsideFiles = new Set(outsideFiles);
assert.equal(uniqueOutsideFiles.size, outsideFiles.length, 'Repeated Home photo outside article cards');
for (const file of files) {
  const [, key, prefix] = file.match(/^([a-z-]+)-([0-9a-f]{8})\.webp$/);
  const hash = createHash('sha256').update(fs.readFileSync(path.join(dist, 'home-photos', file))).digest('hex');
  assert.equal(hash, photos[key].sha256);
  assert.equal(prefix, hash.slice(0, 8));
  assert.ok(html.includes(`"/home-photos/${file}" width="${photos[key].w}" height="${photos[key].h}"`));
  if (!uniqueOutsideFiles.has(file)) continue;
  assert.ok(!hashes.has(hash), `Repeated Home photo: ${file}`);
  hashes.add(hash);
}
assert.match(top, /<img [^>]*fetchpriority="high"/);
if (require('../data/home-photo-map.json').posts[news[0].id]?.key === 'lead') {
  assert.match(top, /<picture><source [^>]*srcset="\/home-photos\/lead-mobile-[a-f0-9]{8}\.webp"[^>]*><img src="\/home-photos\/lead-[a-f0-9]{8}\.webp"/);
}
for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
  assert.match(img, / width="\d+"/);
  assert.match(img, / height="\d+"/);
  assert.match(img, / alt="[^"]*"/);
  if (!img.includes('fetchpriority="high"')) {
    assert.match(img, / loading="lazy"/);
    assert.match(img, / decoding="async"/);
  }
}
const dictionary = section('dictionary-title');
assert.match(dictionary, /<img src="\/home-photos\/kosh-nishan-[a-f0-9]{8}\.webp"[^>]* alt=""/);
assert.match(dictionary, /action="\/shabdkosh\/"/);
const terms = fs.readdirSync(dataDir).filter(file => /^terms(?:-\d+)?\.json$/.test(file))
  .flatMap(file => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8')).terms);
for (const id of ['upi-pin', 'cibil', 'kyc', 'emi']) {
  const term = terms.find(t => t.id === id);
  assert.ok(dictionary.includes(`href="/shabdkosh/${id}/"><b>${escapeText(term.term)}</b>${escapeText(term.one.split('।')[0])}।</a>`), id);
}

const latest = [...posts].sort((a, b) => b.date.localeCompare(a.date));
const staff = section('staff-title');
const [bank, insurance] = staff.split('id="home-insurance-staff"');
assert.equal((html.match(/ id="home-insurance-staff"/g) || []).length, 1);
const bankArticles = latest.filter(p => p.cat === 'staff').slice(0, 4);
const pay = posts.find(p => p.id === 'beema-karmchari-vetan-sanshodhan-2027');
const insuranceArticles = [pay, ...latest.filter(p => p.cat === 'insurance' && p !== pay).slice(0, 2)];
assert.deepEqual(links(bank), [...bankArticles.map(postLink), '/bank-karmchari/']);
assert.ok(bank.includes('सभी Bank Staff ख़बरें'));
assert.deepEqual(links(insurance), insuranceArticles.map(postLink));
assert.equal((insurance.match(/<span>Insurance<\/span>/g) || []).length, 2);
for (const p of [...bankArticles, ...insuranceArticles]) assert.ok(staff.includes(escapeText(p.title)), p.id);

const exams = section('exam-title');
const examHub = read('pariksha/index.html');
assert.doesNotMatch(examHub, /<section class="excard"[^>]*\sid=/, 'Update Home links when exam cards have IDs');
assert.deepEqual(links(exams), Array(4).fill('/pariksha/'));
for (const phrase of ['Prelims, Mains GS-II और GS-III', 'CGL 2026', 'राज्य लोक सेवा आयोग', 'SBI, IBPS और RBI Grade B']) {
  assert.ok(exams.includes(phrase), phrase);
}
const payment = calculate('emi', 1000000, 8.5, 240).rounded.emi;
for (const label of ['₹10,00,000', '8.5% सालाना', '20 साल', 'उदाहरण', '₹' + payment.toLocaleString('en-IN')]) {
  assert.ok(calculators.includes(label), label);
}
const claim = posts.find(p => p.id === 'swasthya-bima-claim-kharij-2026');
const frontPage = html.split('<section class="home-section" aria-labelledby="articles">')[0];
assert.equal(links(frontPage).filter(href => href === postLink(claim)).length, 1);
assert.ok(frontPage.includes(escapeText(claim.title)));
assert.ok(html.includes('ख़बरों की तस्वीरें प्रतीकात्मक हैं और AI से बनी हैं।'));
assert.match(html, /data-mw="\/" data-mw-audio="\/mw-welcome.mp3" data-mw-cues="[\d,]+"/);
assert.match(html, /<script src="\/mascot-welcome.js" defer><\/script>/);
for (const asset of ['mw-welcome.mp3', 'mascot-welcome.js', 'mw-hand.webp', 'mw-body.webp', 'mw-l.webp', 'mw-r.webp']) {
  assert.ok(fs.statSync(path.join(dist, asset)).size > 0, asset);
}
const order = ['home-routes-title', 'useful-title', 'dictionary-title', 'staff-title', 'exam-title',
  'home-calculators-title', 'articles', 'home-trust-title', 'home-groups', 'home-help-title', 'contact'];
let previous = -1;
for (const id of order) {
  const position = html.indexOf(' id="' + id + '"');
  assert.ok(position > previous, id);
  previous = position;
}

const [preview, articleActions] = articleSection.split('<div class="home-article-actions">');
const more = articleActions?.match(/^\s*<details class="home-more" id="home-more">\s*<summary>All Articles<\/summary>([\s\S]*?)<\/details>\s*<a id="all-news" href="\/news\/">All News →<\/a>\s*<\/div>/)?.[1];
assert.ok(more, 'All Articles and All News must share the article actions row');
const latestLinks = posts.slice().sort((a, b) => b.date.localeCompare(a.date)).map(({ id }) => `/p/${encodeURIComponent(id)}/`);
assert.deepEqual(links(preview), latestLinks.slice(0, 6));
assert.deepEqual(links(more), latestLinks.slice(6));
const articles = [...articleSection.matchAll(/<li class="home-post"[^>]*>\s*<a href="\/p\/([^/]+)\/"[^>]*>[\s\S]*?✓ स्रोत सहित<\/span><span>(\d+) मिनट पढ़ाई<\/span>[\s\S]*?<\/li>/g)];
assert.deepEqual(articles.map(([, id]) => decodeURIComponent(id)).sort(), posts.map(({ id }) => id).sort());

for (const post of posts) {
  if (post.khabar === true && post.date >= '2026-12-29') {
    assert.ok(photoMap.posts[post.id]?.key, `Khabar ki tasveer nahi: ${post.id}`);
  }
}

// Check both the six preview cards and every card inside All Articles.
for (const [card, id, minutes] of articles) {
  const slug = decodeURIComponent(id);
  const entry = photoMap.posts[slug];
  const page = read(`p/${slug}/index.html`);
  const caption = 'तस्वीर प्रतीकात्मक है, AI से बनी';
  if (entry) {
    assert.equal(card.match(/<img\b/g)?.length, 1, slug);
    const { w, h, sha256 } = photos[entry.key];
    const file = `${entry.key}-${sha256.slice(0, 8)}.webp`;
    const img = `<img src="/home-photos/${file}" width="${w}" height="${h}" alt="${escapeText(entry.alt)}"`;
    assert.ok(fs.statSync(path.join(dist, 'home-photos', file)).size > 0, slug);
    assert.ok(card.includes('>' + img) && card.indexOf(img) < card.indexOf('home-post-category'), slug);
    assert.ok(page.indexOf(img) > page.indexOf('</h1>') && page.indexOf(caption) > page.indexOf(img) &&
      page.indexOf(caption) < page.indexOf('<div class="prose wk">'), slug);
  } else {
    assert.doesNotMatch(card, /<img\b/, slug);
    assert.ok(!page.includes('/home-photos/') && !page.includes(caption), slug);
  }
  // Count the text shown on the article page up to its source/history section.
  const body = page.split('<div class="prose wk">')[1]?.split(/<h2 id="(?:src|hist)">/)[0];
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

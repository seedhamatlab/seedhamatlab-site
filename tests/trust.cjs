const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dist = path.join(__dirname, '../dist');
const data = path.join(__dirname, '../data');
const read = file => fs.readFileSync(path.join(dist, file), 'utf8');
const entryKey = (id, date, text) => JSON.stringify([id, date, text.trim()]);
const entities = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const decode = text => text.replace(/&(?:amp|lt|gt|quot|#39);/g, entity => entities[entity]);

const expected = new Set();
for (const file of fs.readdirSync(data).filter(file => /^terms(?:-\d+)?\.json$/.test(file))) {
  const { terms } = JSON.parse(fs.readFileSync(path.join(data, file), 'utf8'));
  for (const { id, history = [] } of terms) {
    for (const { d, t } of history) expected.add(entryKey(id, d, t));
  }
}
assert.ok(expected.size > 0, 'No term history found in data');

const corrections = read('sudhaar/index.html');
assert.doesNotMatch(corrections, /<div class="prose">\s*<\/div>/, 'Empty corrections prose');
const rows = [...corrections.matchAll(/<li>\s*<div class="correction-byline">([\s\S]*?)<\/div>\s*<p>([\s\S]*?)<\/p>\s*<\/li>/g)];
assert.equal(rows.length, expected.size, 'Corrections count differs from unique term history');
const actual = new Set();
let previous;
for (const [, byline, text] of rows) {
  const link = byline.match(/^<time datetime="(\d{4}-\d{2}-\d{2})">[^<]*<\/time><a href="\/shabdkosh\/([^/]+)\/">([^<]+)<\/a>$/);
  assert.ok(link, `Invalid correction byline ${byline}`);
  const [, date, slug, label] = link;
  const id = decodeURIComponent(slug);
  const name = decode(label);
  const key = entryKey(id, date, decode(text));
  assert.ok(!actual.has(key), `Duplicate correction ${key}`);
  actual.add(key);
  assert.ok(fs.statSync(path.join(dist, 'shabdkosh', id, 'index.html')).isFile(), `Missing term page for ${id}`);
  if (previous) {
    assert.ok(date <= previous.date, `Corrections out of date order at ${id} ${date}`);
    if (date === previous.date) {
      const order = previous.name.localeCompare(name, 'en') || previous.id.localeCompare(id, 'en');
      assert.ok(order <= 0, `Corrections out of term order at ${id} ${date}`);
    }
  }
  previous = { date, id, name };
}
assert.deepEqual(actual, expected, 'Corrections differ from stored history');

const verify = read('how-we-verify/index.html');
const sentences = [
  'सरकारी नियम और अधिकार की बात के लिए पहली पसंद RBI, SEBI, IRDAI, EPFO, NPCI, PIB या India Code जैसे संबंधित स्रोत का मूल दस्तावेज़ है; कहीं-कहीं विभाग का आधिकारिक पोर्टल भी स्रोत होता है। मिलाते समय देखते हैं कि कौन-सा संस्करण और संशोधन लागू है।',
  'किसी App या सेवा की सुविधा के बारे में जानकारी उसके संचालक के आधिकारिक पन्ने या सरकारी advisory से मिलाते हैं। उससे जुड़े सरकारी नियमों के लिए संबंधित नियामक का मूल दस्तावेज़ देखते हैं। समाचार report को स्रोत नहीं मानते।',
  'किसी बदलाव को प्रकाशित करने से पहले, उसे तैयार करने वाले से अलग जाँच कराई जाती है। इसमें ज़रूरत के अनुसार Software और AI की मदद ली जाती है।',
  'प्रकाशन का अंतिम निर्णय इंसान द्वारा तय नियमों और अनुमति के अनुसार होता है। पर्याप्त पुष्टि न मिलने पर जानकारी प्रकाशित नहीं की जाती।',
  'हर शब्द-पन्ने पर Source Verified में दर्ज तारीख़ देखिए। बाद की दर्ज जाँच और बदलाव Update History में देख सकते हैं। शब्दकोश के दर्ज बदलाव <a href="/sudhaar/">सुधार सूची</a> में भी दिखते हैं।',
  'RBI या किसी सरकारी स्रोत का दस्तावेज़ बदलने का पता चलने पर उससे जुड़े पन्ने को फिर मिलाते हैं। नियम बदल सकते हैं, इसलिए कोई फ़ैसला लेने से पहले मूल स्रोत की ताज़ा स्थिति भी देखिए।',
  '<p><a href="/tools/">Tools</a> के हर कैलकुलेटर में हिसाब का तरीका और उसका स्रोत दिया है। ब्याज, किस्त और निवेश के नतीजे अनुमान हैं। इनमें पहले से भरे आँकड़े और दर सिर्फ़ उदाहरण हैं। अपने आँकड़े और दर खुद डालिए। PMJJBY और PMSBY का प्रीमियम और कवर योजना के नियमों में तय है।</p>',
  '<a href="/contact/">Contact</a> पन्ने पर दिए तरीके से बताइए। जिस बात में गलती दिखी, उसका स्रोत साथ भेज सकें तो भेजिए। अपनी निजी या गोपनीय जानकारी साझा न करें।',
  'यह डेस्क बिना नाम के चलता है। वजह <a href="/about/">About Us</a> में है।',
];
for (const sentence of sentences) {
  assert.ok(verify.includes(sentence), `Missing verification copy ${sentence}`);
}
assert.equal(
  verify.match(/<meta name="description" content="([^"]+)">/)?.[1],
  'हम कैसे जाँचते हैं — जानकारी छापने से पहले उसकी जाँच कैसे होती है और बाद के बदलाव कहाँ दर्ज होते हैं।',
  'Incorrect verification page description',
);
const outdatedCopy = [
  'हर तथ्य को',
  'आख़िरी जाँच की तारीख़',
  'कई स्वतंत्र',
  'बदलाव छापने से पहले उसे लिखने वाले से अलग जाँचों से गुज़ारा जाता है।',
  'RBI या किसी सरकारी स्रोत का दस्तावेज़ बदलता है तो उससे जुड़े पन्ने को फिर मिलाते हैं।',
  'Calculator कोई ‘आज की दर’ अपने आप नहीं भरता; दर आप खुद डालते हैं।',
  'साइट कोई ‘आज की दर’ नहीं बताती।',
];
for (const phrase of outdatedCopy) {
  assert.ok(!verify.includes(phrase), `Outdated verification copy ${phrase}`);
}

const trustUrls = ['/how-we-verify/', '/sudhaar/'];
const sitemapPaths = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, url]) => new URL(url).pathname);
const search = JSON.parse(read('search.json'));
for (const url of trustUrls) {
  assert.ok(sitemapPaths.includes(url), `Missing sitemap entry ${url}`);
  assert.ok(search.some(row => row.k === 's' && row.u === url), `Missing search page ${url}`);
}

const pages = fs.readdirSync(dist, { recursive: true }).filter(file => file.endsWith('.html'));
for (const file of pages) {
  const footer = read(file).match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
  assert.ok(footer, `Missing footer in ${file}`);
  for (const url of trustUrls) {
    assert.ok(footer.includes(`<a href="${url}">`), `Missing footer link ${url} in ${file}`);
  }
}
console.log(`Trust PASS (${rows.length} unique corrections, 0 duplicates, ${pages.length} HTML footers)`);

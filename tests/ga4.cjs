const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dist = path.join(__dirname, '../dist');
const read = file => fs.readFileSync(path.join(dist, file), 'utf8');
const pages = fs.readdirSync(dist, { recursive: true }).filter(file => file.endsWith('.html'));
const measurementId = 'G-D69S4RQ299';
const loaderUrl = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
const referrerMeta = '<meta name="referrer" content="strict-origin">';
const configScript = /<script>([^<]*\bgtag\('config',[\s\S]*?)<\/script>/;
const config = read('index.html').match(configScript)?.[1];

assert.ok(pages.length, 'No built HTML pages');
assert.ok(config, 'Missing GA4 configuration script on the home page');
for (const file of pages) {
  const html = read(file);
  const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1];
  const loaderCount = (html.match(/googletagmanager\.com\/gtag\/js\?id=/g) || []).length;
  const configCount = (html.match(/\bgtag\('config',/g) || []).length;
  assert.equal(loaderCount, 1, `Expected one GA4 loader in ${file}`);
  assert.equal(configCount, 1, `Expected one GA4 config in ${file}`);
  const referrerCount = (html.match(/<meta\b[^>]*\sname\s*=\s*(?:"referrer"|'referrer'|referrer(?=[\s/>]))[^>]*>/gi) || []).length;
  assert.equal(referrerCount, 1, `Expected one referrer meta in ${file}`);
  const script = head?.match(configScript);
  assert.equal(script?.[1], config, `Unexpected GA4 script in <head> of ${file}`);
  const referrerIndex = head.indexOf(referrerMeta);
  assert.ok(referrerIndex >= 0 && referrerIndex < script.index, `Expected strict-origin meta before GA4 in ${file}`);
}

function runGa4(search) {
  const appended = [];
  const context = {
    URLSearchParams,
    location: { search },
    document: {
      createElement(tagName) { return { tagName }; },
      head: { appendChild(element) { appended.push(element); } },
    },
  };
  context.window = context;
  vm.runInNewContext(config, context);
  return { context, appended };
}

for (const search of ['?q=9876543210', '?utm_source=x&q=ramesh', '?q=', '?%71=ramesh', '?s=ramesh', '?search=ramesh', '?query=ramesh', '?utm_source=x&keyword=ramesh']) {
  const { context, appended } = runGa4(search);
  assert.ok(!Object.hasOwn(context, 'dataLayer'), `GA4 initialized for ${search}`);
  assert.equal(appended.length, 0, `GA4 loader appended for ${search}`);
}

for (const search of ['?utm_source=whatsapp', '']) {
  const { context, appended } = runGa4(search);
  const configCalls = context.dataLayer.filter(args => args[0] === 'config');
  assert.equal(configCalls.length, 1, `Expected one GA4 config for ${JSON.stringify(search)}`);
  const [, id, options] = configCalls[0];
  assert.equal(id, measurementId);
  assert.deepEqual({ ...options }, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  assert.deepEqual(appended, [{ tagName: 'script', async: true, src: loaderUrl }]);
}

const privacy = read('privacy/index.html');
const policy = privacy.match(/<div class="prose">([\s\S]*?)<\/div>/)?.[1];
assert.ok(policy, 'Missing Privacy Policy text');
assert.doesNotMatch(policy, /`|जानकारी नहीं माँगती|अधिकतम 2 साल|चलता ही नहीं/);

for (const phrase of [
  '<strong>आख़िरी बदलाव:</strong> 22 दिसंबर 2026',
  '<strong>इस साइट पर जानकारी पढ़ने के लिए आपको नाम, email, फ़ोन नंबर या कोई और निजी जानकारी देने की ज़रूरत नहीं है।</strong>',
  'साइट के इस्तेमाल से जुड़ी कुछ जानकारी अपने आप दर्ज होती है, जैसा नीचे बताया गया है।',
  'पाठकों की पहचान के लिए <strong>cookie इस्तेमाल नहीं करती</strong>',
  'browser में _ga और _ga_&lt;ID&gt; नाम की cookie रख सकता है।',
  'इनकी default अवधि 2 साल है; browser की अपनी सीमा से यह कम भी हो सकती है।',
  'form शुरू या submit करने की सूचना (इसमें form या button का नाम और form का पता भी हो सकता है)',
  'IP पता इस्तेमाल होता है, पर Google के अनुसार GA4 उसे न दर्ज करता है, न रखता है।',
  'Search box और Calculator में लिखी बात GA4 को जानबूझकर नहीं भेजते।',
  'जिस पन्ने के पते (URL) में search का शब्द हो (q, s, search, query या keyword), उस पर GA4 को चलने से रोका गया है।',
  'GA4 में event और user data रखने की हमारी setting 2 महीने है (सबसे कम विकल्प)।',
  'जब GA4 उसी पहचान से जुड़ी नई गतिविधि दर्ज करता है, तो user data की 2 महीने की अवधि फिर से शुरू होती है। पुराने events की अवधि अपनी मूल तारीख से चलती रहती है।',
  'अवधि पूरी होने पर Google उसे अपनी मासिक प्रक्रिया में हटाता है। कुल गिनती (जैसे &quot;इस हफ़्ते कितने पाठक&quot;) उसके बाद भी रह सकती है।',
  'Google Signals और ad personalisation बंद हैं, और कोई Google Ads खाता नहीं जुड़ा है।',
  'गिनती पूरी तरह बंद होने की गारंटी नहीं है। यह add-on Cloudflare की गिनती नहीं रोकता। GA4 रोकने पर भी साइट वैसे ही पढ़ी जा सकती है।',
  'Cloudflare IP पता, browser और request से जुड़ी तकनीकी जानकारी process कर सकता है।',
  'आपका IP पता और request से जुड़ी तकनीकी जानकारी Google तक पहुँचती है।',
  '<strong>बाहर के लिंक.</strong> हमारे लेखों में आधिकारिक स्रोत के लिंक रहते हैं',
  '<a href="/contact/">ईमेल</a>',
  'इसका इस्तेमाल जवाब देने और बताई गई गलती जाँचने के लिए होता है।',
  'आपकी जानकारी किसी को बेची नहीं जाती',
  'DPDP Rules, 2025 के प्रावधान अलग-अलग चरणों में लागू हो रहे हैं।',
  'निजता से जुड़ा सवाल, शिकायत या अपनी जानकारी हटाने का अनुरोध hello@seedhamatlab.com पर भेजिए।',
]) {
  assert.ok(policy.includes(phrase), `Missing from Privacy Policy: ${phrase}`);
}

const bulletLists = [...policy.matchAll(/<ul>([\s\S]*?)<\/ul>/g)];
assert.deepEqual(bulletLists.map(([, list]) => [...list.matchAll(/<li>/g)].length), [6, 4]);
assert.match(policy, /<li>विज्ञापन के लिए कोई tracking pixel, retargeting या advertising cookie नहीं<\/li>/);
for (const sentence of policy.split(/[<>।]/).filter(text => text.includes('tracking pixel'))) {
  assert.match(sentence, /विज्ञापन के लिए[^<>।]*tracking pixel/, 'Unqualified tracking pixel claim');
}

for (const [url, label] of [
  ['https://www.cloudflare.com/privacypolicy/', 'Cloudflare की Privacy Policy'],
  ['https://tools.google.com/dlpage/gaoptout', 'Google Analytics Opt-out Browser Add-on'],
  ['https://policies.google.com/technologies/partner-sites', 'Google का आधिकारिक पन्ना'],
]) {
  assert.ok(policy.includes(`<a href="${url}" target="_blank" rel="noopener">${label}</a>`), `Missing policy link: ${url}`);
}
// The policy names cybercrime.gov.in in plain text and the page footer links to it.
const footer = privacy.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
assert.ok(footer?.includes('<a href="https://cybercrime.gov.in" target="_blank" rel="noopener">'));

console.log(`GA4 PASS (${pages.length} HTML pages and Privacy Policy)`);

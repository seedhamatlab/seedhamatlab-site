const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { calculate, specs, calculator, apyContribution, insurancePremium } = require('../tools.cjs');
const dist = path.join(__dirname, '../dist');
const read = file => fs.readFileSync(path.join(dist, file), 'utf8');
const sitemap = read('sitemap.xml');
const hub = read('tools/index.html');
for (const page of [hub, read('index.html')]) assert.match(page, /दिन या दो तारीख से भी/);
const annuities = 'https://openstax.org/books/principles-finance-2e/pages/8-2-annuities';
const compoundInterest = 'https://openstax.org/books/algebra-and-trigonometry-2e/pages/6-key-equations';
const rbiLinks = require('../data/rbi-naye-link.json');
const sourceUrls = {
  emi: ['https://www.rbi.org.in' + rbiLinks.notifications[13140], annuities],
  'loan-prepayment': [annuities],
  fd: [compoundInterest],
  rd: [annuities],
  sip: [annuities],
  interest: ['https://openstax.org/books/prealgebra-2e/pages/6-4-solve-simple-interest-applications', compoundInterest]
};
for (const file of fs.readdirSync(dist, { recursive: true }).filter(file => file.endsWith('.html')))
  assert.doesNotMatch(read(file), /Id=1266[3]|RBI\/2024-25\/18/, file);
assert.match(sitemap, /\/tools\/<\/loc>/);
const pages = JSON.parse(read('search.json')).filter(row => row.u.startsWith('/tools/'));
assert.deepEqual(pages.map(row => row.u).sort(), ['/tools/', ...Object.keys(specs).map(id => '/tools/' + id + '/')].sort());
assert.ok(pages.every(row => row.k === 's' && row.t && row.s));
assert.equal(pages.length, 10);
assert.deepEqual(JSON.parse(read('page-manifest.json')).filter(u => u.startsWith('/tools/')),
  pages.map(row => row.u).sort());
for (const page of ['index.html', 'tools/emi/index.html', 'shabdkosh/prepayment/index.html'])
  assert.ok(read(page).includes('href="/tools/loan-prepayment/"'), page);
for (const { u } of pages) {
  const html = read(u.slice(1) + 'index.html');
  const href = u === '/tools/' ? '/' : '/tools/';
  const label = u === '/tools/' ? 'Home' : 'Tools';
  assert.ok(html.includes(`<a class="back tool-back" href="${href}">← ${label}</a>`), u);
  assert.match(html, /\.tool-back\{min-width:44px\}/, u);
}
assert.doesNotMatch(read('shabdkosh/emi/index.html'), /tool-back/);
function checkApy(html) {
  const news = 'p/atal-pension-yojana-kist-khaata-lok-sabha-jawab-2026/';
  for (const path of ['', 'bank-karmchari/', 'shabdkosh/apy/', news])
    assert.ok(read(path + 'index.html').includes('href="/tools/apy/"'), path);
  for (const phrase of ['<h1>Atal Pension Yojana Calculator</h1>', 'href="/shabdkosh/apy/"', `href="/${news}"`,
    'https://www.pfrda.org.in/documents/33652/676426/APY+FAQs.pdf', '30 दिसंबर 2026', 'हमारा अनुमान', 'overflow-x:auto'])
    assert.ok(html.includes(phrase), phrase);

  assert.ok(html.includes('योजना से जुड़ने के लिए आपका भारत का नागरिक होना ज़रूरी है।'));
  assert.ok(html.includes('हर बकाया मासिक किस्त पर देरी के हर महीने के लिए ब्याज लगता है। किस्त के हर ₹100 या उसके किसी हिस्से पर ₹1 ब्याज देना होता है।'));
  assert.ok(html.includes('अगर 60 साल से पहले आपकी मृत्यु हो जाए तो आपका जीवनसाथी आपके APY खाते में उस दिन तक किस्तें भर सकता है जिस दिन आप 60 साल के होते। इसके बाद जीवनसाथी को इस खाते से जीवन भर पेंशन मिलेगी।'));
  assert.ok(html.includes('दूसरे विकल्प में जीवनसाथी या नॉमिनी को उस समय तक खाते में जमा पूरी रकम वापस मिलती है। अगर आप अविवाहित हैं तो पूरी जमा रकम नॉमिनी को मिलेगी।'));
  assert.match(html, /18 साल पूरे होने से 40वें जन्मदिन तक/);
  assert.match(html, /एक व्यक्ति सिर्फ़ एक APY खाता खोल सकता है। नॉमिनी का विवरण देना ज़रूरी है।/);
  assert.match(html, /हर बार की किस्त<span class="apy-condition" hidden> \(पात्र होने पर\)<\/span>/);
  const rates = [];
  const frequencies = ['monthly', 'quarterly', 'half-yearly'];
  for (let age = 18; age <= 40; age++) {
    for (const [tier, nominee] of [170000, 340000, 510000, 680000, 850000].entries()) {
      for (const [index, frequency] of frequencies.entries()) {
        const pension = (tier + 1) * 1000;
        const result = apyContribution(age, pension, frequency);
        const { installment } = result;
        assert.deepEqual(result, { installment, years: 60 - age, pension, nominee,
          total: installment * [12, 4, 2][index] * (60 - age) });
        rates.push(installment);
      }
    }
  }
  assert.equal(rates.length, 345);
  assert.equal(rates.reduce((sum, n) => sum + n, 0), 442978);
  assert.equal(rates.reduce((sum, n, i) => sum + n * (i + 1), 0), 102002333);
  const table = html.match(/<tbody>([\s\S]*?)<\/tbody>/)[1];
  assert.deepEqual([...table.matchAll(/<td>([\d,]+)<\/td>/g)].map(m => Number(m[1].replaceAll(',', ''))), rates);
  assert.deepEqual([...table.matchAll(/<th scope="row">(\d+)<\/th>/g)].map(m => +m[1]), Array.from({ length: 23 }, (_, i) => i + 18));

  const fields = { age: { value: '30' }, pension: { value: '1000' }, frequency: { value: 'monthly' } };
  const note = {}, results = {}, condition = {}, events = {};
  const outputs = Object.fromEntries([...html.matchAll(/data-value="(\w+)"/g)].map(([, value]) => [value, { dataset: { value } }]));
  const box = { elements: fields, classList: { toggle() {} },
    querySelector: key => ({ '.cnote': note, '.results': results, '.apy-condition': condition })[key],
    querySelectorAll: () => Object.values(outputs),
    addEventListener(key, fn) { events[key] = fn; } };
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes(apyContribution.toString()));
  vm.runInNewContext(script, { document: { querySelector: () => box } });
  assert.equal(outputs.installment.textContent, '₹116');
  for (const age of ['39', '40', '39', '40', '41']) {
    fields.age.value = age;
    events.input();
    assert.equal(results.hidden, age === '41');
    assert.equal(condition.hidden, age !== '40');
    assert.equal(outputs.installment.textContent, { 39: '₹264', 40: '₹291', 41: '' }[age]);
    if (age === '39') assert.equal(note.textContent, '');
    if (age === '40') assert.match(note.textContent, /40वें जन्मदिन तक ही जुड़ सकते हैं। अगले दिन से आप नहीं जुड़ सकते। बैंक से अपनी पात्रता पक्की करें।/);
    if (age === '41') assert.match(note.textContent, /इस उम्र में आप नहीं जुड़ सकते/);
  }
  for (const [age, pension, frequency, installment, total, nominee] of [
    [18, 1000, 'monthly', 42, 21168, 170000], [40, 5000, 'monthly', 1454, 348960, 850000],
    [30, 5000, 'quarterly', 1743, 209160, 850000], [35, 3000, 'half-yearly', 3313, 165650, 510000]
  ]) {
    fields.age.value = String(age);
    fields.pension.value = String(pension);
    fields.frequency.value = frequency;
    events.input();
    assert.equal(results.hidden, false);
    assert.equal(outputs.years.textContent, (60 - age) + ' साल');
    for (const [key, value] of Object.entries({ installment, pension, total, nominee }))
      assert.equal(outputs[key].textContent, '₹' + value.toLocaleString('en-IN'));
  }
  const wholeAge = /^उम्र सिर्फ़ पूरे अंकों में लिखें।$/;
  for (const [age, message] of [['17', /नहीं जुड़ सकते/], ['41', /नहीं जुड़ सकते/], ['', /उम्र भरें/],
    ['  ', /उम्र भरें/], ['30.5', wholeAge], ['2e1', wholeAge], ['abc', wholeAge], ['-20', wholeAge]]) {
    fields.age.value = age;
    events.submit({ preventDefault() {} });
    assert.match(note.textContent, message);
    assert.equal(results.hidden, true);
    assert.equal(outputs.total.textContent, '');
  }
}

const { insuranceReport } = require('../insurance.cjs');
const old = read('tools/pmjjby-pmsby/index.html');
assert.match(old, /<meta name="robots" content="noindex, follow">/);
assert.match(old, /<meta http-equiv="refresh" content="5; url=https:\/\/seedhamatlab.com\/tools\/pmjjby\/">/);
assert.doesNotMatch(sitemap, /pmjjby-pmsby/);

function checkInsurance(html, id) {
  const lifePage = id === 'pmjjby';
  const scheme = id.toUpperCase();
  for (const page of ['index.html', 'bank-karmchari/index.html', 'shabdkosh/' + id + '/index.html'])
    assert.ok(read(page).includes('href="/tools/' + id + '/"'), page);
  for (const phrase of [`<h1>${scheme} Calculator</h1>`, `href="/shabdkosh/${id}/"`,
    `href="https://jansuraksha.gov.in/Files/${scheme}/ENGLISH/Rules.pdf" target="_blank" rel="noopener"`,
    '1 जून से 31 मई', lifePage ? 'दोबारा जुड़ने पर भी 30 दिन' : '₹1 लाख', 'एक ही खाते से',
    'नज़दीकी जन्मदिन', '₹2 लाख', 'type="submit">हिसाब देखें', 'नवीनीकरण के समय पात्र रहना ज़रूरी है',
    'इस बार का प्रीमियम', 'हर अगले साल', 'बीमा कवर', 'आखिरी साल आपके जन्मदिन पर निर्भर है', 'प्रीमियम की दर बदल सकती है'])
    assert.ok(html.includes(phrase), phrase);
  assert.equal(html.match(/<select name="month">(.*?)<\/select>/)[1].match(/<option /g).length, 12);
  assert.equal(html.includes('पैसा वापस नहीं मिलता'), lifePage);
  assert.deepEqual([...html.matchAll(/<button role="tab"[^>]*>(.*?)<\/button>/g)].map(m=>m[1]), ['हिसाब','रिपोर्ट','ग्राफ़','जानकारी']);
  assert.ok(html.includes(`aria-labelledby="${id}-tab-3"><details>`));
  assert.match(html, /<summary>कब जुड़ सकते हैं[?]<\/summary><p>[^<]*नवीनीकरण का प्रीमियम 25 मई के बाद से 1 जून तक कट सकता है।/);
  const rules = html.match(/<summary>नियम कहाँ पढ़ें[?]<\/summary><p>(.*?)<\/p>/)[1];
  const formPath = lifePage ? 'PMJJBY/English/applicationform.pdf' : 'PMSBY/English/ApplicationForm.pdf';
  assert.ok(rules.includes(`href="https://jansuraksha.gov.in/Files/${formPath}" target="_blank" rel="noopener"`));
  assert.ok(rules.includes(`${scheme} का सहमति फ़ॉर्म (PDF)`));
  const tabs = Array.from({ length: 4 }, () => ({
    setAttribute(key,value) { this[key] = value; }, focus() { focused = this; }
  }));
  let focused;
  const panels = [{},{},{},{}];
  const list = { hidden: true };
  const tabScript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function connectTabs'));
  vm.runInNewContext(tabScript, { document: { getElementById: () => ({
    querySelectorAll: key => key === '[role=tab]' ? tabs : panels, querySelector: () => list
  }) } });
  assert.equal(list.hidden, false);
  for (const [from,key,to] of [[0,'ArrowLeft',3],[3,'ArrowRight',0],[0,'End',3],[3,'Home',0],[0,'ArrowRight',1]]) {
    tabs[from].onkeydown({key, preventDefault() {}});
    assert.equal(focused, tabs[to]);
    tabs.forEach((tab,i) => {
      assert.equal(tab['aria-selected'], String(i===to));
      assert.equal(tab.tabIndex, i===to ? 0 : -1);
      assert.equal(panels[i].hidden, i!==to);
    });
  }
  const form = html.match(/<form novalidate>([\s\S]*?)<\/form>/)[1];
  assert.equal(form.includes('name="mode"'), lifePage);
  assert.equal(form.includes('बीमा बंद होने के बाद फिर जुड़ रहे हैं तो “नया” चुनें।'), lifePage);
  if (lifePage) assert.match(html, /नया नामांकन.*50 साल.*महीने के हिसाब से.*30 दिन/);
  const elements = { age: { value: '30' }, month: { value: '12', parentElement: {} } };
  if (lifePage) elements.mode = { value: 'new' };
  const joiningPeriod = html.match(/<p class="fine">(पहला साल चुने हुए महीने से.*?)<\/p>/)[1];
  const nodes = { form: { elements }, '.report .fine': { textContent: joiningPeriod } };
  const root = { querySelector: key => nodes[key] ??= { setAttribute(k,v) { this[k] = v; } } };
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes(insurancePremium.toString()));
  vm.runInNewContext(script, { document: { getElementById: () => root } });
  assert.ok(nodes['.result'].innerHTML.includes(lifePage ? '₹228' : '₹20'));
  nodes['.monthly'].onclick();
  assert.match(nodes['.months'].innerHTML, /एक ही बार जोड़ा गया है। बाकी महीनों में ₹0/);
  assert.equal(nodes['.years'].hidden, true);
  assert.equal(nodes['.months'].hidden, false);
  nodes['.yearly'].onclick();
  assert.equal(nodes['.years'].hidden, false);
  assert.equal(nodes['.months'].hidden, true);
  function update(age, month, mode, submit = false) {
    elements.age.value = String(age);
    elements.month.value = String(month);
    if (lifePage) elements.mode.value = mode;
    if (!submit) return nodes.form.oninput();
    let prevented = false;
    nodes.form.onsubmit({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
  }
  function visibility(hidden) {
    for (const k of ['.result','.report','.graph']) assert.equal(nodes[k].hidden, hidden);
    for (const k of ['.result','.years','.months','.plot']) assert.equal(nodes[k].innerHTML === '', hidden);
  }
  for (const [age, month, mode, life, accident, total, annual] of [
    [30, 12, 'new', 228, 20, 248, 456], [30, 6, 'new', 436, 20, 456, 456],
    [51, 12, 'new', 0, 20, 20, 20], [17, 6, 'new', 0, 0, 0, 0], [71, 6, 'new', 0, 0, 0, 0],
    [50, 3, 'new', 114, 20, 134, 456], [18, 9, 'new', 342, 20, 362, 456],
    [54, 3, 'renewal', 436, 20, 456, 456], [55, 3, 'renewal', 0, 20, 20, 20],
    [49, 3, 'new', 114, 20, 134, 456], [53, 3, 'renewal', 436, 20, 456, 456],
    [68, 5, 'new', 0, 20, 20, 20], [68, 5, 'renewal', 0, 20, 20, 20],
    [69, 5, 'renewal', 0, 20, 20, 20], [69, 5, 'new', 0, 20, 20, 20], [70, 6, 'new', 0, 0, 0, 0], [70, 6, 'renewal', 0, 0, 0, 0]
  ]) {
    update(age, month, mode);
    const r = insurancePremium(age, month, mode);
    assert.deepEqual([r.pmjjby,r.pmsby,r.total,r.lifeAnnual,r.accidentAnnual,r.annual],
      [life,accident,total,life ? 436 : 0,accident,annual]);
    visibility(!r[id]);
    assert.equal(nodes['.status'].textContent, lifePage ? r.lifeStatus : insurancePremium(age, month, 'new').accidentStatus);
    if (r[id]) {
      assert.ok(nodes['.result'].innerHTML.includes(`इस बार का प्रीमियम${r[id+'Condition']}</small><b>₹${r[id]}</b>`));
      const result = nodes['.result'].innerHTML;
      const monthly = nodes['.months'].innerHTML;
      const renewal = lifePage && mode === 'renewal';
      const last = age === (lifePage ? 54 : 69);
      if (renewal) {
        assert.match(result, /<li>इस बार नवीनीकरण के लिए <b>₹436<\/b> लगेंगे। यह रकम 25 मई के बाद से 1 जून तक कट सकती है। 25 मई तक खाते में पूरी रकम रख लें। अगर 1 जून तक पैसा नहीं कटा और बीमा बंद हो गया, तो “नया” चुनकर अपनी पात्रता देखें।<\/li>/);
        assert.doesNotMatch(result, /मार्च|दिसंबर|अगली 1 जून से/);
      }
      if (last && !renewal) {
        assert.doesNotMatch(monthly, /25 मई|नवीनीकरण का प्रीमियम/);
        assert.doesNotMatch(result, /25 मई/);
      } else {
        assert.ok(monthly.startsWith('<p>इस रिपोर्ट में नवीनीकरण का प्रीमियम जून में जोड़ा गया है। असली कटौती 25 मई के बाद से 1 जून तक हो सकती है। <strong>हमारी सलाह है कि 25 मई तक खाते में पूरी रकम रख लें।</strong></p>'));
      }
      if (last) {
        assert.doesNotMatch(result, /हर अगले साल|अगली 1 जून से|इसके बाद हर साल|प्रीमियम की दर बदल सकती है/);
        assert.match(result, /इस हिसाब में यही आखिरी किस्त है।/);
      } else {
        const next = lifePage ? 436 : 20;
        assert.ok(result.includes(`<small>हर अगले साल</small><b>₹${next}</b>`), id + ' annual premium');
        if (renewal) assert.match(result, /इसके बाद हर साल बीमा जारी रखने पर <b>₹436<\/b> लगेंगे। आगे प्रीमियम की दर बदल सकती है।/);
        else assert.ok(result.includes(`अगली 1 जून से हर साल बीमा जारी रखने पर <b>₹${next}</b> लगेंगे। पैसा 25 मई के बाद से 1 जून तक कट सकता है। आगे प्रीमियम की दर बदल सकती है।`));
        assert.doesNotMatch(result, /यही आखिरी किस्त/);
      }
      assert.ok(nodes['.plot'].innerHTML.includes('<polyline'));
      for (const key of ['.report-status','.graph-status'])
        assert.equal(nodes[key].textContent, r[id+'Condition'] ? nodes['.status'].textContent : '');
    }
    const definite = mode === 'new' ? 'जुड़ सकते हैं।' : 'नवीनीकरण कर सकते हैं।';
    const warning = `अगर पिछले जन्मदिन को 6 महीने से ज़्यादा हो गए हैं, तो नियम के मुताबिक आपकी उम्र एक साल ज़्यादा (${age + 1} साल) गिनी जा सकती है। बैंक से अपनी पात्रता पक्की करें।`;
    const lifeCheck = (age === 50 && mode === 'new') || (age === 54 && mode === 'renewal');
    const accidentCheck = age === 69;
    if (life) assert.equal(r.lifeStatus, lifeCheck ? warning : definite);
    if (accident) assert.equal(r.accidentStatus, accidentCheck ? warning : definite);
    const condition = ' (पात्र होने पर)';
    assert.equal(r.pmjjbyCondition, lifeCheck ? condition : '');
    assert.equal(r.pmsbyCondition, accidentCheck ? condition : '');
    assert.equal(r.totalCondition, lifeCheck || accidentCheck ? condition : '');
    if (age === 51) assert.match(r.lifeStatus, /नहीं जुड़ सकते/);
    if (age === 55) assert.match(r.lifeStatus, /55 साल.*खत्म/);
    if (age === 70) assert.match(r.accidentStatus, /70 साल.*खत्म.*बैंक/);
  }
  const premiums = [228, 228, 114, 114, 114, 436, 436, 436, 342, 342, 342, 228];
  if (lifePage) {
    const rendered = () => ['.result', '.years', '.months', '.plot'].map(key => nodes[key].innerHTML);
    update(30, 6, 'renewal');
    const june = rendered();
    assert.match(nodes['.months'].innerHTML, /<tbody><tr><th scope="row">जून<\/th><td>₹436<\/td>/);
    for (const [i, premium] of premiums.entries()) {
      update(30, i + 1, 'new');
      elements.mode.value = 'renewal';
      nodes.form.oninput();
      assert.equal(elements.month.parentElement.hidden, true);
      assert.equal(elements.month.disabled, true);
      assert.equal(nodes['.report .fine'].textContent, 'बीमा वर्ष 1 जून से 31 मई तक है। रिपोर्ट में प्रीमियम 1 जून को जोड़ा है।');
      assert.deepEqual(rendered(), june);
      elements.mode.value = 'new';
      nodes.form.oninput();
      assert.equal(elements.month.parentElement.hidden, false);
      assert.equal(elements.month.disabled, false);
      assert.equal(elements.month.value, String(i + 1));
      assert.equal(nodes['.report .fine'].textContent, joiningPeriod);
      assert.ok(nodes['.result'].innerHTML.includes(`में जुड़ने पर इस बार <b>₹${premium}</b>`));
    }
  }
  for (const [i, premium] of premiums.entries()) {
    assert.equal(insurancePremium('३०', i + 1, 'new').pmjjby, premium);
    assert.equal(insurancePremium(51, i + 1, 'renewal').pmjjby, 436);
  }
  for (const [value, message] of [['', /अपनी उम्र/], ['  ', /अपनी उम्र/], ['30.5', /दशमलव/],
    ['-1', /सही उम्र/], ['abc', /सही उम्र/], ['0', /सही उम्र/], ['121', /सही उम्र/]]) {
    update(30, 12, 'new');
    visibility(false);
    update(value, 12, 'new', true);
    assert.match(nodes['.status'].textContent, message);
    visibility(true);
  }
  const limit = lifePage ? 55 : 70;
  const annual = lifePage ? 436 : 20;
  for (let age = 18; age < limit; age++) for (const mode of (lifePage ? ['new','renewal'] : [undefined])) {
    for (let month = 1; month <= 12; month++) {
      const { rows, total } = insuranceReport(id, age, month, mode);
      if (lifePage && mode === 'new' && age > 50) {
        assert.equal(rows.length, 0);
        continue;
      }
      const first = lifePage && mode === 'new' ? premiums[month - 1] : annual;
      assert.equal(rows.length, limit - age);
      assert.equal(total, first + (limit - age - 1) * annual);
      let sum = 0;
      for (const [i,row] of rows.entries()) {
        assert.equal(row.age, age+i);
        assert.equal(row.year, i+1);
        assert.equal(row.premium, i ? annual : first);
        assert.equal(row.total, sum += row.premium);
        assert.deepEqual(row.payments.map(p=>p.month), [6,7,8,9,10,11,12,1,2,3,4,5].slice(i || mode === 'renewal' ? 0 : (month + 6) % 12));
        assert.equal(row.payments[0].amount, row.premium);
        assert.ok(row.payments.slice(1).every(p=>p.amount===0));
        assert.equal(row.payments.reduce((n,p)=>n+p.amount,0), row.premium);
      }
      assert.equal(sum,total);
    }
  }
}

for (const id of Object.keys(specs)) {
  assert.doesNotMatch(calculator(id, []), /शब्दकोश में पढ़िए/);
  const url = '/tools/' + id + '/';
  assert.ok(hub.includes('href="' + url + '"') && sitemap.includes(url + '</loc>'));
  const html = read('tools/' + id + '/index.html');
  assert.ok(hub.includes(specs[id][0] + ' · Open calculator →'));
  if (id === 'apy') {
    checkApy(html);
    continue;
  }
  if (id === 'pmjjby' || id === 'pmsby') {
    checkInsurance(html, id);
    continue;
  }
  if (id === 'sip') {
    assert.match(html, /NAV/);
    assert.match(html, /Fund statement/);
    assert.doesNotMatch(html, /FD receipt/);
  } else if (['fd', 'rd', 'interest'].includes(id)) {
    assert.doesNotMatch(html, /NAV/, id);
  }
  const recurring = id === 'rd' || id === 'sip';
  for (const label of [recurring ? 'Monthly amount (₹)' : 'Amount (₹)',
    id === 'sip' ? 'Estimated annual return (%)' : 'Annual interest rate (%)', 'Tenure (months)'])
    assert.ok(html.includes('<label>' + label + '<span'), id);
  assert.ok(html.includes('type="submit">Calculate</button>'));
  assert.ok(html.includes(specs[id][4] + ' ' + (recurring ? '0% पर कुल रकम = P·n।' : '') + '</p>\n  <p>'));
  const sourceSection = html.match(/<h2>हिसाब कैसे होता है\?<\/h2>([\s\S]*?)<p>सीमा:/)?.[1];
  assert.ok(sourceSection, id);
  const sourceLinks = [...sourceSection.matchAll(/<a href="([^"]+)" target="_blank" rel="noopener">/g)];
  assert.deepEqual(sourceLinks.map(match => match[1]), sourceUrls[id], id);
  const prepay = id === 'loan-prepayment';
  if (prepay) {
    assert.ok(html.indexOf('EMI वही रहती है') >= 0 && html.indexOf('EMI वही रहती है') < html.indexOf('<form class="calc"'));
    for (const text of ['href="/tools/emi/"', 'href="/shabdkosh/prepayment/"', 'बैंक EMI घटाने का विकल्प',
      'अपने लोन के कागज़ और बैंक से पक्का करें', '₹1,075', 'name="paid"', 'name="lumpSum"'])
      assert.ok(html.includes(text), text);
    assert.match(sourceSection, /EMI के गणित का आधार/);
  } else if (id === 'emi') {
    assert.match(sourceSection, /पैरा 348\(3\)/);
  } else {
    assert.ok(sourceSection.includes('किसी सरकारी circular का सूत्र नहीं।'), id);
    const note = id === 'sip'
      ? 'SIP में return तय नहीं होता; असली रकम Fund की NAV और हर किस्त की तारीख पर निर्भर करती है, इसलिए अपने Fund statement से मिलाइए।'
      : 'Bank का असली हिसाब (compounding की अवधि, TDS) अलग हो सकता है, इसलिए अपनी FD/RD receipt या Bank की जानकारी से मिलाइए।';
    assert.ok(sourceSection.includes(note), id);
  }
  if (prepay) assert.match(html, /बचत बिना round किए निकाली गई है।/);
  else assert.ok(html.includes('<p class="cfine">सभी रकम नज़दीकी रुपये तक round की जाती है, इसलिए मूलधन + ब्याज का जोड़ कभी-कभी ₹1 अलग दिख सकता है।</p>'));
  for (const attrs of ['name="amount" min="1" max="10000000000" step="0.01"',
    'name="rate" min="0" max="100" step="0.01"', 'name="months" min="1" max="600" step="1"'])
    assert.ok(html.includes(attrs));
  const allowDays = id === 'fd' || id === 'interest';
  const options = html.match(/<select name="unit"[^>]*>(.*?)<\/select>/)[1];
  assert.equal(options, '<option value="months">Months</option>' +
    (allowDays ? '<option value="days">Days</option>' : '') + '<option value="years">Years</option>' +
    (id === 'interest' ? '<option value="dates">Dates</option>' : ''));
  assert.equal((html.match(/type="date"/g) || []).length, id === 'interest' ? 2 : 0);
  assert.ok(html.includes('n = कुल महीने। साल चुनने पर n = साल × 12।'));
  assert.ok(html.includes('सीमा: दर 0–100% (दो दशमलव तक), रकम ₹1,000 करोड़ तक और अवधि 1–600 महीने' +
    (allowDays ? ', 1–18,250 दिन' : '') + ' या 1–50 साल। अवधि में दशमलव न लिखें।'));
  assert.equal(html.includes('1 साल = 365 दिन माना है।'), allowDays);
  assert.equal(html.includes('अपनी एफडी की रसीद से मिलाइए।'), id === 'fd');
  if (id === 'interest') {
    for (const text of ['पहला दिन गिना जाता है, आखिरी दिन नहीं', 'बैंक की रसीद या खाता विवरण से मिलाइए',
      'इकाई बदलने पर संख्या वही रहती है', 'Start date', 'End date']) assert.ok(html.includes(text));
  }
  if (id === 'interest') assert.ok(html.includes('₹1,00,000 × 8/100 × 684/365 ≈ ₹14,992।'));
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(m => m[1]).find(s => s.includes(calculate.toString()));
  assert.ok(script, id);
  const fields = { amount: { value: '123456' }, rate: { value: '0' }, unit: { value: 'months' },
    months: { value: '1', labels: [{ firstChild: {} }] } };
  if (prepay) Object.assign(fields, {
    paid: { value: '3' }, lumpSum: { value: '30000' }, amount: { value: '120000' },
    months: { value: '12', labels: [{ firstChild: {} }] }
  });
  const range = {};
  if (id === 'interest') Object.assign(fields, {
    mode: { value: 'simple' }, startDate: {}, endDate: {}, dayCount: {}
  });
  const note = {}, result = { dataset: { value: 'total' } }, events = {};
  const principal = { dataset: { value: 'principal' } };
  const interest = { dataset: { value: 'interest' } };
  const outputs = prepay ? [...html.matchAll(/data-value="([^"]+)"/g)].map(m => ({ dataset: { value: m[1] } }))
    : [result, interest, principal];
  const box = { elements: fields, dataset: { tool: id }, classList: { toggle() {} },
    querySelector: selector => selector === '.date-range' ? range : note, querySelectorAll: () => outputs,
    addEventListener(key, fn) { events[key] = fn; } };
  vm.runInNewContext(script, { document: { querySelector: () => box } });
  if (prepay) {
    const show = () => outputs.map(el => el.textContent);
    assert.deepEqual(show(), ['₹0', '3', '9', '₹90,000', '₹10,000', '₹0', '₹0']);
    fields.months.value = '1';
    switchUnit('years', '50');
    assert.deepEqual(show(), ['₹0', '3', '9', '₹90,000', '₹10,000', '₹0', '₹0']);
    fields.lumpSum.value = '90000.01';
    events.input();
    assert.match(note.textContent, /बाकी मूलधन/);
    assert.deepEqual(show(), Array(7).fill('—'));
    fields.lumpSum.value = '90000';
    events.input();
    assert.equal(note.textContent, '');
    assert.deepEqual(show(), ['₹0', '9', '3', '₹90,000', '₹10,000', '₹0', '₹0']);
    continue;
  }
  assert.equal(result.textContent, '₹1,23,456');
  if (id === 'interest') {
    // Principal in paise, rate in basis points. Round only the final rupees.
    function verify(paise, bp, months) {
      fields.amount.value = String(paise / 100);
      fields.rate.value = String(bp / 100);
      fields.months.value = String(months);
      events.input();
      const denominator = 100n * 10000n * 12n;
      const numerator = BigInt(paise) * BigInt(bp) * BigInt(months);
      const format = x => '₹' + ((x + denominator / 2n) / denominator).toLocaleString('en-IN');
      assert.equal(interest.textContent, format(numerator));
      assert.equal(result.textContent, format(numerator + BigInt(paise) * 120000n));
    }
    assert.ok(html.includes('data-value="principal"'));
    verify(149, 10000, 12);
    assert.deepEqual([principal.textContent, interest.textContent, result.textContent], ['₹1', '₹1', '₹3']);
    verify(100000, 900, 23);
    assert.equal(interest.textContent, '₹173');
    assert.equal(result.textContent, '₹1,173');
    let seed = 837;
    const random = limit => (seed = seed * 48271 % 2147483647) % limit;
    for (let i = 0; i < 1000; i++) verify(100 + random(1e9), random(10001), 1 + random(600));
    fields.amount.value = '1000';
    fields.rate.value = '10';
    fields.months.value = '24';
    events.input();
    assert.equal(result.textContent, '₹1,200');
    fields.mode.value = 'compound';
    events.input();
    assert.equal(result.textContent, '₹1,210');
  }
  fields.amount.value = '100000';
  fields.rate.value = '8';
  fields.months.value = '24';
  events.input();
  const twoYears = result.textContent;
  fields.months.value = '2';
  function switchUnit(unit, max) {
    const before = fields.months.value;
    fields.unit.value = unit;
    events.input();
    assert.equal(fields.months.value, before);
    assert.equal(fields.months.max, max);
    assert.equal(fields.months.labels[0].firstChild.nodeValue, 'Tenure (' + unit + ')');
  }
  switchUnit('years', '50');
  assert.equal(result.textContent, twoYears);
  fields.months.value = '684';
  if (allowDays) {
    switchUnit('days', '18250');
    assert.equal(interest.textContent, id === 'fd' ? '₹16,002' : '₹15,514');
  }
  if (id === 'interest') {
    fields.unit.value = 'dates';
    function setDates(start, end) {
      fields.startDate.valueAsNumber = Date.parse(start);
      fields.endDate.valueAsNumber = Date.parse(end);
      events.input();
    }
    for (const [start, end, days, amount, rate, expected] of [
      ['2025-02-15', '2026-12-31', 684, 100000, 8, 14992],
      ['2024-02-28', '2024-03-01', 2, 100000, 7.5, 41],
      ['2025-02-28', '2025-03-01', 1, 100000, 7.5, 21],
      ['2026-01-01', '2027-01-01', 365, 50000, 9, 4500],
      ['2026-12-30', '2026-12-31', 1, 100000, 10, 27],
      ['2000-01-01', '2049-12-19', 18250, 100000, 8, 400000]
    ]) {
      fields.amount.value = String(amount);
      fields.rate.value = String(rate);
      fields.mode.value = 'simple';
      setDates(start, end);
      assert.equal(fields.dayCount.value, days + ' दिन');
      assert.equal(interest.textContent, '₹' + expected.toLocaleString('en-IN'));
      fields.mode.value = 'compound';
      events.input();
      const compound = calculate('compound', amount, rate, days, 1, 'days');
      assert.equal(interest.textContent, '₹' + compound.rounded.interest.toLocaleString('en-IN'));
    }
    assert.equal(range.hidden, false);
    assert.equal(fields.months.labels[0].hidden, true);
    for (const [end, message] of [['', /चुनिए/], ['2000-01-01', /के बाद/],
      ['1999-12-31', /के बाद/], ['2049-12-20', /18,250/]]) {
      setDates('2000-01-01', end);
      assert.match(note.textContent, message);
      assert.equal(interest.textContent, '—');
      assert.equal(fields.dayCount.value, '—');
    }
    switchUnit('days', '18250');
    assert.equal(range.hidden, true);
    assert.equal(fields.months.labels[0].hidden, false);
    assert.equal(fields.months.value, '684');
    assert.equal(interest.textContent, '₹15,514');
  }
  switchUnit('months', '600');
  assert.match(note.textContent, /1 to 600 months/);
  assert.equal(result.textContent, '—');
  fields.months.value = '12';
  events.input();
  assert.equal(note.textContent, '');
  fields.amount.value = '';
  events.input();
  assert.ok(note.textContent && result.textContent === '—');
}

const prepayment = (p, rate, n, k, lump, unit = 'months') =>
  calculate('loan-prepayment', p, rate, n, 4, unit, k, lump);
for (const [p, rate, n, k, lump, emi, balance, oldInterest, newInterest, savings, months, saved] of [
  [3000000, 8.5, 240, 12, 200000, 26035, 2940293, 3248327, 2560812, 687516, 206, 34],
  [500000, 11, 60, 24, 100000, 10871, 332060, 152273, 120338, 31934, 48, 12],
  [1000000, 9, 120, 1, 50000, 12668, 994832, 520109, 452206, 67904, 111, 9],
  [100000, 12, 12, 6, 20000, 8885, 51492, 6619, 5543, 1075, 10, 2],
  [120000, 0, 12, 3, 30000, 10000, 90000, 0, 0, 0, 9, 3],
  [2500000, 8.75, 300, 60, 500000, 20554, 2325828, 3666077, 2184995, 1481083, 204, 96],
  [2010, 12, 2, 1, 1010, 1020, 1010, 30, 20, 10, 1, 1]
]) {
  const actual = prepayment(p, rate, n, k, lump);
  assert.deepEqual(actual, { months: BigInt(months), savedMonths: BigInt(saved), rounded: {
    emi: BigInt(emi), balance: BigInt(balance), oldInterest: BigInt(oldInterest),
    newInterest: BigInt(newInterest), savings: BigInt(savings)
  } });
  if (n % 12 === 0) assert.deepEqual(prepayment(p, rate, n / 12, k, lump, 'years'), actual);
}
for (const k of [0, -1, 12, 13, 1.5, '', '1.0000000000000001'])
  assert.match(prepayment(120000, 0, 12, k, 1000).error, /किस्तों/);
for (const lump of [0, -1, 0.001, '', '100.001'])
  assert.match(prepayment(120000, 0, 12, 3, lump).error, /एकमुश्त/);
assert.match(prepayment(2010, 12, 2, 1, 1010.01).error, /बाकी मूलधन/);
assert.equal(prepayment(2010, 12, 2, 1, 1009.99).savedMonths, 0n);
assert.match(prepayment(100000, 12, 12.5, 6, 20000).error, /Tenure/);
assert.match(prepayment(0, 12, 12, 6, 20000).error, /Amount/);

function check(kind, p, rate, months, expected, frequency) {
  const result = calculate(kind, p, rate, months, frequency);
  const actual = kind === 'emi' ? result.emi : result.total;
  assert.ok(Math.abs(actual - expected) < 0.00001, kind + ': ' + actual);
  assert.ok(Math.abs(result.interest - (result.total - result.principal)) < 0.00001);
}
// EMI: each month balance = old balance * 1.01 - payment.
// 2010 * 1.01 - 1020.1 = 1010, then 1010 * 1.01 - 1020.1 = 0.
check('emi', 2010, 12, 2, 1020.1);
check('emi', 1000, 12, 1, 1010); // 1000 + 10
check('emi', 12000, 0, 12, 1000); // 12000 / 12
// FD: credit 2% per quarter, 1% per month or 5% per half-year.
check('fd', 10000, 8, 12, 10824.3216); // 10200 -> 10404 -> 10612.08 -> 10824.3216
check('fd', 1000, 12, 2, 1020.1, 12); // 1010 + 10.1
check('fd', 2000, 10, 12, 2205, 2); // 2100 + 105
// RD: value each deposit separately for 1..n months at 2% per quarter.
for (const n of [1, 3, 12]) {
  let value = 0;
  for (let k = 1; k <= n; k++) value += 1000 * 1.02 ** (k / 3);
  check('rd', 1000, 8, n, value);
}
// SIP: add 1000 before each month's 1% return.
check('sip', 1000, 12, 1, 1010);
check('sip', 1000, 12, 2, 2030.1); // 2010 * 1.01
check('sip', 1000, 12, 3, 3060.401); // 3030.1 * 1.01
// Simple: same rupee interest every month.
check('simple', 1000, 12, 1, 1010); // +10
check('simple', 2000, 6, 18, 2180); // +18 * 10
check('simple', 3000, 8, 24, 3480); // +24 * 20
// Compound: credit each year's interest to the next opening balance.
check('compound', 1000, 10, 12, 1100); // +100
check('compound', 1000, 10, 24, 1210); // 1100 + 110
check('compound', 2000, 5, 36, 2315.25); // 2100 -> 2205 -> 2315.25
for (const kind of ['emi', 'fd', 'rd', 'sip', 'simple', 'compound']) {
  for (const r of [101, 100.01, 0.001, 7.125, '7.250', '100.000000000000001'])
    assert.equal(calculate(kind, 100, r, 12).error, 'Rate must be 0% or 0.01%–100%, up to 2 decimals (e.g. 7.25)');
  for (const p of [0, 0.99, 1.001, 10000000000.01, '10000000000.0000001'])
    assert.match(calculate(kind, p, 8, 12).error, /₹1 to ₹1,000 crore/);
  for (const n of [0, 601, 1.5, '600.00000000000001'])
    assert.equal(calculate(kind, 100, 8, n).error, 'Tenure must be a whole number from 1 to 600 months');
  for (const args of [['1e5', 8, 12], [100, '2e-57', 12], [100, 8, '1E2']])
    assert.match(calculate(kind, ...args).error, /Scientific notation/);
  assert.equal(calculate(kind, 100, 0, 1).total, 100);
  assert.equal(calculate(kind, 100, 0, 12).total, ['rd', 'sip'].includes(kind) ? 1200 : 100);
  for (const bad of ['', -1]) {
    for (const args of [[bad, 8, 12], [100, bad, 12], [100, 8, bad], [100, 8, 1.5]]) {
      const { error } = calculate(kind, ...args);
      assert.ok(error && !error.includes('NaN'));
    }
  }
}

for (const [amount, months, m, expected] of [[1100, 1, 12, 6], [1300, 3, 4, 20]]) {
  const { rounded } = calculate('fd', amount, 6, months, m);
  assert.equal(rounded.interest, BigInt(expected));
  assert.equal(rounded.total, BigInt(amount + expected));
}

for (const kind of ['emi', 'fd', 'rd', 'sip', 'simple', 'compound']) {
  for (const m of kind === 'fd' ? [1, 2, 4, 12] : [4]) {
    for (const years of [1, 2, 50]) {
      const months = calculate(kind, 12345.67, 7.25, years * 12, m);
      assert.deepEqual(calculate(kind, 12345.67, 7.25, years, m, 'years'), months);
      assert.deepEqual(calculate(kind, 12345.67, 7.25, years * 12, m, 'months'), months);
    }
  }
  for (const [unit, max] of [['months', 600], ['years', 50], ['days', 18250]]) {
    if (unit === 'days' && ['emi', 'rd', 'sip'].includes(kind)) {
      assert.equal(calculate(kind, 100, 8, 1, 4, unit).error, 'Select a valid tenure unit');
      continue;
    }
    for (const bad of [0, -1, 1.5, max + 1, '', ' ', '1.0000000000000001'])
      assert.equal(calculate(kind, 100, 8, bad, 4, unit).error,
        `Tenure must be a whole number from 1 to ${max} ${unit}`);
  }
}

const dayCases = [['simple', 1], ['compound', 1], ['fd', 4], ['fd', 12], ['fd', 2], ['fd', 1]];
for (const [p, rate, days, ...expected] of [
  [100000, 8, 684, 14992, 15514, 16002, 16116, 15835, 15514],
  [10000, 8, 365, 800, 800, 824, 830, 816, 800],
  [100000, 7.25, 45, 894, 867, 890, 895, 882, 867],
  [50000, 6.5, 1, 9, 9, 9, 9, 9, 9],
  [100000, 8, 730, 16000, 16640, 17166, 17289, 16986, 16640],
  [100000, 8, 18250, 400000, 4590161, 5148490, 5287818, 4950495, 4590161]
]) {
  dayCases.forEach(([kind, m], i) => {
    const { rounded } = calculate(kind, p, rate, days, m, 'days');
    assert.deepEqual(rounded, { principal: BigInt(p), interest: BigInt(expected[i]),
      total: BigInt(p + expected[i]) }, [kind, m, days].join(' '));
  });
}

// A partial period at the upper limits needs more precision than the
// initial interval. Expected values computed separately with Decimal (100 digits).
assert.deepEqual(calculate('fd', '9999999999.49', 100, 18249, 12, 'days').rounded, {
  principal: 9999999999n, total: 7179941268239495283879985794242n,
  interest: 7179941268239495283869985794242n
});

// Independent oracle. Newton iteration for fractional periods, then use a geometric sum
// for irrational RD and monthly accumulation for SIP. All rational paths retain exact denominators.
const unit = 10n ** 90n;
function monthlyFactor(x, y, span) {
  const target = x * unit ** span / y;
  let q = 2n * unit;
  for (;;) {
    const next = ((span - 1n) * q + target / q ** (span - 1n)) / span;
    if (next >= q) return q;
    q = next;
  }
}
function verifyOracle(kind, paise, bp, months, m = 1) {
  const args = [kind, paise / 100, bp / 100, months, m];
  const { rounded } = calculate(...args);
  const p = BigInt(paise), rate = BigInt(bp), n = BigInt(months);
  let principal = p, total = p, den = 1n;
  if (kind === 'simple') {
    den = 120000n;
    total = p * (den + n * rate);
  } else if (kind === 'emi') {
    if (rate) {
      // Accumulate the future balance and the effect of one paise
      // paid at each month end, both over the same denominator.
      let payments = 0n;
      for (let i = 0; i < months; i++) {
        total *= 120000n + rate;
        den *= 120000n;
        payments = payments * (120000n + rate) + den;
      }
      total *= n;
      den = payments;
    }
  } else if (kind === 'rd' || kind === 'sip') {
    principal *= n;
    total = 0n;
    const rd = kind === 'rd';
    const q = rd ? monthlyFactor(40000n + rate, 40000n, 3n) : 120000n + rate;
    const exactRoot = rd && q ** 3n * 40000n === (40000n + rate) * unit ** 3n;
    if (rd && !exactRoot) {
      // q³ is exact. Only the final one or two months need a root.
      const quarters = n / 3n, rest = n % 3n;
      const num = (40000n + rate) ** quarters * q ** rest;
      const div = 40000n ** quarters * unit ** rest;
      den = (q - unit) * div;
      total = p * q * (num - div);
    } else {
      for (let i = 0; i < months; i++) {
        total = (total + p * den) * q;
        den *= rd ? unit : 120000n;
      }
    }
  } else {
    const y = 10000n * BigInt(m), span = 12n / BigInt(m);
    if (n % span === 0n) {
      for (let i = 0n; i < n / span; i++) {
        total *= y + rate;
        den *= y;
      }
    } else {
      const q = monthlyFactor(y + rate, y, span);
      den = unit;
      total *= unit;
      for (let i = 0; i < months; i++) total = total * q / unit;
    }
  }
  const round = (x, d) => x / d + (x % d * 2n >= d ? 1n : 0n);
  const expected = { principal: round(principal, 100n), total: round(total, den * 100n),
    interest: round(total - principal * den, den * 100n) };
  if (kind === 'emi') expected.emi = round(total, den * 100n * n);
  assert.deepEqual(rounded, expected, args.join(' '));
}
let seed = 621297;
const random = max => (seed = seed * 48271 % 2147483647) % max;
for (const kind of ['emi', 'fd', 'rd', 'sip', 'simple', 'compound']) {
  for (const m of kind === 'fd' ? [1, 2, 4, 12] : [1]) {
    for (let i = 0; i < 5000; i++) {
      const paise = 100 + (random(1000000) * 1000000 + random(1000000)) % 999999999901;
      verifyOracle(kind, paise, random(10001), 1 + random(600), m);
    }
    for (const p of [100, 1e12]) for (const r of [0, 1, 725, 10000])
      for (const n of [1, 599, 600]) verifyOracle(kind, p, r, n, m);
  }
}
assert.equal(calculate('compound', 10000, 10, 24).rounded.total, 12100n);
assert.equal(calculate('fd', 50000, 13, 9, 4).rounded.total, 55035n);
// 1.157625 = 1.05 cubed (63.05% annual).
verifyOracle('rd', 11000, 6305, 1);
for (const cents of [10, 40, 49, 50, 60, 90]) verifyOracle('simple', 999999999900 + cents, 0, 12);
for (let i = 0; i < 2000; i++) verifyOracle("rd", 100 + random(1e9), 6305, 1 + random(60));
for (const [kind, key, expected] of [["emi", "emi", 8885], ["fd", "total", 10824],
  ["rd", "total", 12529], ["sip", "total", 12809], ["simple", "interest", 800], ["compound", "interest", 800]]) {
  const [, , p, rate] = specs[kind] || specs.interest;
  assert.equal(calculate(kind, p, rate, 12).rounded[key], BigInt(expected));
}
assert.match(read("tools/fd/index.html"), /\.prose a\{[^}]*justify-content:flex-start[^}]*min-height:44px/);

// SM_MOBILE=1 node tests/tools.cjs uses the same local browser setup as news.cjs.
async function checkMobile() {
  const tools = process.env.SM_TEST_TOOLS || path.join(require('node:os').homedir(), 'sm-test-tools');
  const { chromium } = require(path.join(tools, 'node_modules', 'playwright-core'));
  const executablePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    for (const id of ['pmjjby','pmsby']) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: true });
      await page.route('**/*', route => route.abort());
      const html = read('tools/' + id + '/index.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,
        s => s.includes('function connectTabs') || s.includes('function insurancePremium') ? s : '');
      await page.setContent(html);
      await page.fill('input[name=age]', '18');
      const check = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, id);
      for (const name of ['हिसाब','रिपोर्ट','ग्राफ़','जानकारी']) {
        await page.getByRole('tab', { name, exact: true }).click();
        await check();
        if (name === 'रिपोर्ट') await page.click('.monthly');
        await page.locator('.tool-tabs details:visible').evaluateAll(items => items.forEach(d => d.open = true));
        await check();
      }
      await page.close();
    }
  } finally { await browser.close(); }
}
if (process.env.SM_MOBILE === '1') checkMobile().then(() => console.log('Tools + mobile PASS'));
else console.log('Tools PASS');

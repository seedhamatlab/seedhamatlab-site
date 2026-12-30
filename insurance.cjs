const calculatorTabs = require('./calculator-tabs.cjs');

function insurancePremium(ageInput, month, mode) {
  const raw = String(ageInput ?? '').trim().replace(/[०-९]/g, d => d.charCodeAt(0) - 2406);
  if (!raw) return { error: 'अपनी उम्र लिखें।' };
  if (/^\d*\.\d*$/.test(raw)) return { error: 'उम्र पूरे साल में लिखें। दशमलव न लगाएँ।' };
  const age = Number(raw);
  if (!/^\d+$/.test(raw) || age < 1 || age > 120)
    return { error: 'सही उम्र लिखें। 1 से 120 तक की संख्या भरें।' };
  if (!/^(?:[1-9]|1[0-2])$/.test(month)) return { error: 'जुड़ने का महीना चुनें।' };
  if (!['new', 'renewal'].includes(mode)) return { error: 'नया या नवीनीकरण चुनें।' };

  const renewal = mode === 'renewal';
  const life = age >= 18 && (renewal ? age < 55 : age <= 50);
  const accident = age >= 18 && age < 70;
  // June is the first month of the insurance year.
  const quarter = Math.floor(((Number(month) + 6) % 12) / 3);
  const pmjjby = life ? (renewal ? 436 : [436, 342, 228, 114][quarter]) : 0;
  const pmsby = accident ? 20 : 0;
  const eligible = renewal ? 'नवीनीकरण कर सकते हैं।' : 'जुड़ सकते हैं।';
  const checkLife = age === (renewal ? 54 : 50);
  const checkAccident = age === 69;
  const checkAge = `अगर पिछले जन्मदिन को 6 महीने से ज़्यादा हो गए हैं, तो नियम के मुताबिक आपकी उम्र एक साल ज़्यादा (${age + 1} साल) गिनी जा सकती है। बैंक से अपनी पात्रता पक्की करें।`;
  const condition = ' (पात्र होने पर)';
  const tooYoung = 'अभी नहीं। 18 साल पूरे होने चाहिए।';
  const lifeStatus = age < 18 ? tooYoung : age >= 55 ? '55 साल पूरे होते ही कवर खत्म हो जाता है।'
    : !life ? '50 साल के बाद नए सिरे से नहीं जुड़ सकते।' : checkLife ? checkAge : eligible;
  const accidentStatus = age < 18 ? tooYoung : !accident
    ? '70 साल पूरे होते ही कवर खत्म हो जाता है। बैंक से पक्का करें।' : checkAccident ? checkAge : eligible;
  return { lifeStatus, accidentStatus, pmjjby, pmsby, total: pmjjby + pmsby,
    pmjjbyCondition: checkLife ? condition : '', pmsbyCondition: checkAccident ? condition : '',
    totalCondition: checkLife || checkAccident ? condition : '',
    lifeAnnual: life ? 436 : 0, accidentAnnual: pmsby, annual: (life ? 436 : 0) + pmsby };
}

const months = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];

function insuranceReport(id, input, month, mode) {
  const life = id === 'pmjjby';
  if (life && mode === 'renewal') month = 6;
  const result = insurancePremium(input, month, life ? mode : 'new');
  const status = result.error || (life ? result.lifeStatus : result.accidentStatus);
  if (!result[id]) return { status, rows: [] };
  const age = Number(String(input).replace(/[०-९]/g, d => d.charCodeAt(0) - 2406));
  const limit = life ? 55 : 70;
  const annual = life ? result.lifeAnnual : result.accidentAnnual;
  let total = 0;
  const rows = Array.from({ length: limit - age }, (_, i) => {
    const start = i ? 6 : Number(month);
    const premium = i ? annual : result[id];
    total += premium;
    const payments = Array.from({ length: 12 - (start + 6) % 12 }, (_, j) =>
      ({ month: (start - 1 + j) % 12 + 1, amount: j ? 0 : premium }));
    return { year: i + 1, age: age + i, premium, total, payments };
  });
  return { status, rows, annual, total, limit, condition: result[id + 'Condition'] };
}

function connectInsurance(root, id, months) {
  const get = selector => root.querySelector(selector);
  const { age, month, mode } = get('form').elements;
  const money = n => '₹' + n.toLocaleString('en-IN');
  const life = id === 'pmjjby';
  const yearly = get('.yearly');
  const monthly = get('.monthly');
  function switchReport(showMonths) {
    yearly.setAttribute('aria-pressed', String(!showMonths));
    monthly.setAttribute('aria-pressed', String(showMonths));
    get('.years').hidden = showMonths;
    get('.months').hidden = !showMonths;
  }
  yearly.onclick = () => switchReport(false);
  monthly.onclick = () => switchReport(true);
  function chart(rows, total) {
    const x = n => 53 + 253 * n / rows.length;
    const y = n => 205 - 168 * n / total;
    const points = rows.map(r => `${x(r.year)},${y(r.total)}`).join(' ');
    const ticks = [...new Set([0, Math.floor(rows.length / 2), rows.length])];
    return `<svg viewBox="-14 0 344 244" width="100%" aria-hidden="true" font-size="12" fill="#bac4cf">
      ${[0, Math.round(total / 2), total].map(v => `<line x1="53" x2="306" y1="${y(v)}" y2="${y(v)}" stroke="#394350"/>
        <text x="49" y="${y(v)+4}" text-anchor="end">${money(v)}</text>`).join('')}
      <polygon points="53,205 ${points} 306,205" fill="#e9b94922"/>
      <polyline points="53,205 ${points}" fill="none" stroke="#e9b949" stroke-width="2.5"/>
      <circle cx="306" cy="37" r="4" fill="#e9b949"/>
      <text x="306" y="22" text-anchor="end" fill="white" font-size="16">${money(total)}</text>
      ${ticks.map(n => `<text x="${x(n)}" y="229" text-anchor="middle">${n ? 'साल '+n : 'शुरू'}</text>`).join('')}
    </svg><details><summary>ग्राफ़ के आँकड़े पढ़ें</summary><ol>${rows.map(r =>
      `<li>साल ${r.year} तक कुल ${money(r.total)}</li>`).join('')}</ol></details>`;
  }
  const period = get('.report .fine');
  const joiningPeriod = period.textContent;
  function update() {
    const renewal = life && mode.value === 'renewal';
    if (life) {
      month.parentElement.hidden = month.disabled = renewal;
      period.textContent = renewal
        ? 'बीमा वर्ष 1 जून से 31 मई तक है। रिपोर्ट में प्रीमियम 1 जून को जोड़ा है।'
        : joiningPeriod;
    }
    const { status, rows, annual, total, limit, condition } = insuranceReport(id, age.value, month.value, mode?.value);
    for (const selector of ['.status', '.report-status', '.graph-status'])
      get(selector).textContent = !rows.length || condition || selector === '.status' ? status : '';
    for (const selector of ['.result', '.report', '.graph']) get(selector).hidden = !rows.length;
    for (const selector of ['.result', '.years', '.months', '.plot']) get(selector).innerHTML = '';
    if (!rows.length) return;
    const first = rows[0];
    const current = money(first.premium);
    const next = money(annual);
    const payment = renewal
      ? `इस बार नवीनीकरण के लिए <b>${current}</b> लगेंगे। यह रकम 25 मई के बाद से 1 जून तक कट सकती है। 25 मई तक खाते में पूरी रकम रख लें। अगर 1 जून तक पैसा नहीं कटा और बीमा बंद हो गया, तो “नया” चुनकर अपनी पात्रता देखें।`
      : `${first.age} साल की उम्र में ${months[month.value-1]} में जुड़ने पर इस बार <b>${current}</b> कटेंगे।`;
    const future = renewal
      ? `इसके बाद हर साल बीमा जारी रखने पर <b>${next}</b> लगेंगे। आगे प्रीमियम की दर बदल सकती है।`
      : `अगली 1 जून से हर साल बीमा जारी रखने पर <b>${next}</b> लगेंगे। पैसा 25 मई के बाद से 1 जून तक कट सकता है। आगे प्रीमियम की दर बदल सकती है।`;
    get('.result').innerHTML = `<div class="premium"><small>इस बार का प्रीमियम${condition}</small><b>${current}</b></div>
      <div class="pair">${rows.length > 1 ? `<div><small>हर अगले साल</small><b>${next}</b></div>` : ''}
      <div><small>बीमा कवर</small><b>₹2 लाख${life ? '' : ' तक'}</b></div></div>
      <ol>
      <li>${payment}</li>
      <li>${rows.length > 1 ? future : 'इस हिसाब में यही आखिरी किस्त है।'}</li>
      <li>${limit} साल की उम्र तक आप कुल करीब <b>${money(total)}</b> देंगे।</li>
      ${life ? `<li>किसी भी वजह से मृत्यु पर ₹2 लाख मिलते हैं।</li>
      <li>पहली बार या दोबारा जुड़ने के पहले 30 दिन में सिर्फ़ दुर्घटना से मृत्यु पर दावा मिलता है।</li>` :
      `<li>दुर्घटना में मृत्यु पर ₹2 लाख मिलते हैं।</li>
      <li>दुर्घटना में स्थायी नुकसान पर ₹1 लाख या ₹2 लाख मिलते हैं। शर्तें जानकारी में देखें।</li>`}
      </ol>`;
    get('.years').innerHTML = `<table><thead><tr><th>साल</th><th>उम्र</th><th>प्रीमियम</th><th>अब तक कुल</th></tr></thead>
      <tbody>${rows.map(r => `<tr><th scope="row">${r.year}</th><td>${r.age}</td><td>${money(r.premium)}</td><td>${money(r.total)}</td></tr>`).join('')}</tbody></table>`;
    const renewalNote = renewal || rows.length > 1
      ? '<p>इस रिपोर्ट में नवीनीकरण का प्रीमियम जून में जोड़ा गया है। असली कटौती 25 मई के बाद से 1 जून तक हो सकती है। <strong>हमारी सलाह है कि 25 मई तक खाते में पूरी रकम रख लें।</strong></p>'
      : '';
    get('.months').innerHTML = `${renewalNote}<p>हर बीमा वर्ष का प्रीमियम एक ही बार जोड़ा गया है। बाकी महीनों में ₹0 दिखाए गए हैं।</p><p>महीने देखने के लिए साल पर दबाएँ।</p>` + rows.map(r =>
      `<details><summary>साल ${r.year} · उम्र ${r.age} · ${money(r.premium)}</summary>
      <table><thead><tr><th>महीना</th><th>प्रीमियम</th></tr></thead><tbody>${r.payments.map(p =>
        `<tr><th scope="row">${months[p.month-1]}</th><td>${money(p.amount)}</td></tr>`).join('')}</tbody></table></details>`).join('');
    get('.plot').innerHTML = chart(rows, total);
  }
  get('form').oninput = update;
  get('form').onsubmit = event => { event.preventDefault(); update(); };
  update();
}

function insuranceCalculator(id, links, externalLink) {
  const life = id === 'pmjjby';
  const scheme = id.toUpperCase();
  const limit = life ? 55 : 70;
  const source = externalLink(`https://jansuraksha.gov.in/Files/${scheme}/ENGLISH/Rules.pdf`, scheme + ' के नियम (PDF)');
  const consent = externalLink(`https://jansuraksha.gov.in/Files/${scheme}/English/${life ? 'applicationform.pdf' : 'ApplicationForm.pdf'}`, scheme + ' का सहमति फ़ॉर्म (PDF)');
  const questions = [
    [scheme + ' क्या है?', (life ? 'यह एक साल का जीवन बीमा है।' : 'यह एक साल का दुर्घटना बीमा है।') + ' इसे हर साल जारी रख सकते हैं।'],
    ['कौन जुड़ सकता है?', life
      ? 'बैंक या डाकघर में खाता हो और उम्र 18 से 50 साल हो। 50 साल के बाद पहली बार नहीं जुड़ सकते।'
      : 'बैंक या डाकघर में खाता हो और 18 साल पूरे हो गए हों। 70 साल की उम्र पर कवर खत्म हो जाता है। इस सीमा के पास हैं तो बैंक से पात्रता पक्की करें।'],
    ['कहाँ और कैसे जुड़ें?', 'अपने बैंक या डाकघर में योजना का फ़ॉर्म भरें और खाते से प्रीमियम अपने आप कटने की सहमति दें।'],
    ['कब जुड़ सकते हैं?', 'बीमा वर्ष 1 जून से 31 मई तक है। 1 जून से कवर के लिए 31 मई तक सहमति दें। बीच में भी जुड़ सकते हैं। तब जिस दिन खाते से प्रीमियम कटेगा, उसी दिन से कवर शुरू होगा। नवीनीकरण का प्रीमियम 25 मई के बाद से 1 जून तक कट सकता है।'],
    ['प्रीमियम कितना है?', life
      ? 'पहली बार जून से अगस्त में जुड़ें तो ₹436, सितंबर से नवंबर में ₹342, दिसंबर से फ़रवरी में ₹228 और मार्च से मई में ₹114 लगते हैं। नवीनीकरण पर पूरे ₹436 लगते हैं।'
      : 'सालाना ₹20। बीच में जुड़ने पर भी पूरे ₹20 लगते हैं।'],
    ...(life ? [['पहले 30 दिन की क्या शर्त है?', 'पहली बार जुड़ने के पहले 30 दिन में दुर्घटना के अलावा किसी और वजह से मृत्यु हो तो दावा नहीं मिलता।']] : []),
    ['बंद करके दोबारा जुड़ सकते हैं?', life
      ? 'हाँ। दोबारा जुड़ने को नया नामांकन माना जाता है। इसलिए उम्र 50 साल से ज़्यादा नहीं होनी चाहिए और प्रीमियम जुड़ने के महीने के हिसाब से लगता है। दोबारा जुड़ने पर भी 30 दिन की शर्त लागू होती है।'
      : 'बाद में जुड़ने के लिए पूरा सालाना प्रीमियम ₹20 देना होता है। दोबारा जुड़ने से पहले बैंक से पात्रता पक्की करें।'],
    ['किस स्थिति में कितना कवर मिलता है?', life
      ? 'पहले 30 दिन की शर्त को ध्यान में रखें। किसी भी वजह से मृत्यु पर नॉमिनी को ₹2 लाख मिलते हैं।'
      : 'दुर्घटना में मृत्यु पर ₹2 लाख मिलते हैं। दोनों आँखों की रोशनी, दोनों हाथों या दोनों पैरों का इस्तेमाल पूरी तरह और हमेशा के लिए चला जाए तो ₹2 लाख मिलते हैं। एक आँख के साथ एक हाथ या एक पैर का ऐसा नुकसान हो तो भी ₹2 लाख मिलते हैं। सिर्फ़ एक आँख, एक हाथ या एक पैर का ऐसा नुकसान हो तो ₹1 लाख मिलते हैं।'],
    ['कवर कब खत्म होता है?', `सबसे नज़दीकी जन्मदिन के हिसाब से उम्र ${limit} साल होते ही कवर खत्म हो जाता है। खाता बंद होने या प्रीमियम के लिए पैसे कम पड़ने पर भी कवर बंद हो जाता है।`],
    ['एक से ज़्यादा खाते हों तो?', 'एक ही खाते से जुड़ें। कई खातों से उसी योजना में जुड़ें तो कवर एक ही खाते का मिलेगा। दूसरा प्रीमियम ज़ब्त हो सकता है।'],
    ['नियम कहाँ पढ़ें?', `${source} और ${consent}`]
  ];
  const estimate = '<p class="fine">यह अनुमान है। हर बीमा वर्ष में उम्र एक साल बढ़ाकर दिखाई है। आखिरी साल आपके जन्मदिन पर निर्भर है। प्रीमियम की दर बदल सकती है।</p>';
  const tabs = calculatorTabs(id, {
    calculation: `<form novalidate>
      <label>उम्र (पूरे साल)<input type="text" inputmode="numeric" name="age" value="30"></label>
      <label>जुड़ने का महीना<select name="month">${months.map((m,i) => `<option value="${i+1}"${i === 11 ? ' selected' : ''}>${m}</option>`).join('')}</select></label>
      ${life ? `<label>नया या नवीनीकरण<select name="mode"><option value="new">नया</option><option value="renewal">नवीनीकरण</option></select>
      <small>बीमा बंद होने के बाद फिर जुड़ रहे हैं तो “नया” चुनें।</small></label>` : ''}
      <button type="submit">हिसाब देखें</button>
      <p class="fine">उम्र की ऊपरी सीमा सबसे नज़दीकी जन्मदिन से तय होती है। ${life ? '50 या 55' : '70'} साल के आसपास हैं तो बैंक से अपनी पात्रता पक्की करें। नवीनीकरण के समय पात्र रहना ज़रूरी है।</p>
      </form><div aria-live="polite"><div class="status"></div><div class="result"></div></div>`,
    report: `<div class="report-status"></div><div class="report">
      <button class="yearly" aria-pressed="true">सालाना</button><button class="monthly" aria-pressed="false">मासिक</button>
      <p class="fine">पहला साल चुने हुए महीने से 31 मई तक है। फिर हर 1 जून को प्रीमियम जोड़ा है।</p>${estimate}
      <div class="years"></div><div class="months" hidden></div></div>`,
    graph: `<div class="graph-status"></div><div class="graph"><strong>अब तक दिया कुल प्रीमियम</strong>
      <div class="plot"></div>${estimate}${life ? '<p>यह सिर्फ़ जीवन बीमा है। बीमा अवधि के अंत तक आप जीवित हैं तो पैसा वापस नहीं मिलता।</p>' : ''}</div>`,
    info: questions.map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('') +
      (links ? `<p>शब्दकोश में पढ़िए — ${links}</p>` : '') +
      (life ? '<a href="/tools/pmsby/">PMSBY Calculator</a>' : '<a href="/tools/pmjjby/">PMJJBY Calculator</a>')
  });
  return `<style>
.tool-tabs label{display:block;margin-bottom:14px}
.tool-tabs input,.tool-tabs select{display:block;width:100%;box-sizing:border-box;background:#1b212a;color:white;border:1px solid #3a424d;border-radius:12px;padding:11px 14px;font:700 19px var(--sans);margin-top:5px;color-scheme:dark}
.tool-tabs form button{background:#e9b949;color:#101318;border-radius:12px;width:100%;border:0;padding:10px}
.tool-tabs .premium,.tool-tabs .pair div{background:#171d25;border-radius:14px;padding:12px;margin:6px 0}
.tool-tabs .premium{text-align:center}
.tool-tabs small{display:block;color:#aab4bf;font-size:14px}
.tool-tabs .pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:20px}
.tool-tabs .pair div:only-child{grid-column:1/-1}
.tool-tabs .premium b{display:block;font-size:42px;line-height:1.3;color:#e9b949}
.tool-tabs .result ol{background:#12302c;border-radius:14px;padding:14px 14px 14px 36px;margin:6px 0}
.tool-tabs li+li{margin-top:8px}
.tool-tabs .report button{width:50%}
.tool-tabs table{width:100%;table-layout:fixed;border-collapse:collapse;font-variant-numeric:tabular-nums}
.tool-tabs th,.tool-tabs td{text-align:right;padding:9px 3px;border-bottom:1px solid #303842}
.tool-tabs th{font-size:14px;color:#bac4cf;font-weight:500;text-align:left}
.tool-tabs th+th{text-align:right}.tool-tabs .years thead th:nth-child(-n+2){width:18%}
.tool-tabs td:last-child{color:#e9b949;font-weight:700}
@media(min-width:760px){.tool-tabs [role=tabpanel]{padding:22px}.tool-tabs [role=tabpanel]:first-of-type:not([hidden]){display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr);gap:22px}}
</style>${tabs}
<script>(function(){${insurancePremium}
${insuranceReport}
(${connectInsurance})(document.getElementById('${id}'),'${id}',${JSON.stringify(months)});})();</script>`;
}

module.exports = { insuranceCalculator, insurancePremium, insuranceReport };

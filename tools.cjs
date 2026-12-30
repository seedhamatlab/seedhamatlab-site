// Self-contained so the static pages and Node tests run identical arithmetic.
function calculate(kind, amount, rate, tenure, frequency = 4, unit = 'months', paid, lumpSum) {
  if ([amount, rate].some(v => v == null || String(v).trim() === ''))
    return { error: 'Enter amount, rate and tenure' };
  const values = [amount, rate, tenure ?? ''].map(v => String(v).trim());
  const prepay = kind === 'loan-prepayment';
  if (prepay) values.push(String(paid ?? '').trim(), String(lumpSum ?? '').trim());
  if (values.some(v => /[eE][+-]?\d+$/.test(v)))
    return { error: 'Scientific notation is not supported. Enter 100000 instead of 1e5.' };
  function hundredths(value) {
    if (!/^\+?(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return -1n;
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole + fraction.padEnd(2, '0'));
  }
  const a = hundredths(values[0]), bp = hundredths(values[1]);
  if (a < 100n || a > 1000000000000n)
    return { error: 'Amount must be ₹1 to ₹1,000 crore, up to 2 decimals' };
  if (bp < 0n || bp > 10000n)
    return { error: 'Rate must be 0% or 0.01%–100%, up to 2 decimals (e.g. 7.25)' };
  const days = unit === 'days';
  const max = unit === 'months' ? 600 : unit === 'years' ? 50
    : days && ['simple', 'compound', 'fd'].includes(kind) ? 18250 : 0;
  if (!max) return { error: 'Select a valid tenure unit' };
  if (!/^\+?\d+(?:\.0*)?$/.test(values[2]) || Number(tenure) < 1 || Number(tenure) > max)
    return { error: `Tenure must be a whole number from 1 to ${max} ${unit}` };
  const n = BigInt(Number(tenure)) * (unit === 'years' ? 12n : 1n);
  const principal = a * (kind === 'rd' || kind === 'sip' ? n : 1n);
  const round = (x, d) => (2n * x + d) / (2n * d);
  // Total in paise lies in [lo/d, hi/d]. Refine until both endpoints
  // give the same whole rupees, including after subtracting principal.
  function result(lo, d, hi = lo) {
    const den = 100n * d, base = principal * d;
    const rounded = {};
    function rupees(key, x, divisor = den) {
      rounded[key] = round(x, divisor);
      return Number(x / divisor) + Number(x % divisor * 10n ** 60n / divisor) / 1e60;
    }
    const total = rupees('total', lo), interest = rupees('interest', lo - base);
    if (rounded.total !== round(hi, den) || rounded.interest !== round(hi - base, den))
      return null;
    return { principal: rupees('principal', base), interest, total,
      emi: kind === 'emi' ? rupees('emi', lo, den * n) : undefined, rounded };
  }
  if (kind === 'simple') {
    const den = days ? 3650000n : 120000n;
    return result(a * (den + bp * n), den);
  }
  if (prepay) {
    if (!/^\+?\d+(?:\.0*)?$/.test(values[3]) || Number(paid) < 1 || Number(paid) >= Number(n))
      return { error: 'चुकाई गई किस्तों की संख्या पूरी लिखें। यह कम से कम 1 और कुल महीनों से कम होनी चाहिए।' };
    const k = BigInt(Number(paid)), lump = hundredths(values[4]);
    if (lump <= 0n) return { error: 'एकमुश्त रकम शून्य से ज़्यादा लिखें, दो दशमलव तक।' };

    // Exact EMI and B_k in paise over a common denominator. Substituting
    // EMI in B_k cancels the (1+r)^k denominator.
    const y = 120000n, x = y + bp, u = x ** n;
    const d = bp ? y * (u - y ** n) : n;
    const emi = bp ? a * bp * u : a;
    const before = bp ? a * y * (u - x ** k * y ** (n - k)) : a * (n - k);
    let balance = before - lump * d;
    if (balance < 0n) return { error: 'एकमुश्त रकम बाकी मूलधन से ज़्यादा नहीं हो सकती।' };

    // Scale all numerators together each month, including the final partial EMI.
    let scale = 1n, months = k;
    let newInterest = emi * k - (a * d - before);
    while (balance > 0n) {
      scale *= y;
      months++;
      newInterest = newInterest * y + balance * bp;
      const due = balance * x;
      balance = due > emi * scale ? due - emi * scale : 0n;
    }
    const oldInterest = emi * n - a * d;
    return { months, savedMonths: n - months, rounded: {
      emi: round(emi, 100n * d), balance: round(before, 100n * d),
      oldInterest: round(oldInterest, 100n * d), newInterest: round(newInterest, 100n * d * scale),
      savings: round(oldInterest * scale - newInterest, 100n * d * scale)
    } };
  }
  if (kind === 'emi' || kind === 'sip') {
    if (!bp) return result(principal, 1n);
    const x = 120000n + bp, u = x ** n, v = 120000n ** n;
    return kind === 'emi' ? result(a * n * bp * u, 120000n * (u - v))
      : result(a * x * (u - v), bp * v);
  }
  if (!['rd', 'fd', 'compound'].includes(kind)) throw new Error('Unknown calculator');
  const m = kind === 'fd' ? Number(frequency) : kind === 'rd' ? 4 : 1;
  if (![1, 2, 4, 12].includes(m)) return { error: 'Select a compounding frequency' };
  const y = 10000n * BigInt(m), x = y + bp, span = days ? 365n : 12n / BigInt(m);
  const periods = days ? n * BigInt(m) : n;
  const whole = periods / span, remainder = periods % span;
  if (!bp) return result(principal, 1n);
  if (kind !== 'rd' && !remainder)
    return result(a * x ** whole, y ** whole);

  // Bound the fractional factor by adjacent scaled integers. For these
  // spans any rational root terminates. For days the reduced root degree
  // is 5, 73 or 365, so the single possible factor 3 in y must cancel.
  // Start smaller for 365th powers and refine if rounding is undecided.
  const degree = kind === 'rd' ? 3n : span;
  const k = kind === 'rd' ? 1n : remainder;
  const u = x ** k, v = y ** k;
  for (let scale = 10n ** (days ? 24n : 60n); ; scale *= scale) {
    const target = u * scale ** degree;
    let q = scale, upper = 2n * scale;
    while (upper - q > 1n) {
      const mid = (q + upper) / 2n;
      if (mid ** degree * v <= target) q = mid;
      else upper = mid;
    }
    const exact = q ** degree * v === target;
    if (exact) upper = q;
    if (kind !== 'rd') {
      const factor = a * x ** whole;
      const answer = result(factor * q, scale * y ** whole, factor * upper);
      if (answer) return answer;
    } else if (exact) {
      let d = scale;
      while (q % 10n === 0n) { q /= 10n; d /= 10n; }
      return result(a * q * (q ** n - d ** n), (q - d) * d ** n);
    } else {
      // Round outwards each month, so truncation cannot change the answer.
      let lo = 0n, hi = 0n;
      for (let i = 0; i < Number(n); i++) {
        lo = (lo + a * scale) * q / scale;
        hi = ((hi + a * scale) * upper + scale - 1n) / scale;
      }
      const answer = result(lo, scale, hi);
      if (answer) return answer;
    }
  }
}

const specs = {
  emi: ['EMI', 'Loan की मासिक किस्त और कुल भुगतान', 100000, 12,
    'EMI = P·r·(1+r)^n/((1+r)^n−1). मासिक दर r = सालाना दर ÷ 1200। 0% पर EMI = P ÷ n।',
    '₹1,00,000 के Loan पर 12% की सालाना दर से EMI करीब ₹8,885 होगी।'],
  'loan-prepayment': ['Loan Prepayment', 'एकमुश्त रकम चुकाने पर कितना ब्याज बचेगा? इस हिसाब में EMI वही रहती है।', 100000, 12,
    `मासिक दर r = सालाना ब्याज दर ÷ 1200। EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1)।</p>
  <p>k किस्तों के बाद बाकी मूलधन B = P × (1+r)^k − EMI × ((1+r)^k − 1) ÷ r। 0% पर EMI = P ÷ n और B = P − k × EMI।</p>
  <p>किस्त चुकाते ही एकमुश्त रकम B से घटाएँ। पूरी बाकी रकम चुका दें तो लोन वहीं बंद हो जाता है। वरना हर महीने का ब्याज = बाकी मूलधन × r। EMI में से ब्याज घटाकर जो बचे, उतना मूलधन कम करें। आखिरी किस्त छोटी हो सकती है।</p>
  <p>पुराना कुल ब्याज = n × EMI − P। नया कुल ब्याज = सभी किस्तों का जोड़ + एकमुश्त रकम − P। ब्याज की बचत = पुराना कुल ब्याज − नया कुल ब्याज।`,
    '₹1,00,000 के लोन पर 12% सालाना ब्याज है। EMI करीब ₹8,885 है। 6 किस्तों के बाद करीब ₹51,492 मूलधन बाकी है। उसी समय ₹20,000 चुकाने पर करीब ₹31,492 बचेंगे। अब 4 और किस्तें लगेंगी। लोन 10 महीने में चुक जाएगा, यानी 2 किस्तें कम। कुल ब्याज करीब ₹6,619 से घटकर ₹5,543 होगा। बचत करीब ₹1,075 होगी।'],
  fd: ['FD', 'FD की अवधि पूरी होने पर कितनी रकम मिलेगी?', 10000, 8,
    'Maturity = P·(1+i/m)^(m·n/12). i = सालाना दर ÷ 100। साल में जितनी बार ब्याज जुड़ता है, वह संख्या m है। हर तिमाही ब्याज जुड़ने पर m = 4। अधूरी अवधि के लिए भी यही सूत्र इस्तेमाल होता है।',
    '₹10,000 पर 8% की सालाना दर से हर तिमाही ब्याज जुड़ने पर करीब ₹10,824 मिलेंगे।'],
  rd: ['RD', 'हर महीने की जमा रकम पर तिमाही ब्याज', 1000, 8,
    'हमने माना है कि किस्त हर महीने की शुरुआत में जमा होती है। तिमाही चक्रवृद्धि ब्याज के लिए q = (1 + सालाना दर/400)^(1/3)। अवधि पूरी होने पर पहली किस्त की रकम P·q^n और आखिरी की P·q होती है। कुल रकम = P·q·(q^n−1)/(q−1)।',
    'हर महीने ₹1,000 जमा करने पर 8% की सालाना दर से करीब ₹12,529 मिलेंगे।'],
  sip: ['SIP', 'हर महीने किए गए निवेश की अनुमानित कीमत', 1000, 12,
    'हर महीने की शुरुआत में निवेश करने पर अंतिम रकम FV = P·(1+r)·((1+r)^n−1)/r। r = अनुमानित सालाना return ÷ 1200। Fund का return तय नहीं है।',
    'हर महीने ₹1,000 के निवेश और 12% अनुमानित सालाना return पर कुल रकम करीब ₹12,809 होगी।'],
  apy: ['Atal Pension Yojana', 'अटल पेंशन योजना (APY) में अपनी उम्र और पेंशन के हिसाब से किस्त देखें।'],
  'pmjjby-pmsby': ['PMJJBY और PMSBY', 'अपनी उम्र और जुड़ने के महीने के हिसाब से दोनों योजनाओं का प्रीमियम और कवर देखें।'],
  interest: ['Interest', 'साधारण और चक्रवृद्धि ब्याज का हिसाब दिन या दो तारीख से भी लगाइए।', 10000, 8,
    'i = सालाना दर ÷ 100। साधारण ब्याज = P·i·n/12। सालाना चक्रवृद्धि ब्याज = P·((1+i)^(n/12)−1)। चक्रवृद्धि ब्याज में पहले मिले ब्याज पर भी ब्याज जुड़ता है।',
    '₹10,000 पर 8% की सालाना दर से दोनों तरीकों में ₹800 ब्याज मिलेगा।']
};
const related = {
  emi: ['emi', 'home-loan', 'personal-loan', 'gold-loan', 'term-loan'],
  'loan-prepayment': ['prepayment'],
  fd: ['fd', 'fixed-deposit'], rd: ['rd', 'recurring-deposit'], sip: ['sip'],
  apy: ['apy'],
  'pmjjby-pmsby': ['pmjjby', 'pmsby'],
  interest: ['simple-interest', 'compound-interest']
};

const externalLink = (url, label) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`;
const rbiDirections = externalLink('https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13140',
  'RBI (Commercial Banks – Responsible Business Conduct) Directions, 2025 (RBI/2025-26/170, 28 नवंबर 2025; 1 अक्टूबर 2026 तक अद्यतन)');
const annuities = externalLink('https://openstax.org/books/principles-finance-2e/pages/8-2-annuities',
  'OpenStax, Principles of Finance 2e, 8.2 Annuities');
const compoundInterest = externalLink('https://openstax.org/books/algebra-and-trigonometry-2e/pages/6-key-equations',
  'OpenStax, Algebra and Trigonometry 2e, Ch. 6 Key Equations');
const simpleInterest = externalLink('https://openstax.org/books/prealgebra-2e/pages/6-4-solve-simple-interest-applications',
  'OpenStax, Prealgebra 2e, 6.4 Solve Simple Interest Applications (I = Prt)');
const bankNote = 'Bank का असली हिसाब (compounding की अवधि, TDS) अलग हो सकता है, इसलिए अपनी FD/RD receipt या Bank की जानकारी से मिलाइए।';
const annuityBasis = `आधार: गणित का मानक annuity (future value) सूत्र — ${annuities}; किसी सरकारी circular का सूत्र नहीं।`;
const sources = {
  emi: `<p>नियम: ${rbiDirections}, पैरा 348(3) — APR और Equated Periodic Instalment वाले repayment schedule का उदाहरण।</p>
  <p>गणित का आधार: Annuity सूत्र — ${annuities}।</p>`,
  'loan-prepayment': `<p>EMI के गणित का आधार — ${annuities}।</p>`,
  fd: `<p>आधार: गणित का मानक चक्रवृद्धि सूत्र A = P(1 + r/n)^(nt) — ${compoundInterest}; किसी सरकारी circular का सूत्र नहीं। ${bankNote}</p>`,
  rd: `<p>${annuityBasis} ${bankNote}</p>`,
  sip: `<p>${annuityBasis} SIP में return तय नहीं होता; असली रकम Fund की NAV और हर किस्त की तारीख पर निर्भर करती है, इसलिए अपने Fund statement से मिलाइए।</p>`,
  interest: `<p>आधार: साधारण ब्याज — ${simpleInterest}। चक्रवृद्धि ब्याज — ${compoundInterest}। किसी सरकारी circular का सूत्र नहीं। ${bankNote}</p>`
};

function connectCalculator() {
  const box = document.querySelector('[data-tool]');
  const fields = box.elements;
  function update() {
    const unit = fields.unit.value;
    fields.months.max = unit === 'days' ? '18250' : unit === 'years' ? '50' : '600';
    fields.months.labels[0].firstChild.nodeValue = 'Tenure (' + unit + ')';
    let tenure = fields.months.value, error = '';
    const dates = unit === 'dates';
    if (fields.startDate) {
      fields.months.labels[0].hidden = dates;
      fields.dayCount.hidden = !dates;
      box.querySelector('.date-range').hidden = !dates;
      if (dates) {
        // Date inputs expose midnight UTC in milliseconds, independent of local DST.
        tenure = (fields.endDate.valueAsNumber - fields.startDate.valueAsNumber) / 86400000;
        if (!Number.isFinite(tenure)) error = 'पहली और आखिरी तारीख चुनिए।';
        else if (tenure <= 0) error = 'आखिरी तारीख पहली तारीख के बाद होनी चाहिए।';
        else if (tenure > 18250) error = 'दोनों तारीखों के बीच 18,250 दिन से ज़्यादा नहीं हो सकते।';
        fields.dayCount.value = error ? '—' : tenure + ' दिन';
      }
    }
    const result = error ? { error } : calculate(fields.mode?.value || box.dataset.tool, fields.amount.value,
      fields.rate.value, tenure, Number(fields.frequency?.value || 4), dates ? 'days' : unit,
      fields.paid?.value, fields.lumpSum?.value);
    box.classList.toggle('bad', !!result.error);
    box.querySelector('.cnote').textContent = result.error || '';
    for (const el of box.querySelectorAll('[data-value]')) {
      const key = el.dataset.value;
      el.textContent = result.error ? '—' : key === 'months' || key === 'savedMonths'
        ? String(result[key]) : '₹' + result.rounded[key].toLocaleString('en-IN');
    }
  }
  box.addEventListener('input', update);
  box.addEventListener('submit', event => { event.preventDefault(); update(); });
  update();
}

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

function connectInsurance() {
  const box = document.querySelector('.calc');
  const { age, month, mode } = box.elements;
  function update() {
    const result = insurancePremium(age.value, month.value, mode.value);
    box.classList.toggle('bad', !!result.error);
    box.querySelector('.cnote').textContent = result.error || '';
    box.querySelector('.results').hidden = !!result.error;
    for (const el of box.querySelectorAll('[data-value]')) {
      const value = result[el.dataset.value];
      el.textContent = result.error ? '' : typeof value === 'number' ? '₹' + value : value;
    }
    for (const el of box.querySelectorAll('[data-cover]')) el.hidden = !result[el.dataset.cover];
  }
  box.addEventListener('input', update);
  box.addEventListener('submit', event => { event.preventDefault(); update(); });
  update();
}

function insuranceCalculator(links) {
  const months = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  const premiums = (now, annual) => `<div class="out">
    <div class="o y"><small>इस बार का प्रीमियम<span data-value="${now}Condition"></span></small><b data-value="${now}"></b></div>
    <div class="o"><small>सालाना प्रीमियम की मौजूदा दर (पात्र रहने पर)*</small><b data-value="${annual}"></b></div>
  </div>`;
  return `<form class="calc" data-tool="pmjjby-pmsby" novalidate>
    <label>उम्र (पूरे साल)<span class="in"><input type="text" inputmode="numeric" name="age" value="30"></span></label>
    <label>जुड़ने का महीना<select name="month">${months.map((m, i) => `<option value="${i+1}"${i === 11 ? ' selected' : ''}>${m}</option>`).join('')}</select></label>
    <label>क्या आप पहले से जुड़े हैं?<select name="mode"><option value="new">नया</option><option value="renewal">नवीनीकरण (renewal)</option></select></label>
    <small>बीमा बंद होने के बाद फिर जुड़ रहे हैं तो “नया” चुनें। दोनों योजनाओं में स्थिति अलग हो तो एक बार में एक योजना का नतीजा देखें।</small>
    <button class="btn" type="submit">हिसाब देखें</button>
    <div aria-live="polite"><p class="cnote"></p><div class="results" hidden>
      <strong>कुल प्रीमियम</strong>${premiums('total', 'annual')}
      <p class="cfine">*यह मौजूदा सालाना दर है। नवीनीकरण के समय पात्र रहना ज़रूरी है। सबसे नज़दीकी जन्मदिन के हिसाब से उम्र 55 साल होने पर PMJJBY और 70 साल होने पर PMSBY का कवर खत्म हो जाता है।</p>
      <p><strong>PMJJBY</strong> — <span data-value="lifeStatus"></span></p>
      ${premiums('pmjjby', 'lifeAnnual')}
      <p data-cover="pmjjby">किसी भी कारण से मृत्यु पर ₹2 लाख। पहली बार जुड़ने या बीमा बंद करके फिर जुड़ने पर पहले 30 दिन में सिर्फ़ दुर्घटना से मृत्यु पर दावा मिलता है।</p>
      <p><strong>PMSBY</strong> — <span data-value="accidentStatus"></span></p>
      ${premiums('pmsby', 'accidentAnnual')}
      <p data-cover="pmsby">दुर्घटना में मृत्यु पर ₹2 लाख। स्थायी नुकसान पर ₹1 लाख या ₹2 लाख। नीचे देखें कि किस स्थिति में कितनी रकम मिलती है।</p>
    </div></div>
    <p>यह अनुमान नहीं, नियम की रकम है। पर जुड़ने से पहले बैंक से पक्का करें।</p>
    <p>उम्र की ऊपरी सीमा के लिए सबसे नज़दीकी जन्मदिन से उम्र गिनी जाती है। 50, 55 या 70 साल के आसपास हैं तो बैंक से अपनी पात्रता पक्की करें।</p>
  </form>
  <div class="prose"><h2>प्रीमियम कब और कितना लगता है?</h2>
  <p>बीमा वर्ष 1 जून से 31 मई तक है। बीच में जुड़ें तो जिस दिन खाते से प्रीमियम कटता है, उसी दिन से कवर शुरू होता है।</p>
  <p><strong>PMJJBY</strong> में 18 से 50 साल तक जुड़ सकते हैं। हर साल ₹436 देकर 55 साल पूरे होने से पहले तक बीमा जारी रख सकते हैं। नए सदस्य का प्रीमियम महीने के हिसाब से तय होता है।</p>
  <ul><li>जून से अगस्त तक ₹436</li><li>सितंबर से नवंबर तक ₹342</li><li>दिसंबर से फ़रवरी तक ₹228</li><li>मार्च से मई तक ₹114</li></ul>
  <p><strong>PMSBY</strong> में 18 साल पूरे होने पर जुड़ सकते हैं। 70 साल पूरे होते ही कवर खत्म हो जाता है। किसी भी महीने जुड़ें, पूरे ₹20 लगते हैं। हर साल बीमा जारी रखने के लिए भी ₹20 लगते हैं।</p>
  <p>मिसाल के लिए, 30 साल की उम्र में दिसंबर में पहली बार दोनों योजनाओं से जुड़ें तो ₹228 + ₹20 = ₹248 लगेंगे। अगली 1 जून से दोनों जारी रखें तो ₹436 + ₹20 = ₹456 लगेंगे।</p>
  <h2>किस स्थिति में कितना कवर मिलता है?</h2>
  <p><strong>PMJJBY</strong> में किसी भी वजह से मृत्यु पर ₹2 लाख मिलते हैं। पहली बार जुड़ने के बाद पहले 30 दिन में दुर्घटना के अलावा किसी और वजह से मृत्यु हो तो दावा नहीं मिलता। बीमा बंद करके दोबारा जुड़ने पर भी 30 दिन की यही शर्त लागू होती है।</p>
  <p><strong>PMSBY</strong> में सिर्फ़ दुर्घटना से हुए नुकसान का कवर है। देखने या हाथ-पैर के इस्तेमाल की क्षमता पूरी तरह और हमेशा के लिए चली जाए तो उसे यहाँ स्थायी नुकसान माना गया है।</p>
  <ul><li>मृत्यु पर ₹2 लाख।</li><li>दोनों आँखों, दोनों हाथों या दोनों पैरों का स्थायी नुकसान हो तो ₹2 लाख। एक आँख के साथ एक हाथ या एक पैर का स्थायी नुकसान हो तो भी ₹2 लाख।</li><li>सिर्फ़ एक आँख, एक हाथ या एक पैर का स्थायी नुकसान हो तो ₹1 लाख।</li></ul>
  <h2>खाते का क्या नियम है?</h2>
  <p>हर योजना में एक ही खाते से जुड़ सकते हैं। एक से ज़्यादा खातों से उसी योजना में जुड़ें तो कवर एक ही खाते का मिलेगा। दूसरा प्रीमियम ज़ब्त हो सकता है। खाता बंद हो जाए या प्रीमियम के लिए पैसे कम हों तो कवर बंद हो जाता है।</p>
  <p>${externalLink('https://jansuraksha.gov.in/Files/PMJJBY/ENGLISH/Rules.pdf', 'PMJJBY के नियम (PDF)')} · ${externalLink('https://jansuraksha.gov.in/Files/PMSBY/ENGLISH/Rules.pdf', 'PMSBY के नियम (PDF)')}</p>
  ${links ? `<p>शब्दकोश में पढ़िए — ${links}</p>` : ''}</div>
  <script>(function(){${insurancePremium}\n(${connectInsurance})();})();</script>`;
}

// PFRDA APY FAQ, Annexure p. 14. Each pension tier has monthly, quarterly and half-yearly amounts.
const apyRates = {
  18: [42,127,256, 84,254,512, 126,381,769, 168,507,1025, 210,634,1281],
  19: [46,139,281, 92,278,561, 138,417,842, 183,553,1116, 228,689,1391],
  20: [50,151,305, 100,302,610, 150,453,915, 198,598,1208, 248,749,1513],
  21: [54,163,329, 108,326,659, 162,489,988, 215,649,1312, 269,812,1641],
  22: [59,178,360, 117,353,714, 177,535,1080, 234,707,1428, 292,882,1781],
  23: [64,193,390, 127,384,775, 192,580,1171, 254,767,1550, 318,960,1940],
  24: [70,211,427, 139,420,848, 208,628,1269, 277,837,1690, 346,1045,2111],
  25: [76,230,464, 151,456,921, 226,683,1379, 301,909,1836, 376,1136,2294],
  26: [82,248,500, 164,495,1001, 246,743,1501, 327,988,1995, 409,1235,2495],
  27: [90,272,549, 178,538,1086, 268,809,1635, 356,1075,2172, 446,1347,2721],
  28: [97,293,592, 194,586,1184, 292,882,1781, 388,1172,2367, 485,1465,2959],
  29: [106,320,647, 212,640,1293, 318,960,1940, 423,1277,2581, 529,1598,3227],
  30: [116,350,708, 231,698,1409, 347,1048,2117, 462,1395,2819, 577,1743,3520],
  31: [126,381,769, 252,761,1537, 379,1145,2312, 504,1522,3075, 630,1903,3844],
  32: [138,417,842, 276,834,1684, 414,1250,2526, 551,1664,3362, 689,2081,4204],
  33: [151,456,921, 302,912,1842, 453,1368,2764, 602,1818,3673, 752,2271,4588],
  34: [165,498,1007, 330,997,2013, 495,1495,3020, 659,1990,4020, 824,2489,5027],
  35: [181,547,1104, 362,1093,2209, 543,1640,3313, 722,2180,4405, 902,2724,5503],
  36: [198,598,1208, 396,1196,2416, 594,1794,3624, 792,2392,4832, 990,2990,6040],
  37: [218,658,1330, 436,1317,2660, 654,1975,3990, 870,2627,5308, 1087,3283,6632],
  38: [240,725,1464, 480,1450,2928, 720,2174,4393, 957,2890,5839, 1196,3612,7297],
  39: [264,797,1611, 528,1595,3221, 792,2392,4832, 1054,3183,6430, 1318,3980,8041],
  40: [291,879,1775, 582,1758,3551, 873,2636,5326, 1164,3515,7101, 1454,4391,8871]
};
const apyNominee = { 1000: 170000, 2000: 340000, 3000: 510000, 4000: 680000, 5000: 850000 };

function apyContribution(ageInput, pensionInput, frequency) {
  const age = String(ageInput ?? '').trim();
  if (!age) return { error: 'जुड़ते समय की उम्र भरें।' };
  if (!/^\d+$/.test(age)) return { error: 'उम्र सिर्फ़ पूरे अंकों में लिखें।' };
  if (+age < 18 || +age > 40) return { error: 'इस उम्र में आप नहीं जुड़ सकते। आप 18 साल पूरे होने से 40वें जन्मदिन तक जुड़ सकते हैं।' };
  const pension = Number(pensionInput);
  if (!apyNominee[pension]) return { error: 'हर महीने की पेंशन चुनें।' };
  const period = ['monthly', 'quarterly', 'half-yearly'].indexOf(frequency);
  if (period < 0) return { error: 'किस्त भरने का तरीका चुनें।' };
  const installment = apyRates[+age][(pension / 1000 - 1) * 3 + period];
  const years = 60 - age;
  return { installment, years, total: installment * [12, 4, 2][period] * years, pension, nominee: apyNominee[pension] };
}

function connectApy() {
  const box = document.querySelector('.calc');
  const { age, pension, frequency } = box.elements;
  function update() {
    const result = apyContribution(age.value, pension.value, frequency.value);
    box.classList.toggle('bad', !!result.error);
    const conditional = !result.error && Number(age.value) === 40;
    box.querySelector('.cnote').textContent = result.error || (conditional
      ? 'आप सिर्फ़ अपने 40वें जन्मदिन तक ही जुड़ सकते हैं। अगले दिन से आप नहीं जुड़ सकते। बैंक से अपनी पात्रता पक्की करें।'
      : '');
    box.querySelector('.apy-condition').hidden = !conditional;
    box.querySelector('.results').hidden = !!result.error;
    for (const el of box.querySelectorAll('[data-value]')) {
      const key = el.dataset.value;
      el.textContent = result.error ? '' : key === 'years' ? result.years + ' साल' : '₹' + result[key].toLocaleString('en-IN');
    }
  }
  box.addEventListener('input', update);
  box.addEventListener('submit', event => { event.preventDefault(); update(); });
  update();
}

function apyCalculator(links) {
  const pensions = Object.keys(apyNominee).map(Number);
  const periods = ['मासिक', 'तिमाही', 'छमाही'];
  const amount = n => '₹' + n.toLocaleString('en-IN');
  return `<form class="calc" data-tool="apy" novalidate>
    <label>जुड़ते समय उम्र (पूरे साल में)<span class="in"><input type="text" inputmode="numeric" name="age" value="30"></span></label>
    <label>हर महीने कितनी पेंशन चाहिए?<select name="pension">${pensions.map(n => `<option value="${n}">${amount(n)}</option>`).join('')}</select></label>
    <label>किस्त कैसे भरेंगे?<select name="frequency"><option value="monthly">मासिक (हर महीने)</option><option value="quarterly">तिमाही (हर 3 महीने)</option><option value="half-yearly">छमाही (हर 6 महीने)</option></select></label>
    <button class="btn" type="submit">हिसाब देखें</button>
    <div aria-live="polite"><p class="cnote"></p><div class="results" hidden>
      <div class="out">
        <div class="o y"><small>हर बार की किस्त<span class="apy-condition" hidden> (पात्र होने पर)</span></small><b data-value="installment"></b></div>
        <div class="o"><small>कितने साल किस्त भरनी है</small><b data-value="years"></b></div>
        <div class="o"><small>60 साल तक कुल किस्तें (हमारा अनुमान)</small><b data-value="total"></b></div>
        <div class="o"><small>60 साल से हर महीने पेंशन</small><b data-value="pension"></b></div>
        <div class="o"><small>आपकी और जीवनसाथी की मृत्यु के बाद नॉमिनी को अनुमानित रकम</small><b data-value="nominee"></b></div>
      </div>
    </div></div>
  </form>
  <div class="prose">
    <h2>कुल किस्तों का जोड़ कैसे निकाला?</h2>
    <p>60 में से जुड़ने की उम्र घटाएँ। इतने साल तक किस्त भरनी होगी। एक साल में 12 मासिक, 4 तिमाही या 2 छमाही किस्तें होंगी। कुल किस्तों का हमारा अनुमान = एक किस्त की रकम × साल में किस्तों की संख्या × कुल साल। इसमें शुल्क, देरी का ब्याज और जमा रकम पर कमाई शामिल नहीं हैं।</p>
    <h2>कौन जुड़ सकता है?</h2>
    <p>योजना से जुड़ने के लिए आपका भारत का नागरिक होना ज़रूरी है। आप 18 साल पूरे होने से 40वें जन्मदिन तक जुड़ सकते हैं। बैंक या डाकघर में बचत खाता होना ज़रूरी है। एक व्यक्ति सिर्फ़ एक APY खाता खोल सकता है। नॉमिनी का विवरण देना ज़रूरी है। 1 अक्टूबर 2022 से जो लोग अभी आयकरदाता हैं या पहले कभी आयकरदाता रहे हैं, वे योजना में नहीं जुड़ सकते।</p>
    <h2>किस्त छूट जाए तो क्या होगा?</h2>
    <p>खाता बंद नहीं होता। हर बकाया मासिक किस्त पर देरी के हर महीने के लिए ब्याज लगता है। किस्त के हर ₹100 या उसके किसी हिस्से पर ₹1 ब्याज देना होता है। जैसे, ₹42 की किस्त एक महीने देर से भरने पर ₹1 ब्याज लगेगा। जमा रकम शून्य होने तक खाते से शुल्क कटते रहते हैं। <a href="/p/atal-pension-yojana-kist-khaata-lok-sabha-jawab-2026/">किस्त छूटने पर लोक सभा में सरकार का जवाब पढ़ें।</a></p>
    <h2>मृत्यु के बाद किसे क्या मिलेगा?</h2>
    <p>अगर 60 साल से पहले आपकी मृत्यु हो जाए तो आपका जीवनसाथी आपके APY खाते में उस दिन तक किस्तें भर सकता है जिस दिन आप 60 साल के होते। इसके बाद जीवनसाथी को इस खाते से जीवन भर पेंशन मिलेगी।</p>
    <p>दूसरे विकल्प में जीवनसाथी या नॉमिनी को उस समय तक खाते में जमा पूरी रकम वापस मिलती है। अगर आप अविवाहित हैं तो पूरी जमा रकम नॉमिनी को मिलेगी।</p>
    <p>60 साल की उम्र से आपको जीवन भर पेंशन मिलती है। आपकी मृत्यु के बाद जीवनसाथी को जीवन भर उतनी ही पेंशन मिलती है। दोनों की मृत्यु के बाद नॉमिनी को 60 साल की उम्र तक जमा पेंशन की रकम मिलती है।${links ? ' शब्दकोश में पढ़िए ' + links + '।' : ''}</p>
    <h2 id="apy-table">हर उम्र और पेंशन के लिए किस्तें (रुपये में)</h2>
    <p>किस्तों की तालिका ${externalLink('https://www.pfrda.org.in/documents/33652/676426/APY+FAQs.pdf', 'PFRDA की है (पन्ना 14)')}। हमने इसे 30 दिसंबर 2026 को पढ़ा। जुड़ने से पहले बैंक से पक्का करें।</p>
    <p>ऊपर हर महीने की पेंशन देखें। अपनी उम्र की पंक्ति में किस्त देखें। फ़ोन पर पूरी तालिका देखने के लिए इसे बाएँ खिसकाएँ।</p>
    <div role="region" aria-labelledby="apy-table" tabindex="0" style="overflow-x:auto">
      <table class="post-table" style="white-space:nowrap;text-align:right">
        <thead><tr><th rowspan="2" scope="col">उम्र</th>${pensions.map(n => `<th colspan="3" scope="colgroup" style="text-align:center">${amount(n)} पेंशन</th>`).join('')}</tr>
        <tr>${pensions.map(() => periods.map(label => `<th scope="col">${label}</th>`).join('')).join('')}</tr></thead>
        <tbody>${Object.entries(apyRates).map(([age, row]) => `<tr><th scope="row">${age}</th>${row.map(n => `<td>${n.toLocaleString('en-IN')}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
  </div>
  <script>(function(){const apyRates = ${JSON.stringify(apyRates)}, apyNominee = ${JSON.stringify(apyNominee)};
  ${apyContribution}
  (${connectApy})();})();</script>`;
}

function calculator(id, terms) {
  const [name, , amount, rate, formula, example] = specs[id];
  const links = related[id].filter(key => terms.some(t => t.id === key)).map(key => `<a href="/shabdkosh/${key}/">${id === 'apy' ? 'अटल पेंशन योजना' : id === 'pmjjby-pmsby' ? key.toUpperCase() : key === id ? name : key.replace(/-/g, ' ')}</a>`).join(' · ');
  if (id === 'apy') return apyCalculator(links);
  if (id === 'pmjjby-pmsby') return insuranceCalculator(links);
  const prepay = id === 'loan-prepayment';
  const recurring = id === 'sip' || id === 'rd';
  const allowDays = id === 'fd' || id === 'interest';
  const field = (key, label, value, min, max, step = 0.01) =>
    `<label>${label}<span class="in"><input type="number" inputmode="${step === 0.01 ? 'decimal' : 'numeric'}" name="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></span></label>`;
  const output = (key, label) => `<div class="o ${key === 'interest' ? '' : 'y'}"><small>${label}</small><b data-value="${key}">—</b></div>`;
  return `<form class="calc" data-tool="${id}" novalidate>
    <span class="l">${name} CALCULATOR</span>
    ${id === 'interest' ? '<label>Interest type<select name="mode"><option value="simple">Simple</option><option value="compound">Compound (annual)</option></select></label>' : ''}
    ${prepay ? '<p>लोन की शुरुआती रकम और कुल अवधि भरें। ब्याज दर पूरे समय एक ही मानी गई है।</p>' : ''}
    ${field('amount', recurring ? 'Monthly amount (₹)' : 'Amount (₹)', amount, 1, 10000000000)}
    ${field('rate', id === 'sip' ? 'Estimated annual return (%)' : 'Annual interest rate (%)', rate, 0, 100)}
    <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center">
      ${field('months', 'Tenure (months)', 12, 1, 600, 1)}
      ${id === 'interest' ? '<output name="dayCount" aria-label="अवधि" hidden></output>' : ''}
      <label>Unit<select name="unit" style="margin:0;min-height:62px"><option value="months">Months</option>${allowDays ? '<option value="days">Days</option>' : ''}<option value="years">Years</option>${id === 'interest' ? '<option value="dates">Dates</option>' : ''}</select></label>
    </div>
    ${prepay ? `
    ${field('paid', 'कितनी किस्तें चुका चुके हैं?', 6, 1, 599, 1)}
    ${field('lumpSum', 'एकमुश्त रकम (₹)', 20000, 0.01, 10000000000)}` : ''}
    ${id === 'interest' ? `
    <small>इकाई बदलने पर संख्या वही रहती है।</small>
    <div class="date-range" hidden>
      <label>Start date<span class="in"><input type="date" name="startDate"></span></label>
      <label>End date<span class="in"><input type="date" name="endDate"></span></label>
      <small>पहला दिन गिना जाता है, आखिरी दिन नहीं। 1 साल = 365 दिन।</small>
    </div>` : ''}
    ${id === 'fd' ? '<label>Compounding frequency<select name="frequency"><option value="4">Quarterly</option><option value="12">Monthly</option><option value="2">Half-yearly</option><option value="1">Annually</option></select><small>यह हिसाब चक्रवृद्धि ब्याज का है। हर महीने ब्याज देने वाली FD में ब्याज मूलधन में नहीं जुड़ता।</small></label>' : ''}
    <button class="btn" type="submit">Calculate</button>
    <div aria-live="polite"><p class="cnote"></p><div class="out">
      ${prepay ? `
      ${output('savings', 'ब्याज की बचत')}
      ${output('savedMonths', 'कितनी किस्तें कम होंगी')}
      ${output('months', 'नई कुल अवधि (महीने)')}
      ${output('balance', 'एकमुश्त भुगतान से पहले बाकी मूलधन')}
      ${output('emi', 'Monthly EMI')}
      ${output('oldInterest', 'पुराना कुल ब्याज')}
      ${output('newInterest', 'नया कुल ब्याज')}` : `
      ${id === 'emi' ? output('emi', 'Monthly EMI') : output('principal', 'Principal')}
      ${output('total', id === 'emi' ? 'Total payment' : id === 'interest' ? 'Total amount' : 'Maturity')}
      ${output('interest', id === 'sip' ? 'Estimated gain' : 'Total interest')}`}
    </div></div>
    ${prepay ? `<p class="cfine">बचत बिना round किए निकाली गई है। रकम नज़दीकी रुपये में दिखाई गई है, इसलिए दोनों ब्याज का अंतर बचत से ₹1 अलग दिख सकता है।</p>
    <p class="cfine">यह अनुमान है। बैंक EMI घटाने का विकल्प भी दे सकता है। तब बचत अलग होगी।</p>
    <p class="cfine">Prepayment पर शुल्क लगता है या नहीं, अपने लोन के कागज़ और बैंक से पक्का करें।</p>` : `
    <p class="cfine">सभी रकम नज़दीकी रुपये तक round की जाती है, इसलिए मूलधन + ब्याज का जोड़ कभी-कभी ₹1 अलग दिख सकता है।</p>
    <p class="cfine">यह अनुमान है। Bank या Fund का असली हिसाब अलग हो सकता है।</p>`}
  </form>
  <div class="prose"><h2>हिसाब कैसे होता है?</h2>
  <p>P = ${recurring ? 'हर महीने की रकम' : 'शुरुआती रकम'}, n = कुल महीने। साल चुनने पर n = साल × 12। ${formula} ${recurring ? '0% पर कुल रकम = P·n।' : ''}</p>${allowDays ? `
  <p>दिन चुनने पर हमने 1 साल = 365 दिन माना है। ${id === 'fd'
    ? 'अवधि पूरी होने पर रकम = P × (1 + i/m)^(m × दिन/365)। ब्याज = यह रकम − P।'
    : 'साधारण ब्याज = P × i × दिन/365। सालाना चक्रवृद्धि ब्याज = P × ((1 + i)^(दिन/365) − 1)।'}</p>
  <p>बैंक पूरी तिमाहियों पर चक्रवृद्धि ब्याज और बचे दिनों पर साधारण ब्याज दे सकता है। वह लीप वर्ष के दिन अलग भी गिन सकता है। इसलिए ${id === 'fd' ? 'अपनी एफडी की रसीद' : 'बैंक की रसीद या खाता विवरण'} से मिलाइए।</p>` : ''}
  ${sources[id]}
  <p>सीमा: दर 0–100% (दो दशमलव तक), रकम ₹1,000 करोड़ तक और अवधि 1–600 महीने${allowDays ? ', 1–18,250 दिन' : ''} या 1–50 साल। अवधि में दशमलव न लिखें।</p>
  <p><strong>उदाहरण (12 महीने)</strong> — ${example}</p>
  ${id === 'interest' ? '<p><strong>उदाहरण (684 दिन)</strong> — 15 फ़रवरी 2025 से 31 दिसंबर 2026 तक ₹1,00,000 पर 8% की सालाना दर से साधारण ब्याज = ₹1,00,000 × 8/100 × 684/365 ≈ ₹14,992।</p>' : ''}
  ${id === 'emi' ? '<p><a href="/tools/loan-prepayment/">एकमुश्त रकम चुकाने पर ब्याज की बचत देखें</a></p>' : ''}
  ${prepay ? '<p><a href="/tools/emi/">EMI Calculator से मासिक किस्त और कुल भुगतान देखें</a></p>' : ''}
  ${links ? `<p>शब्दकोश में पढ़िए — ${links}</p>` : ''}</div>
  <script>(function(){${calculate}\n(${connectCalculator})();})();</script>`;
}

function hub() {
  return Object.entries(specs).map(([id, [name, desc]]) =>
    `<a class="termcard" href="/tools/${id}/"><strong>${name} · Open calculator →</strong>${desc}</a>`).join('') +
    `<div class="prose"><h2>आधिकारिक लिंक</h2>
    <p><strong>सोने और चाँदी का आज का भाव</strong> — ${externalLink('https://ibjarates.com/', 'IBJA (India Bullion and Jewellers Association)')}<br>IBJA के भाव में GST और making charge शामिल नहीं हैं। शनिवार, रविवार और छुट्टी के दिन नया भाव नहीं आता।</p>
    <p><strong>Bank के शेयर का भाव</strong> — ${externalLink('https://www.nseindia.com/', 'NSE')} या ${externalLink('https://www.bseindia.com/', 'BSE')} पर Bank का नाम डालकर भाव खोजिए।</p>
    <p><strong>Bank forms</strong> — फ़ॉर्म अपने Bank की आधिकारिक वेबसाइट से ही डाउनलोड कीजिए।</p></div>`;
}

module.exports = { calculate, apyContribution, insurancePremium, specs, related, calculator, hub };

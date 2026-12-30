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
  interest: ['Interest', 'साधारण और चक्रवृद्धि ब्याज का हिसाब दिन या दो तारीख से भी लगाइए।', 10000, 8,
    'i = सालाना दर ÷ 100। साधारण ब्याज = P·i·n/12। सालाना चक्रवृद्धि ब्याज = P·((1+i)^(n/12)−1)। चक्रवृद्धि ब्याज में पहले मिले ब्याज पर भी ब्याज जुड़ता है।',
    '₹10,000 पर 8% की सालाना दर से दोनों तरीकों में ₹800 ब्याज मिलेगा।']
};
const related = {
  emi: ['emi', 'home-loan', 'personal-loan', 'gold-loan', 'term-loan'],
  'loan-prepayment': ['prepayment'],
  fd: ['fd', 'fixed-deposit'], rd: ['rd', 'recurring-deposit'], sip: ['sip'],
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

function calculator(id, terms) {
  const [name, , amount, rate, formula, example] = specs[id];
  const links = related[id].filter(key => terms.some(t => t.id === key)).map(key => `<a href="/shabdkosh/${key}/">${key === id ? name : key.replace(/-/g, ' ')}</a>`).join(' · ');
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

module.exports = { calculate, specs, related, calculator, hub };

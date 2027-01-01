const fs = require('node:fs')
const read = f => fs.readFileSync(require('node:path').join(__dirname, f), 'utf8')

const paths={
 phone:'M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 2-3 2C10 20 4 14 3 6q0-3 2-3Z',
 bank:'M2 9l10-6 10 6ZM3 21h18M5 18h14M6 12v4m6-4v4m6-4v4',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
 shield:'M12 2l9 4v5q0 7-9 11-9-4-9-11V6ZM8 12l3 3 5-6',
 money:'M4 5h16v14H4zM8 9h8m-8 3h8m-8 3h4',
 chart:'M9 3h6v5H9zM3 16h6v5H3zm12 0h6v5h-6zM12 8v4H6v4m6-4h6v4'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const link=([label,url])=>`<a rel="noreferrer" href="${url}">${label} ↗</a>`

module.exports = function chitra(d) {
  const tips=keys=>keys.map(k=>`<p>${d.tips[k]||d[k]}</p>${d.links[k]?link(d.links[k]):''}`).join('')
  const html = `<section class="sm-chitra" aria-labelledby="smc-title">
<h2 id="smc-title">${d.title} <em>${d.subtitle}</em></h2>
<section class="urgent"><div class="hot"><div><h3>${icon('phone')} ${d.titleCall}</h3><a class="dial" href="${d.tel}">${icon('phone')}${d.call}</a><p>${d.receipt}</p></div>
<div><h3>${icon('bank')}${d.urgent}</h3><p>${d.bank}</p><p class="early">${d.early}</p><a class="fine" href="#smc-rules">${d.short}</a></div></div>
<div class="portal"><h3>${icon('clock')}${d.portal}</h3><p>${d.deadline}</p>${link(d.links.file)}</div></section>
<section id="smc-guide" hidden><div class="row"><h2>आपका अगला कदम</h2><button id="smc-toggle" aria-expanded="false" aria-controls="smc-chart">${icon('chart')}पूरा चार्ट देखें</button></div><div role="group" id="smc-flow" aria-label="शिकायत के कदम"></div><div id="smc-workspace"></div><div role="status" aria-live="polite" id="smc-status"></div></section>
<section id="smc-chart"><h2 tabindex="-1">${d.full}</h2><div class="lanes">${d.tracks.map((t,i)=>`<article><h3>${icon(i?'bank':'shield')}${t.title}</h3>${t.steps.map(([id,name,keys,v=0])=>`<div class="step" data-id="${id}" data-v="${v}"><b>${name}</b>${tips(keys)}</div>`).join('')}</article>`).join('')}</div>
<article><h3>${d.how}</h3>${tips(d.details)}</article></section>
<section id="smc-rules"><h2>${d.heading}</h2><p>आपका हिस्सा · बैंक से वापसी · अलग सहायता</p>
<p class="scope">${d.scope}<br><a href="/shabdkosh/zero-liability/">${d.oldRules}</a></p><p class="warn">${d.warning}</p>
<div class="cards">${d.cards.map(([title,sub,...paras],i)=>{
 const [question,number,...lines]=d.summary[i]
 return `<article><h3>${icon(['shield','bank','money'][i])}${title}</h3><b>${question}</b>
 <p>${sub}</p>
 <strong>${number}</strong>${lines.map(l=>'<p>'+l+'</p>').join('')}
 <details open><summary>शर्तें पढ़ें</summary>${i===2?'<p>'+d.aid+'</p>':''}<p class="note" hidden></p>${paras.map(p=>'<p>'+p+'</p>').join('')}</details></article>`
}).join('')}</div>
<article id="smc-estimate"><h3>मुआवज़े का अंदाज़ा</h3>
<p>${d.aid}</p><small>${d.privacy}</small>
<form hidden autocomplete="off"><label>कुल नुकसान (₹)<input inputmode="decimal" autocomplete="off"></label><label>वापस मिले (₹)<input inputmode="decimal" autocomplete="off"></label><button>हिसाब करें</button><output aria-live="polite"></output></form>
<noscript>कुल नुकसान ₹50,000 से ज़्यादा हो तो सहायता की सीमा से बाहर। वरना वापस मिली रकम घटाएँ। बचे नुकसान का 85% लें, अधिकतम ₹25,000।</noscript>
<small>यह सिर्फ़ अंदाज़ा है। सभी शर्तें पूरी होनी चाहिए।</small></article></section>
<div id="smc-all"><h3>${d.topics}</h3>${tips(["check"])}<fieldset><legend>${d.save}</legend>${d.proofs.map(t=>'<label><input type="checkbox">'+t+'</label>').join('')}</fieldset>${d.questions[0].notes.map((n,i)=>'<p><b>'+d.questions[0].choices[i]+'</b> · '+n.join(' ')+'</p>').join('')}</div>
<p><small>यह चित्र 1 जनवरी 2027 को जोड़ा गया। इसके स्रोत नीचे दिए हैं।</small></p>
<button id="smc-refs" hidden aria-controls="smc-sources" aria-expanded="false">सरकारी स्रोत और नियम ↓</button><section id="smc-sources"><h2>स्रोत</h2>${d.sources.map(([t,p,l,url,dir="shabdkosh"])=>`<p><b>${t}</b> · <a href="/${dir}/${p}/">/${dir}/${p}/</a><br>${link([l,url])}</p>`).join('')}</section>
</section>
<script>(() => {
const root = document.currentScript.previousElementSibling
const data = ${JSON.stringify(d).replaceAll('<','\\u003c')}
${read('chitra-logic.js')}
${read('chitra-view.js')}
})()</script>`
  const quick = `<a class="sm-chitra quick" href="${d.tel}">${d.call}</a>`
  return {html, quick, css: read('chitra.css')}
}

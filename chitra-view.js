const $=s=>root.querySelector(s), box=$('#smc-workspace')
let answers={}
const names=q=>q.choices||['हाँ','नहीं']
const show=keys=>keys.map(k=>{
 const l=data.links[k]
 return '<p>'+(data.tips[k]||data[k])+'</p>'+(l?'<a rel="noreferrer" href="'+l[1]+'">'+l[0]+' ↗</a>':'')
}).join('')
const flow=$('#smc-flow')
let ombuds=false,jump,proofs=new Set()
const steps=data.ui.steps
function result([cy,ba],notes){
 const a=answers, conflict=ba.includes('conflict'),waiting=ba.includes('wait'),end=ba.includes('end')
 const action=conflict?[...data.ui.actions.conflict,'bank']:
 a.call&&a.portal?[...data.ui.actions.call,data.tel]:
 a.bank?[...data.ui.actions.bank,'method']:
 a.portal?[...data.ui.actions.portal,data.links.file[1]]:
 waiting?[...data.ui.actions.wait,'method']:
 end?[...data.ui.actions.end,data.links.file[1]]:
 [...data.ui.actions.ombudsman,'method']
 const [title,label,target]=action
 const row=(done,text)=>'<li class="'+(done?'ok':'pending')+'"><span aria-label="'+(done?'हो गया':'बाकी')+'">'+(done?'✓':'○')+'</span> '+text+'</li>'
 const bankState=conflict?data.ui.states.conflict:a.bank?data.ui.states.bank:waiting?data.ui.states.wait:end?data.ui.states.end:data.ui.states.ombudsman
 const guidance=conflict?data.tips.conflict:a.bank?data.ui.guidance.bank:end?data.ui.guidance.end:waiting?data.ui.guidance.wait:data.ui.guidance.ombudsman
 return `<div class="next"><b>अभी यह करें</b><h3>${title}</h3>${target==='bank'||target==='method'?'<button '+(target==='bank'?'data-edit="bank"':'data-method')+'>'+label+'</button>':'<a rel="noreferrer" href="'+target+'">'+label+' ↗</a>'}</div>
 <ul>${!a.portal&&a.call?'<li>'+data.ui.notCalled+'</li>':row(!a.call,data.ui.called)}${row(!a.bank,a.bank?data.ui.reportBank:data.ui.reportedBank)}${row(!a.portal,data.ui.portalStatus)}${row(end,bankState)}</ul>
 ${a.portal?'<p>'+data.ui.deadline+'</p>':''}
 <p>${guidance}</p>${!a.bank&&!end?'<p>' + data.tips.limit + '</p>':''}
 <details id="smc-method"><summary>तरीका देखें</summary>
 <h4>बैंक की शिकायत${!end?" और लोकपाल (RBI Ombudsman)":""}</h4>${show(ba)}${!a.bank&&!end?show(data.details.filter(k=>!ba.includes(k))):''}
 <h4>साइबर ठगी की रिपोर्ट</h4>${show(cy)}<h4>आपका लेन-देन</h4>${notes.map(n=>'<p>'+n+'</p>').join('')}${show(['check'])}${show(data.reminders)}</details>
 <fieldset><legend>${data.save}</legend>${data.proofs.map((t,i)=>'<label><input type="checkbox" value="'+i+'" '+(proofs.has(String(i))?'checked':'')+'>'+t+'</label>').join('')}</fieldset>`
}
box.onchange=e=>{if(e.target.type==='checkbox')proofs[e.target.checked?'add':'delete'](e.target.value)}
flow.onclick=e=>{
 const id=e.target.closest('button')?.dataset.jump
 if(!id)return
 if(!$('#smc-chart').hidden)$('#smc-toggle').click()
 ombuds=id==='happy'&&answers.reply!==0
 if(ombuds){jump='reply'}
 else jump=id
 if(answers[jump]!==undefined)answers=rewind(data,answers,jump)
 render()
}
function render(focus=true){
 const {current,path,done,hint,results,active,notes}=decide(data,answers)
 const q=jump?path.find(x=>x.id===jump):current
 const remaining=results[1].includes('conflict')?'bank':answers.call&&answers.portal?'call':
 answers.bank?'bank':answers.portal?'portal':results[1].includes('wait')?'reply':results[1].includes('end')?'portal':'happy'
 const selected=ombuds?'happy':q?.id==='auth'?'call':q?.id||remaining
 flow.innerHTML=steps.map(([id,name])=>`<button data-jump="${id}" ${selected===id?'aria-current="step"':''}>${name}</button>`).join('<span aria-hidden="true">→</span>')
 const answered=done.map(x=>`<button aria-label="${x.label} · ${names(x)[answers[x.id]]} · उत्तर बदलें" data-edit="${x.id}">${x.label} · ${names(x)[answers[x.id]]} ✎</button>`).join('')
 const cardNotes=notes.map((n,i)=>'<p><b>'+data.cards[i][0]+'</b> · '+n+'</p>').join('')
 const trail='<div class="trail" aria-label="उत्तर बदलें" role="group">'+answered+'</div>'
 box.innerHTML=`${q?trail:''}<article class="question ${q?'':'result'}" tabindex="-1">
 ${q?`${ombuds?'<p>लोकपाल का रास्ता बैंक के जवाब पर निर्भर है।</p>':''}<small>सवाल ${done.length+1}</small><h3>${q.q}</h3>
 <div class="options">${names(q).map((n,i)=>'<button data-value="'+i+'">'+n+'</button>').join('')}</div>
 ${hint.length?'<div class="note">'+show(hint)+'</div>':''}
 ${done.length===1&&notes.length?'<div class="note">'+cardNotes+'</div>':''}`:
 result(results,notes)+'<details class="edits"><summary>उत्तर बदलें</summary>'+trail+'</details>'}
 ${done.length?'<div class="row controls"><button data-edit="'+done.at(-1).id+'">← पिछला कदम</button><button data-reset>फिर से शुरू करें</button></div>':''}</article>`
 root.querySelectorAll('.cards .note').forEach((el,i)=>{el.hidden=!notes.length||i===2&&notes[i]===data.aid;el.textContent=notes[i]||''})
 root.querySelectorAll('.step').forEach(el=>el.classList.toggle('active',answers[el.dataset.id]===+el.dataset.v&&active.includes(el.dataset.id)))
 $('#smc-status').textContent=q?q.q:'आपकी निजी जाँच सूची तैयार है।'
 if(focus){const el=$('.question');el.focus({preventScroll:true});(q?flow:box).scrollIntoView({block:'start'})}
}
box.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.hasAttribute('data-method')){
  $('#smc-method').open=true
  $('#smc-method summary').focus()
  $('#smc-method').scrollIntoView()
  return
 }
 if(b.hasAttribute('data-reset')){answers={};proofs.clear();form.reset();clearEstimate()}
 else if(b.dataset.edit){answers=rewind(data,answers,b.dataset.edit);jump=b.dataset.edit;ombuds=false;render();return}
 else answers[jump||decide(data,answers).current.id]=+b.dataset.value
 ombuds=false
 jump=null
 render()
}
for(const [id,target] of [['toggle','chart'],['refs','sources']]){
 const b=$('#smc-'+id),el=$('#smc-'+target),label=b.innerHTML
 el.hidden=true;b.hidden=false
 b.onclick=()=>{
 el.hidden=!el.hidden;b.setAttribute('aria-expanded',String(!el.hidden))
 b.innerHTML=el.hidden?label:id==='toggle'?'चार्ट बंद करें ↑':'स्रोत बंद करें ↑'
 if(id==='toggle')box.hidden=!el.hidden
 b.scrollIntoView({block:'start'})
 }
}
render(false)
$('#smc-guide').hidden=false
$('#smc-all').hidden=true

root.querySelectorAll('.cards details').forEach(el=>el.open=false)
const form=$('#smc-estimate form'),inputs=[...form.querySelectorAll('input')],output=$('output')
form.hidden=false
function clearEstimate(){
 output.textContent=''
 inputs.forEach(el=>el.removeAttribute('aria-invalid'))
}
form.oninput=clearEstimate
form.onsubmit=e=>{
 e.preventDefault()
 clearEstimate()
 const {message,i}=estimate(inputs.map(el=>el.value))
 output.textContent=message
 if(i!==undefined){inputs[i].setAttribute('aria-invalid','true');inputs[i].focus()}
}

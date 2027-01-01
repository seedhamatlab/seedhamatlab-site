function decide(d,a){
 const matches=rule=>Object.entries(rule||{}).every(([k,v])=>a[k]===v)
 const path=d.questions.filter(q=>matches(q.when))
 let current=path.find(q=>a[q.id]===undefined)
 if(current?.alternate&&matches(current.alternate[0])) current={...current,q:current.alternate[1]}
 const done=path.filter(q=>a[q.id]!==undefined)
 const last=done.at(-1)
 const hint=last&&a[last.id]===1?last.no||[]:[]
 return {current,done,path,hint,alternatives:d.tracks.map(t=>t.alternative&&matches(t.alternative)?t.altText:null),results:d.tracks.map(t=>t.results.find(([rule])=>matches(rule))[1]),
 active:d.tracks.flatMap(t=>t.steps.filter(([id,,,v=0],i)=>a[id]===v&&!(i&&t.skipHighlight&&matches(t.skipHighlight))).map(([id])=>id)),
 notes:path.flatMap(q=>q.notes?.[a[q.id]]||[])}
}
function rewind(d,a,id){
 if(id==='bank'){
  const {bank,reply,happy,...independent}=a
  return independent
 }
 const keep={}
 for(const q of decide(d,a).done){
  if(q.id===id)break
  keep[q.id]=a[q.id]
 }
 return keep
}
// Validate rupees before converting to integer paise.
function estimate(values){
 const amounts=[]
 for(let [i,raw] of values.entries()){
  const s=raw.trim().replace(/[०-९]/g,n=>n.charCodeAt(0)-2406)
  const error=message=>({i,message:(i?'वापस मिली रकम':'कुल नुकसान')+' '+message})
  if(!s)return error('भरें। रकम न हो तो 0 लिखें।')
  if(s.startsWith('-'))return error('ऋणात्मक नहीं हो सकती।')
  if(!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(s))return error('अंकों में लिखें, जैसे 1000 या 1000.50।')
  let [whole,frac='']=s.replaceAll(',','').split('.')
  amounts.push(BigInt(whole+frac.padEnd(2,'0')))
 }
 const [loss,back]=amounts
 if(back>loss)return {i:1,message:'वापस मिली रकम कुल नुकसान से ज़्यादा नहीं हो सकती।'}
 if(loss>5000000n)return {message:'इस सहायता की सीमा से बाहर'}
 const paise=Math.min(2500000,Math.round(Number(loss-back)*85/100))
 return {message:'अनुमानित मुआवज़ा ₹'+(paise/100).toLocaleString('en-IN',{minimumFractionDigits:paise%100?2:0})}
}

// Run after node build.js. Reference outputs from thagi3 (index SHA c70c2b50021b).
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const hash = value => require('node:crypto').createHash('sha256').update(JSON.stringify(value)).digest('hex')
const dist = path.join(__dirname, '../dist')
const target = path.join('p', 'online-fraud-kya-kare', 'index.html')
const read = file => fs.readFileSync(path.join(dist, file), 'utf8')
const html = read(target)
const data = require('../data/chitra/thagi.json')
// UI labels moved from the prototype view are additional to the original JSON.
const {ui, ...original} = data
assert.equal(hash(original),'6d64b64b31e94b27f0b58dd55a2fa49c9a3807a9457942487b534f9096c93d4f')
const start = html.indexOf('<section class="sm-chitra"')
const block = html.slice(start, html.indexOf('</script>', start))
assert(start > html.indexOf('class="one"') && start < html.indexOf('class="prose wk"'))
assert.equal(html.match(/<h1\b/g)?.length, 1)
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])
assert.equal(new Set(ids).size, ids.length)
for (const [,id] of block.matchAll(/(?:aria-controls="|href="#)([^"]+)"/g)) assert(ids.includes(id), id)
for (const [,url] of block.matchAll(/href="(\/[^"]+)"/g)) assert(fs.existsSync(path.join(dist,url,'index.html')),url)
const paths = data.sources.map(([,slug,,,dir='shabdkosh']) => '/'+dir+'/'+slug+'/')
for (const url of paths) assert(block.includes('href="'+url+'"'),url)
const embedded = JSON.parse(block.match(/const data = (.+)\n/)[1])
assert.deepEqual(embedded, data)
let pieces = 0
function check(value) {
  if (typeof value === 'string') {
    assert(block.includes(value), value)
    pieces++
  } else if (value && typeof value === 'object') Object.values(value).forEach(check)
}
check(data)
const staticPart = block.split('<script>')[0]
for (const text of [data.bank, data.deadline, data.scope, data.warning, ...data.cards.flat(),
  ...data.summary.flat(), ...data.proofs, ...data.questions[0].notes.flat(), ...data.details.map(k => data.tips[k])])
  assert(staticPart.includes(text),text)
assert(staticPart.includes(`<a href="/shabdkosh/zero-liability/">${data.oldRules}</a>`))
assert.equal(staticPart.match(/<details open>/g)?.length,3)
assert.deepEqual(new Set([...staticPart.matchAll(/href="(https:[^"]+)"/g)].map(m=>m[1])),
  new Set([...data.sources.map(s=>s[3]), ...Object.values(data.links).map(l=>l[1])]))
assert.doesNotMatch(block,/localStorage|sessionStorage|fetch\(|sendBeacon|XMLHttpRequest/)
console.log('OK:', pieces, 'JSON strings, static content, links, one h1, unique IDs')
const logic = fs.readFileSync(path.join(__dirname,'../chitra-logic.js'),'utf8')
assert(block.includes(logic))
const {decide,estimate,rewind} = vm.runInNewContext(logic+'\n;({decide,estimate,rewind})')
const results = []
for (let auth=0; auth<3; auth++) for (let mask=0; mask<8; mask++) {
  for (const tail of [[1],[0,0],[0,1]]) {
    const answers = {}
    const sequence = []
    for (const choice of [auth,mask>>2,(mask>>1)&1,mask&1,...tail]) {
      const {current,hint} = decide(data,answers)
      sequence.push([current.q,hint])
      answers[current.id] = choice
    }
    const result = decide(data,answers)
    assert.equal(result.current,undefined)
    results.push([sequence,result.results,result.active,result.notes,result.alternatives,rewind(data,answers,'bank')])
  }
}
assert.equal(results.length,72)
assert.equal(hash(results),'c3d04a98b5a44f1d599d988816d7e976b37c3bd164f4f743fe935fd5946fbacc')
 const cases=[['20000','0','₹17,000'],['50000','0','₹25,000'],['30,000','10,000','₹17,000'],['29412','0','₹25,000'],['50001','50000','सीमा से बाहर'],['50001','0','सीमा से बाहर'],['29411','0','₹24,999.35'],['२००','१००','₹85'],['100','100','₹0'],['0','0','₹0'],['1','2','ज़्यादा'],['','0','भरें'],['1','','भरें'],['-1','0','ऋणात्मक'],['1','-1','ऋणात्मक'],['abc','0','अंकों'],['1','ख','अंकों'],['12,3','0','अंकों'],['1.234','0','अंकों'],['100.50','0.50','₹85']]
const estimates = cases.map(([loss,back,expected])=>{
  const result = estimate([loss,back])
  assert(result.message.includes(expected))
  return result
})
assert.equal(estimates.length,20)
assert.equal(hash(estimates),'d3dbf2abd7638f4797b4b2a1dd117d103609a6504c7a68e82236712eb0670423')
console.log('OK: 72 answer paths and 20 estimates match thagi3')
let others = 0
for (const file of fs.readdirSync(dist,{recursive:true})) {
  if (file.endsWith('.html') && file !== target) {
    assert.doesNotMatch(read(file),/sm-chitra|smc-workspace|function decide\(d,a\)|function estimate\(values\)/,file)
    others++
  }
}
console.log('OK: no chitra CSS/JS on',others,'other HTML pages')

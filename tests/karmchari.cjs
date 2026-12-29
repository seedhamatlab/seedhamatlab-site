// "बैंक कर्मचारी" anubhag aur bhejne layak sandesh ki jaanch: node tests/karmchari.cjs (pehle node build.js)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, 'dist', p, 'index.html'), 'utf8');
const un = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const posts = JSON.parse(fs.readFileSync(path.join(root, 'data/posts.json'), 'utf8')).posts.filter(p => !p.mergedInto);
const staff = posts.filter((p) => p.cat === 'staff');
assert.ok(staff.length >= 1, 'staff lekh nahi');
const hub = read('bank-karmchari');
assert.equal((hub.match(/<h1>/g) || []).length, 1);
assert.equal((hub.match(/class="bk-card"/g) || []).length, staff.length);
assert.equal((hub.match(/<tr><td>/g) || []).length, staff.length);
let messages = 0;
const checkMessages = (html, list) => {
  const wa = [...html.matchAll(/href="(https:\/\/wa\.me\/\?text=[^"]+)"/g)].map((m) => new URL(un(m[1])).searchParams.get('text'));
  const copy = [...html.matchAll(/class="(?:btn )?copy-msg" type="button" data-text="([^"]*)"/g)].map((m) => un(m[1]));
  for (const p of list) for (const [set, name] of [[wa, 'whatsapp'], [copy, 'copy']]) {
    const link = `https://seedhamatlab.com/p/${p.id}/?utm_source=${name}&utm_medium=share`;
    const text = set.find((x) => x.endsWith(link));
    assert.ok(text, `${p.id}: ${name} sandesh nahi`);
    assert.equal(text.includes('स्रोत: '), !!p.share, `${p.id}: srot`);
    if (p.share) assert.ok(/।\n\S/.test(text), `${p.id}: saar ki alag lines`);
    if (!p.share) assert.ok(text.includes('पूरी शर्तें और आधिकारिक स्रोत इस पन्ने पर:'), `${p.id}: sandesh`);
    assert.ok(text.length < 700, `${p.id}: sandesh lamba (${text.length})`);
    assert.ok(!/\*\*|\[\^|undefined|null/.test(text), `${p.id}: kachcha paath`);
    messages++;
  }
};
checkMessages(hub, staff);
for (const p of posts) checkMessages(read(`p/${p.id}`), [p]);
for (const p of staff) {
  assert.ok(p.share, `${p.id}: share`);
  for (const k of ['k', 't', 'c', 'w', 'w2', 'o', 'o2', 'd', 'd2', 'dl', 'm', 'f']) assert.ok(p.staff[k], `${p.id}: staff.${k}`);
  assert.match(p.staff.d, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(hub.includes(`href="/p/${p.id}/"`));
  if (p.staff.cust) assert.ok(fs.existsSync(path.join(root, 'dist', p.staff.cust, 'index.html')));
}
assert.ok(read('scam-safety').includes('href="/bank-karmchari/"'));
console.log(`Karmchari PASS (${staff.length} articles, ${messages} share messages)`);

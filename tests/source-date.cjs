// News soochi me mukhya srot ki taareekh. Run from the repo root: node build.js && node tests/source-date.cjs (offline, Chrome nahi).
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const posts = JSON.parse(fs.readFileSync(path.join(root, 'data/posts.json'), 'utf8')).posts;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HINDI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];

function cards(dir) {
  const html = fs.readFileSync(path.join(dir, 'dist/news/index.html'), 'utf8');
  return new Map((html.match(/<li class="economy-card">[\s\S]*?<\/li>/g) || []).map((card) => [
    card.match(/href="\/p\/([^"/]+)\//)[1],
    [...card.matchAll(/<time class="news-issued" datetime="([^"]+)">Source Issued · ([^<]+)<\/time>/g)].map((m) => m.slice(1)),
  ]));
}

const live = cards(root);
const alias = 'avaidh-loan-app-shikayat-lok-sabha-jawab-december-2026';
const target = 'loan-app-shikayat-2026-lok-sabha-jawab';
const url = `https://seedhamatlab.com/p/${target}/`;
assert.ok(!live.has(alias) && live.has(target));
const page = fs.readFileSync(path.join(root, 'dist/p', alias, 'index.html'), 'utf8');
for (const tag of [
  `<link rel="canonical" href="${url}">`,
  '<meta name="robots" content="noindex, follow">',
  `<meta http-equiv="refresh" content="5; url=${url}">`,
  `<a href="/p/${target}/">`,
]) assert.ok(page.includes(tag), tag);
for (const file of fs.readdirSync(path.join(root, 'dist'), { recursive: true })) {
  if (/\.(html|xml|json)$/.test(file)) {
    assert.ok(!fs.readFileSync(path.join(root, 'dist', file), 'utf8').includes(alias), file);
  }
}
let shown = 0;
for (const [id, dates] of live) {
  const main = posts.find((p) => p.id === id).sources.filter((s) => s.main);
  if (!main.length) { assert.deepEqual(dates, [], `${id}: bina nishaan taareekh dikhi`); continue; }
  const [y, m, d] = main[0].issued.split('-');
  assert.deepEqual(dates, [[main[0].issued, `${d} ${MONTHS[m - 1]} ${y}`]], id);
  // srot ke label me bhi wahi din, mahina, saal hona chahiye
  const label = main[0].label;
  assert.ok(new RegExp(`(^|\\D)0?${Number(d)}(st|nd|rd|th)? (${MONTHS[m - 1]}[a-z]*|${HINDI[m - 1]}),? ${y}`).test(label) || new RegExp(`${MONTHS[m - 1]}[a-z]* 0?${Number(d)},? ${y}`).test(label), `${id}: label me ${main[0].issued} nahi`);
  shown++;
}
assert.ok(shown > 0, 'Kisi card par taareekh nahi');

// Galat nishaan par build rukna chahiye; issued ke bina taareekh nahi dikhni chahiye.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-issued-'));
try {
  for (const f of fs.readdirSync(root)) if (!['.git', 'dist', 'node_modules'].includes(f)) fs.cpSync(path.join(root, f), path.join(tmp, f), { recursive: true });
  const build = (change) => {
    const data = { posts: structuredClone(posts) };
    const post = data.posts.find((p) => !p.mergedInto && p.sources?.[0]?.main && p.sources.length > 1);
    change(post, data.posts);
    const all = JSON.parse(fs.readFileSync(path.join(root, 'data/posts.json'), 'utf8'));
    fs.writeFileSync(path.join(tmp, 'data/posts.json'), JSON.stringify({ ...all, posts: data.posts }));
    const run = spawnSync(process.execPath, ['build.js'], { cwd: tmp, encoding: 'utf8' });
    return { id: post.id, status: run.status, err: run.stderr };
  };
  const bad = {
    'do mukhya srot': (p) => { p.sources[1].main = true; },
    'mukhya srot pehla nahi': (p) => { delete p.sources[0].main; p.sources[1].main = true; },
    'issued khaali': (p) => { p.sources[0].issued = ''; },
    'issued galat': (p) => { p.sources[0].issued = '2026-02-31'; },
    'issued jaanch ke baad': (p) => { p.sources[0].issued = '2099-01-01'; },
    'main true nahi': (p) => { p.sources[0].main = 'yes'; },
    'main false': (p) => { p.sources[0].main = false; },
    'News se chhanta lekh, galat nishaan': (p) => { delete p.sources[0].main; p.sources[1].main = true; p.sources[0].url = p.sources[0].url.replace(/^https/, 'http'); },
  };
  for (const [name, change] of Object.entries(bad)) {
    const { status, err } = build(change);
    assert.equal(status, 1, `${name}: build nahi ruka`);
    assert.match(err, /mukhya srot/, `${name}: galat karan`);
  }
  const duplicate = build((_, records) => {
    const copy = records.find(p => p.id === alias);
    delete copy.mergedInto;
    copy.sources[0].url = copy.sources[0].url.replace(/_.*$/, '_other.pdf');
    copy.sameSourceOk = '  ';
  });
  assert.equal(duplicate.status, 1);
  assert.match(duplicate.err, /Duplicate Sansad question ANNEX\/189\/AS83/);
  const unexplained = build((_, records) => {
    delete records.find(p => p.id.startsWith('mule-khaata-')).sameSourceOk;
  });
  assert.equal(unexplained.status, 1);
  assert.match(unexplained.err, /Duplicate Sansad question ANNEX\/189\/AU943/);
  const ok = build((p) => { delete p.sources[0].main; });
  assert.equal(ok.status, 0, 'Bina nishaan build ruka');
  assert.deepEqual(cards(tmp).get(ok.id), [], 'Nishaan hatane par bhi taareekh dikhi');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`Source date PASS (${shown} dated, ${live.size - shown} undated news cards)`);

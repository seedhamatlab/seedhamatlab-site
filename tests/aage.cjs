const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tools = require('../tools.cjs');

// Apeksha data se banti hai: har lekh aur har shabd ka panna, asli sheershak, chune hue lekh, juda lekh, calculator aur kram.
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, 'data', file), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const plain = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const postURL = (id) => `/p/${encodeURIComponent(id)}/`;
const posts = new Map(read('posts.json').posts.filter(p => !p.mergedInto).map((post) => [postURL(post.id), post]));
const terms = new Map(fs.readdirSync(path.join(root, 'data')).filter((file) => /^terms(-\d+)?\.json$/.test(file))
  .sort((a, b) => (a === 'terms.json' ? -1 : b === 'terms.json' ? 1 : a.localeCompare(b, 'en', { numeric: true })))
  .flatMap((file) => read(file).terms || []).map((term) => [`/shabdkosh/${encodeURIComponent(term.id)}/`, term]));
const byName = new Map([...terms].flatMap(([link, term]) => [term.term, ...(term.aliases || [])].map((name) => [plain(name).toLowerCase(), link])));
const relatedLinks = (list, self) => [...new Set((list || []).map((r) => byName.get(plain(r.t).toLowerCase())).filter((link) => link && link !== self))];
const calculators = new Map(Object.keys(tools.related).map((id) => [`/tools/${id}/`, tools.specs[id]]));
const chosen = read('post-related.json');
const title = (link) => (posts.has(link) ? plain(posts.get(link).title) : terms.has(link) ? terms.get(link).term : calculators.has(link) ? `${calculators.get(link)[0]} Calculator` : '');
const meaning = (link) => (calculators.has(link) ? plain(calculators.get(link)[1]) : '');

let cards = 0;
let calculatorCards = 0;
for (const url of [...posts.keys(), ...terms.keys()]) {
  const html = fs.readFileSync(path.join(dist, decodeURIComponent(url), 'index.html'), 'utf8');
  const blocks = html.match(/<section class="nextread"[\s\S]*?<\/section>/g) || [];
  assert.equal(blocks.length, 1, `Expected one next-read block on ${url}`);
  const [cardHtml, moreHtml = ''] = blocks[0].split('<div class="nr-more">');
  const main = [...cardHtml.matchAll(/<a class="nr-main" href="([^"]+)"><small>[^<]+<\/small><b>([^<]*)<\/b>(?:<span>([^<]*)<\/span>)?<i>[^<]+<\/i><\/a>/g)];
  const small = [...cardHtml.matchAll(/<a href="([^"]+)"><small>[^<]+<\/small><b>([^<]*)<\/b><\/a>/g)];
  const more = [...moreHtml.matchAll(/<a href="([^"]+)">([^<]*)<\/a>/g)];
  const links = [...blocks[0].matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(main.length, 1, `Expected one main card on ${url}`);
  assert.ok(small.length <= 3, `More than three small cards on ${url}`);
  assert.equal(main.length + small.length + more.length, links.length, `Unexpected card markup on ${url}`);
  assert.equal(new Set(links).size, links.length, `Repeated link on ${url}`);
  assert.ok(!links.includes(url), `Link to its own page on ${url}`);
  for (const [, link, text] of [...main, ...small, ...more]) {
    assert.ok(title(link), `Unknown link ${link} on ${url}`);
    assert.equal(text, esc(title(link)), `Wrong title for ${link} on ${url}`);
    assert.ok(fs.existsSync(path.join(dist, decodeURIComponent(link), 'index.html')), `Broken link ${link} on ${url}`);
  }
  assert.equal(main[0][3] || '', esc(meaning(main[0][1])), `Unexpected text in main card on ${url}`);
  if (posts.has(url)) {
    const picks = chosen[posts.get(url).id];
    for (const id of picks || []) assert.ok(links.includes(postURL(id)), `Chosen article ${id} missing on ${url}`);
    // Kram: do jude lekh, phir do tak shabd (jude shabd apne kram me), khaali jagah par agle jude lekh; bache hue lekh "aur lekh" me.
    const articles = links.filter((link) => posts.has(link));
    if (picks) assert.deepEqual(articles, picks.map(postURL), `Articles are out of order on ${url}`);
    assert.equal(articles.length, Math.min(4, posts.size - 1), `Expected four articles on ${url}`);
    const cardLinks = links.slice(0, main.length + small.length);
    const words = cardLinks.filter((link) => terms.has(link));
    assert.deepEqual(cardLinks, [...articles.slice(0, 2), ...words, ...articles.slice(2, 4 - words.length)], `Cards are out of order on ${url}`);
    // Shabd: lekh ki apni soochi, phir lekh ke paath me pehle aaye shabd-link.
    const [from, to] = [html.indexOf('<div class="prose'), html.indexOf('id="src"')];
    assert.ok(from > 0 && to > from, `Article body not found on ${url}`);
    const prose = html.slice(from, to);
    const inBody = [...prose.matchAll(/href="(\/shabdkosh\/[^"/]+\/)"/g)].map((m) => m[1]).filter((link) => terms.has(link));
    assert.deepEqual(words, [...new Set([...relatedLinks(posts.get(url).related), ...inBody])].slice(0, 2), `Terms are out of order on ${url}`);
  } else {
    assert.equal(more.length, 0, `Extra links on ${url}`);
    const id = Object.keys(tools.related).find((key) => tools.related[key].includes(terms.get(url).id));
    assert.deepEqual(links.filter((link) => calculators.has(link)), id ? [`/tools/${id}/`] : [], `Wrong calculator card on ${url}`);
    // Kram: juda lekh (ho to), calculator (ho to), phir jude shabd apne kram me.
    const own = postURL(terms.get(url).article);
    const article = posts.has(own) ? [own] : [];
    assert.deepEqual(links, [...article, ...(id ? [`/tools/${id}/`] : []), ...relatedLinks(terms.get(url).related, url)].slice(0, 4), `Cards are out of order on ${url}`);
    calculatorCards += id ? 1 : 0;
  }
  assert.ok(!/undefined|\[\^\d+\]|\*\*/.test(blocks[0]), `Raw text in next-read block on ${url}`);
  assert.ok(html.indexOf('class="nextread"') < html.indexOf('class="selfcheck"'), `Next-read block is misplaced on ${url}`);
  assert.ok(!html.includes('>Also Read<'), `Old Also Read list on ${url}`);
  cards += main.length + small.length;
}
assert.ok(posts.size && terms.size && calculatorCards, 'Data missing');
console.log(`Next read PASS (${posts.size} articles, ${terms.size} terms, ${cards} cards, ${calculatorCards} calculator cards)`);

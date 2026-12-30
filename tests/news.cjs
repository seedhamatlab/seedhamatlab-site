// build.js ke /news/ markup jaan-boojh kar badle to ye namoona bhi saath badlo.
// Run from the repo root: node build.js && node tests/news.cjs
// Offline. Requires rsync, playwright-core and Chrome. Exit 0 only when both checks pass.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf8');

const normalize = value => value.replace(/\s+/g, ' ').trim();
const expectedMain = `
<main id="main" aria-labelledby="news-title">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">सीधा मतलब</a> <span aria-hidden="true">›</span> <span aria-current="page">News</span></nav>
  <h1 id="news-title">News</h1>
  <p class="standfirst">यहाँ सिर्फ़ वे लेख हैं जिनके आधिकारिक स्रोत जाँचे गए हैं। नई खबरें जाँच के बाद ही जुड़ती हैं।</p>
  <p class="news-empty">अभी यहाँ दिखाने लायक कोई सत्यापित खबर नहीं है। तब तक <a href="/shabdkosh/">शब्दकोश</a> में बैंकिंग और पैसों से जुड़े शब्द पढ़ें।</p>
</main>
`;
function newsMain(dir) {
  const html = read(dir, 'dist/news/index.html').replace(/<!--[\s\S]*?-->/g, '<!-- -->');
  const mains = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/gi) || [];
  assert.equal(mains.length, 1, 'Expected one news main');
  return mains[0];
}

async function checkRender(browser, dir, empty) {
  const dist = fs.realpathSync(path.join(dir, 'dist'));
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
    '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp' };
  const server = http.createServer((req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      const file = fs.realpathSync(path.join(dist, pathname, pathname.endsWith('/') ? 'index.html' : ''));
      if (file.startsWith(dist + path.sep) && fs.statSync(file).isFile()) {
        const body = fs.readFileSync(file);
        res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
        return res.end(body);
      }
    } catch {
      // Missing file or malformed request.
    }
    res.writeHead(404).end();
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const origin = `http://127.0.0.1:${server.address().port}`;
    const groups = empty ? [['.news-empty a', 1]] : [
      ['#news-list .news-source a', 79], ['#news-list .economy-card > a', 79], ['.crumbs a', 1],
    ];
    for (const [width, height] of [[320, 720], [390, 844], [768, 1024], [1280, 800], [1366, 900]]) {
      const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
      try {
        await page.context().route('**/*', route =>
          new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
        const response = await page.goto(origin + '/news/');
        assert.equal(response.status(), 200, 'Cannot load /news/');
        if (empty && width === 390) await checkSitemap(page, read(dir, 'dist/sitemap.xml'));
        const errors = await page.evaluate(async groups => {
          await document.fonts.ready;
          const failures = [];
          for (const [selector, count] of groups) {
            const links = document.querySelectorAll(selector);
            if (links.length !== count) failures.push(`${selector}: expected ${count}, got ${links.length}`);
            links.forEach((link, i) => {
              link.scrollIntoView({ block: 'center', inline: 'center' });
              const visible = link.checkVisibility({
                opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true,
              });
              let opacity = 1;
              for (let node = link; node; node = node.parentElement) {
                opacity *= Number(getComputedStyle(node).opacity);
              }
              const { display, visibility } = getComputedStyle(link);
              const { left, right, top, bottom, width, height } = link.getBoundingClientRect();
              const inside = left >= 0 && right <= document.documentElement.clientWidth &&
                top >= 0 && bottom <= innerHeight;
              const hit = document.elementFromPoint(left + width / 2, top + height / 2);
              if (!visible || !(opacity > 0) || display === 'none' || visibility !== 'visible' ||
                  !link.getClientRects().length || height < 44 || width <= 0 || !inside || !link.contains(hit)) {
                failures.push(`${selector} [${i}]: ${width}x${height} at (${left}, ${top}), ` +
                  `visible ${visible}, opacity ${opacity}, inside ${inside}, hit ${hit?.tagName}`);
              }
            });
          }
          const { scrollWidth } = document.documentElement;
          if (scrollWidth > innerWidth) failures.push(`scrollWidth ${scrollWidth} > ${innerWidth}`);
          return failures;
        }, groups);
        assert.ok(!errors.length, `${width}x${height}: ${errors.join('\n')}`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

async function checkSitemap(page, xml) {
  const entries = await page.evaluate(xml => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Invalid sitemap XML');
    if (doc.documentElement.localName !== 'urlset') throw new Error('Expected sitemap root urlset');
    return Array.from(doc.querySelectorAll('url'), (url, i) => {
      const locs = url.querySelectorAll('loc');
      if (locs.length !== 1) throw new Error(`Sitemap url [${i}]: expected one loc, got ${locs.length}`);
      const raw = locs[0].textContent;
      return { raw, loc: raw.trim(), lastmod: !!url.querySelector('lastmod') };
    }).filter(({ loc }) => {
      let parsed;
      try {
        parsed = new URL(loc);
      } catch {
        return false;
      }
      return ['http:', 'https:'].includes(parsed.protocol) &&
        ['seedhamatlab.com', 'www.seedhamatlab.com'].includes(parsed.hostname) &&
        ['/news/', '/news', '/news/index.html'].includes(parsed.pathname);
    });
  }, xml);
  assert.equal(entries.length, 1, 'Expected one /news/ sitemap entry');
  assert.equal(entries[0].raw, 'https://seedhamatlab.com/news/', 'Wrong /news/ sitemap URL');
  assert.equal(entries[0].lastmod, false, 'Expected no /news/ lastmod');
}

async function emptyNews(browser) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-news-'));
  try {
    execFileSync('rsync', ['-a', '--exclude=.git', '--exclude=dist', '--exclude=node_modules', root + '/', tmp]);
    const file = 'data/posts.json';
    const data = JSON.parse(read(tmp, file));
    let changed = 0;
    for (const post of data.posts) {
      for (const source of post.sources || []) {
        if (/^https:/i.test(source.url)) {
          source.url = source.url.replace(/^https:/i, 'http:');
          changed++;
        }
      }
    }
    assert.ok(changed, 'No HTTPS sources changed in fixture');
    fs.writeFileSync(path.join(tmp, file), JSON.stringify(data));
    execFileSync(process.execPath, ['build.js'], { cwd: tmp, stdio: 'pipe' });

    assert.equal(normalize(newsMain(tmp)), normalize(expectedMain), 'Empty news markup changed');

    await checkRender(browser, tmp, true);
    console.log(`  Temporary build OK, ${changed} sources changed, 0 cards, /news/ lastmod omitted`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function escapeHTML(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

async function sourceTarget(browser) {
  const main = newsMain(root);
  const opening = '<ul id="news-list" class="home-posts home-section">';
  const parts = main.split(opening);
  assert.equal(parts.length, 2, 'Expected exactly one news list');
  assert.equal(normalize(parts[0]), normalize(expectedMain.split('<p class="news-empty">')[0]),
    'Unexpected markup before news list');
  const list = parts[1].match(/^([\s\S]*)<\/ul>\s*<\/main>$/)?.[1];
  assert.ok(list, 'News list must end immediately before </main>');

  // Consume the entire list as flat cards. No unmatched </ul>, hidden wrappers,
  // nested anchors or extra elements can hide in the gaps or inside a card.
  const cards = list.match(/<li class="economy-card">[\s\S]*?<\/li>/g) || [];
  assert.equal(cards.length, 79, 'Expected 79 news cards');
  assert.equal(normalize(list), normalize(cards.join(' ')), 'Unexpected markup between cards');
  const cardShape = new RegExp([
    '^<li class="economy-card">',
    '<a href="([^"<>]+)"><strong>([^<]+)</strong></a>',
    '<time datetime="[^"<>]+">[^<]*</time>',
    '<span>[^<]*</span>',
    '<p>[^<]*</p>',
    '<p class="news-source">Sources: <a href="(https://[^"<>\\s]+)">([^<]+)</a></p>',
    '(?:<time class="news-issued" datetime="([^"<>]+)">Source Issued · [^<]+</time>)?',
    '<time datetime="[^"<>]+">[^<]*</time>',
    '</li>$',
  ].join('\\s*'));
  const raw = JSON.parse(read(root, 'data/posts.json'));
  const posts = (raw.posts || []).filter(p => p && p.id && p.title && !p.mergedInto);
  const byPath = new Map(posts.map(p => [`/p/${encodeURIComponent(p.id)}/`, p]));
  for (const card of cards) {
    const img = card.match(/^<li class="economy-card">(<img [^>]+>)/)?.[1] || '';
    const match = card.replace(img, '').match(cardShape);
    assert.ok(match, 'Expected a visible card with one HTTPS source link');
    const [, href, title, url, label, issued] = match;
    const post = byPath.get(href);
    assert.ok(post, `Unknown or repeated news post: ${href}`);
    byPath.delete(href);
    const entry = require('../data/home-photo-map.json').posts[post.id];
    if (entry) {
      const { w, h, sha256 } = require('../data/home-photos.json')[entry.key];
      const file = `${entry.key}-${sha256.slice(0, 8)}.webp`;
      assert.equal(img, `<img src="/home-photos/${file}" width="${w}" height="${h}" alt="${escapeHTML(entry.alt)}" loading="lazy" decoding="async">`, post.id);
    } else {
      assert.equal(img, '', post.id);
    }
    const source = post.sources[0];
    assert.equal(title, escapeHTML(post.title), `Wrong title for ${post.id}`);
    assert.ok(label.trim(), 'Empty source label');
    assert.equal(label, escapeHTML(source.label), `Wrong source label for ${post.id}`);
    assert.equal(url, escapeHTML(source.url), `Wrong source for ${post.id}`);
    assert.equal(issued, source.main ? source.issued : undefined, `Wrong source date for ${post.id}`);
  }
  await checkRender(browser, root, false);
  console.log('  79 cards and source links OK at all viewports');
}

async function run() {
  const tools = process.env.SM_TEST_TOOLS || path.join(os.homedir(), 'sm-test-tools');
  const { chromium } = require(path.join(tools, 'node_modules', 'playwright-core'));
  const executablePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    for (const [id, check] of [['NEWS1-05', emptyNews], ['NEWS1-06', sourceTarget]]) {
      try {
        await check(browser);
        console.log(id, 'PASS');
      } catch (error) {
        console.error(id, 'FAIL', error.message);
        process.exitCode = 1;
      }
    }
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error('News browser FAIL (check SM_TEST_TOOLS and CHROME_PATH):', error.message);
  process.exitCode = 1;
});

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { json, repo } from './workspace.mjs';
import { checkPublicDirectory } from './project.mjs';

const base = join(repo, 'apps/web');
const dist = join(base, 'dist');
checkPublicDirectory(dist, 'Publikit website');
const inventory = new Set(readdirSync(dist, { recursive: true }).map(file => '/' + file.split(sep).join('/')));
const notices = readFileSync(join(dist, 'third-party-notices.txt'), 'utf8');
for (const credit of ['shadcn', 'Bilal Abdullah', 'Lucide Icons', 'Cole Bemis', 'SIL Open Font License',
  'Meta Platforms', 'huozhi', 'CC BY 4.0', 'Apache License']) {
  assert(notices.includes(credit), 'Missing website attribution for ' + credit);
}
const pages = json(join(dist, 'sitemap.json'));
const paths = new Set(pages);
assert.equal(paths.size, pages.length);
const anchors = new Map();
for (const path of pages) {
  assert(/^\/(?:sitemap\/|(?:tr\/|ar\/)?(?:(?:docs|examples)\/.*)?)$/.test(path), 'Unexpected site path ' + path);
}
const links = [];
const origin = 'https://publikit.dev';
assert.equal(readFileSync(join(dist, 'sitemap.xml'), 'utf8'), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map(page => `<url><loc>${origin}${page}</loc></url>`),
  '</urlset>', '',
].join('\n'), 'The XML sitemap must contain every public page once');
assert.equal(readFileSync(join(dist, 'robots.txt'), 'utf8'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
const routeFile = path => path.endsWith('/') ? path + 'index.html' : path;
const index = json(join(dist, 'search.json'));
const { packages, demos, sources } = json(join(base, '.catalog/data.json'));
assert.deepEqual(index.map(row => row.id), demos.map(row => row.id));
for (const row of index) {
  assert(row.summaries?.ar && row.summaries.tr, 'Missing translations for ' + row.id);
}
const fileName = path => join(dist, routeFile(path).slice(1));

const documents = new Map(demos.map(demo => ['/docs/' + demo.id + '/', demo.examples]));
for (const page of [...pages, '/404.html']) {
  const expected = documents.get(page.replace(/^\/(tr|ar)\//, '/'));
  const stories = [];
  const exampleLinks = [];
  const file = fileName(page);
  const ids = new Set();
  anchors.set(page, ids);
  let h1 = 0;
  const html = readFileSync(file, 'utf8');
  const meta = new Set();
  const canonical = [];
  const collect = key => ({ element(el) { const value = el.getAttribute(key);
    if (el.tagName === 'img' && value.startsWith('data:image/')) return;
    links.push([page, value]); } });
  const rewriter = new HTMLRewriter()
    .on('h1', { element() { h1++; } })
    .on('section.doc-story[data-example]', { element(el) { stories.push(el.getAttribute('id')); } })
    .on('.doc-story[data-example] h2 a', { element(el) { exampleLinks.push(el.getAttribute('href')); } })
    .on('a[href]', collect('href')).on('link[href]', collect('href'))
    .on('link[rel="canonical"]', { element(el) { canonical.push(el.getAttribute('href')); } })
    .on('script[src]', collect('src')).on('img[src]', collect('src'))
    .on('meta', { element(el) {
      const name = el.getAttribute('name') || el.getAttribute('property');
      if (el.getAttribute('content')) meta.add(name);
      if (name === 'og:url') assert.equal(el.getAttribute('content'), origin + page);
      if (name === 'og:image') {
        const image = el.getAttribute('content');
        assert.equal(new URL(image).origin, origin);
        links.push([page, image]);
      }
    } })
    .on('[id]', { element(el) {
      const id = el.getAttribute('id');
      assert(!ids.has(id), page + ' duplicate #' + id);
      ids.add(id);
    } });
  await rewriter.transform(new Response(html)).arrayBuffer();
  assert.equal(h1, 1, page + ' heading');
  if (expected) {
    assert.deepEqual(stories, expected.map(row => row.id), page + ' example sections in catalog order');
    assert.deepEqual(exampleLinks, expected.map(row => '#' + row.id), page + ' example links');
  }
  if (page !== '/404.html') {
    assert.deepEqual(canonical, [origin + page]);
    for (const key of ['description','og:title','og:image','og:description','og:url']) assert(meta.has(key), page + ' ' + key);
  }
}

for (const file of inventory) {
  if (file.endsWith('/index.html') && file !== '/frame/index.html')
    assert(paths.has(file.slice(0, -10)), file + ' missing from sitemap');
}

for (const locale of ['/', '/tr/', '/ar/']) {
  for (const pkg of packages) {
    for (const row of [...pkg.components, ...pkg.examples]) {
      for (const url of Object.values(row.links)) links.push([locale, locale + url.slice(1)]);
    }
  }
}
const stories = new Map(demos.map(demo => [demo.id, new Set(demo.examples.map(row => row.story))]));
for (const [source, ref] of links) {
  const target = new URL(ref.replaceAll('&amp;', '&'), origin + source);
  assert.equal(target.origin, origin, source + ' unexpected origin ' + ref);
  assert(inventory.has(routeFile(target.pathname)), source + ' broken target ' + ref);
  if (target.pathname === '/frame/') {
    const id = target.searchParams.get('demo');
    const story = target.searchParams.get('story');
    assert(story ? stories.get(id)?.has(story) : ['agent','generate','journal'].includes(id), source + ' unknown frame ' + ref);
    assert.match(target.hash, /^#theme=(light|dark)&dir=(ltr|rtl)&locale=(en|tr|ar)$/);
  } else if (target.hash) assert(anchors.get(target.pathname)?.has(decodeURIComponent(target.hash.slice(1))), source + ' missing anchor ' + ref);
}
for (const [id, files] of Object.entries(sources)) {
  assert.deepEqual(json(fileName('/source/' + id + '.json')), files, 'Source mismatch ' + id);
}
console.log('Verified', paths.size, 'pages,', links.length, 'site and CLI links,', Object.keys(sources).length, 'source bundles.');

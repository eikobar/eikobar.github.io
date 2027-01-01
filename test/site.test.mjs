import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSite } from '../scripts/check.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(ROOT, 'dist');
const PAGES = [
  'index.html',
  'docs/index.html',
  'examples/index.html',
  'roadmap/index.html',
  '404.html',
];

function read(rel) {
  return readFileSync(join(DIST, rel), 'utf8');
}

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full));
    } else {
      files.push(full);
    }
  }
  return files;
}

function build() {
  execFileSync(process.execPath, [join(ROOT, 'scripts', 'build.mjs')], {
    cwd: ROOT,
    stdio: 'pipe',
  });
}

before(() => {
  build();
});

describe('eikobar site build', () => {
  test('builds the expected pages, assets and public files', () => {
    for (const page of PAGES) {
      assert.ok(existsSync(join(DIST, page)), `${page} missing from dist/`);
    }
    for (const asset of [
      'assets/brand.css',
      'assets/theme.js',
      'favicon.svg',
      'CNAME',
      'robots.txt',
      'sitemap.xml',
      'examples/code128-hello.svg',
      'examples/ean13-5901234123457.svg',
      'examples/upca-036000291452.svg',
      'examples/code39-eikobar.svg',
      'examples/label-sheet.svg',
    ]) {
      assert.ok(existsSync(join(DIST, asset)), `${asset} missing from dist/`);
    }
  });

  test('every page carries the required structure and branding', () => {
    for (const page of PAGES) {
      const html = read(page);
      assert.match(html, /<title>[^<]+<\/title>/, `${page}: title`);
      assert.match(html, /<meta name="description" content="[^"]+" \/>/, `${page}: description`);
      assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1" \/>/, `${page}: viewport`);
      assert.match(html, /<html lang="en">/, `${page}: lang`);
      assert.match(html, /<main id="main">/, `${page}: main`);
      assert.match(html, /class="skip-link"/, `${page}: skip link`);
      assert.match(html, /href="\/assets\/brand\.css"/, `${page}: stylesheet`);
      assert.match(html, /<script src="\/assets\/theme\.js" defer><\/script>/, `${page}: theme script`);
      assert.match(html, /<header class="site-nav">/, `${page}: nav`);
      assert.match(html, /<footer class="site-footer">/, `${page}: footer`);
      assert.ok(html.includes('BSD-2-Clause'), `${page}: code license mention`);
      assert.ok(html.includes('CC BY 4.0'), `${page}: content license mention`);
      assert.ok(!html.includes('{{'), `${page}: unresolved placeholder`);
      for (const org of ['eikogram', 'eikopixel', 'eikomatrix', 'claricle']) {
        assert.ok(
          html.includes(`https://github.com/${org}`),
          `${page}: footer link to ${org}`,
        );
      }
    }
    for (const page of PAGES.filter((name) => name !== '404.html')) {
      assert.match(
        read(page),
        /<link rel="canonical" href="https:\/\/www\.eikobar\.org\//,
        `${page}: canonical`,
      );
    }
    assert.match(read('404.html'), /<meta name="robots" content="noindex" \/>/);
    assert.ok(read('404.html').includes('not in the symbol set'));
  });

  test('the active navigation link marks the current page', () => {
    assert.ok(read('index.html').includes('class="nav-link active" aria-current="page" data-nav="home"'));
    assert.ok(read('docs/index.html').includes('class="nav-link active" aria-current="page" data-nav="docs"'));
    assert.ok(read('examples/index.html').includes('class="nav-link active" aria-current="page" data-nav="examples"'));
    assert.ok(read('roadmap/index.html').includes('class="nav-link active" aria-current="page" data-nav="roadmap"'));
  });

  test('internal links, anchors, ids and page structure pass the site check', () => {
    assert.deepEqual(checkSite(), []);
  });

  test('the home page links to the sibling families', () => {
    const html = read('index.html');
    for (const url of [
      'https://www.eikogram.org/',
      'https://www.eikopixel.org/',
      'https://www.eikomatrix.org/',
      'https://github.com/claricle',
      'https://github.com/eikobar/eikobar',
    ]) {
      assert.ok(html.includes(`href="${url}"`), `home page link ${url}`);
    }
    assert.ok(html.includes('Code128::encode("HELLO")'), 'home page Code 128 snippet');
    assert.ok(html.includes('ToBars'), 'home page names ToBars');
    assert.ok(html.includes('FromBars'), 'home page names FromBars');
  });

  test('examples page carries code samples for all four symbologies', () => {
    const html = read('examples/index.html');
    for (const marker of [
      'Code128::encode',
      'Ean13::encode',
      'UpcA::encode',
      'Code39::encode',
      'FromBars',
      'document_to_svg',
      'to_drawing',
      '/examples/code128-hello.svg',
      '/examples/ean13-5901234123457.svg',
      '/examples/upca-036000291452.svg',
      '/examples/code39-eikobar.svg',
      '/examples/label-sheet.svg',
    ]) {
      assert.ok(html.includes(marker), `examples page: ${marker}`);
    }
  });

  test('docs describe the model, projections, symbologies and diagnostics', () => {
    const html = read('docs/index.html');
    for (const marker of [
      'Bars',
      'ToBars',
      'FromBars',
      'LossReport',
      'QuietZone',
      'Modulo103',
      'Modulo10',
      'Code 128',
      'EAN-13',
      'UPC-A',
      'Code 39',
      'ISO/IEC 15417',
      'ISO/IEC 15420',
      'ISO/IEC 16388',
      'GS1',
      'invalid-length',
      'checksum',
      'BarDocument',
      'eikogram',
      'serde',
      '1.73',
      'document_to_svg',
      'PDF417',
    ]) {
      assert.ok(html.includes(marker), `docs page: ${marker}`);
    }
  });

  test('roadmap marks PDF417 and the remaining work as not implemented', () => {
    const html = read('roadmap/index.html');
    assert.ok(html.includes('PDF417'));
    assert.ok(html.includes('Not implemented'));
    assert.ok(html.includes('not implemented'));
    assert.ok(html.includes('FNC1'));
    assert.ok(html.includes('modulo-43'));
    assert.ok(html.includes('crates.io'));
  });
});

describe('eikobar example symbols', () => {
  const symbols = [
    ['examples/code128-hello.svg', '0 0 110 40', 'Code 128 bar code'],
    ['examples/ean13-5901234123457.svg', '0 0 113 40', 'EAN-13 bar code'],
    ['examples/upca-036000291452.svg', '0 0 113 40', 'UPC-A bar code'],
    ['examples/code39-eikobar.svg', '0 0 163 40', 'Code 39 bar code'],
  ];

  test('each symbol SVG is a well-formed projection with the expected extent', () => {
    for (const [file, viewBox, label] of symbols) {
      const svg = read(file);
      assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'), `${file}: svg root`);
      assert.ok(svg.endsWith('</svg>\n'), `${file}: closing tag`);
      assert.ok(svg.includes(`viewBox="${viewBox}"`), `${file}: viewBox`);
      assert.ok(svg.includes(`aria-label="${label}"`), `${file}: aria-label`);
      assert.ok(svg.includes('shape-rendering="crispEdges"'), `${file}: crisp edges`);
      assert.ok(!svg.includes('<script'), `${file}: no scripts`);
      assert.ok((svg.match(/<rect x=/g) ?? []).length > 0, `${file}: dark bar rects`);
      assert.ok((svg.match(/fill="#000000"/g) ?? []).length > 0, `${file}: dark ink`);
    }
  });

  test('symbol extents match the crate reference vectors', () => {
    // The quiet zone is applied around the module row: Code 128 HELLO is
    // 90 modules + 10/10; EAN-13 and UPC-A are 95 + 11/7 and 95 + 9/9; Code
    // 39 EIKOBAR is 16*7+31 = 143 modules + 10/10.
    const rectCounts = {};
    for (const [file] of symbols) {
      const svg = read(file);
      rectCounts[file] = (svg.match(/<rect x=/g) ?? []).length;
    }
    // The first dark rect begins after the left quiet zone.
    assert.ok(read('examples/code128-hello.svg').includes('<rect x="10" y="0"'));
    assert.ok(read('examples/ean13-5901234123457.svg').includes('<rect x="11" y="0"'));
    assert.ok(read('examples/upca-036000291452.svg').includes('<rect x="9" y="0"'));
    assert.ok(read('examples/code39-eikobar.svg').includes('<rect x="10" y="0"'));
    // Every rect is a bar: a barcode's elements are bars and spaces.
    for (const count of Object.values(rectCounts)) {
      assert.ok(count >= 4, 'a rendered symbol has dark bar rectangles');
    }
  });

  test('the label sheet carries the title and all four captions', () => {
    const svg = read('examples/label-sheet.svg');
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.endsWith('</svg>\n'));
    assert.ok(svg.includes('aria-label="bar code label sheet"'));
    assert.ok(svg.includes('>Eikobar label sheet</text>'));
    for (const caption of ['(HELLO)', '(5901234123457)', '(036000291452)', '(EIKOBAR)']) {
      assert.ok(svg.includes(`>${caption}</text>`), `label sheet: ${caption}`);
    }
  });
});

describe('eikobar site hygiene', () => {
  test('the site has no external runtime dependencies', () => {
    for (const page of PAGES) {
      const html = read(page);
      assert.ok(!/<script[^>]+src="https?:/.test(html), `${page}: no external scripts`);
      assert.ok(
        !/<link[^>]*rel="stylesheet"[^>]*href="https?:/.test(html),
        `${page}: no external stylesheets`,
      );
    }
    const html = read('index.html');
    assert.ok(!/<img[^>]+src="https?:/.test(html), 'no external images');
  });

  test('the stylesheet defines the brand tokens and the dark theme', () => {
    const css = read('assets/brand.css');
    for (const token of [
      '--color-ink-brand',
      '--color-fmt-code128',
      '--color-fmt-ean13',
      '--color-fmt-upca',
      '--color-fmt-code39',
      'prefers-color-scheme: dark',
      '[data-theme="dark"]',
    ]) {
      assert.ok(css.includes(token), `brand.css: ${token}`);
    }
    const js = read('assets/theme.js');
    assert.ok(js.includes('eikobar-theme'));
    assert.ok(read('index.html').includes("localStorage.getItem('eikobar-theme')"));
  });

  test('CNAME, robots.txt and sitemap.xml describe the custom domain', () => {
    assert.equal(read('CNAME').trim(), 'www.eikobar.org');
    const robots = read('robots.txt');
    assert.ok(robots.includes('Sitemap: https://www.eikobar.org/sitemap.xml'));
    const sitemap = read('sitemap.xml');
    for (const url of [
      'https://www.eikobar.org/',
      'https://www.eikobar.org/docs/',
      'https://www.eikobar.org/examples/',
      'https://www.eikobar.org/roadmap/',
    ]) {
      assert.ok(sitemap.includes(`<loc>${url}</loc>`), `sitemap: ${url}`);
    }
    assert.ok(!sitemap.includes('404'), 'sitemap: 404 is not indexed');
  });

  test('the build is deterministic', () => {
    const snapshot = new Map();
    for (const file of walk(DIST)) {
      snapshot.set(relative(DIST, file), readFileSync(file).toString('base64'));
    }
    build();
    for (const file of walk(DIST)) {
      const rel = relative(DIST, file);
      assert.equal(
        readFileSync(file).toString('base64'),
        snapshot.get(rel),
        `${rel} changed between identical builds`,
      );
    }
    assert.equal(walk(DIST).length, snapshot.size);
  });
});

#!/usr/bin/env node
// Builds the eikobar static site into dist/ with no dependencies.
//
// Source layout:
//   src/layout.html        shared HTML skeleton with {{placeholders}}
//   src/partials/*.html    nav and footer fragments
//   src/pages/**/*.html    page bodies with a leading front-matter comment
//   src/assets/**          copied to dist/assets/
//   public/**              copied to dist/ (CNAME, favicon.svg, robots.txt,
//                          examples/*.svg)

import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SRC = join(ROOT, 'src');
const PUBLIC = join(ROOT, 'public');
const DIST = join(ROOT, 'dist');
const SITE = 'https://www.eikobar.org';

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

function parseFrontMatter(source, file) {
  const match = source.match(/^<!--\s*\n([\s\S]*?)\n-->\s*\n?/);
  if (!match) {
    throw new Error(`${file}: missing front matter`);
  }
  const meta = {};
  for (const line of match[1].split('\n')) {
    const pair = line.match(/^([a-zA-Z-]+):\s*(.*)$/);
    if (!pair) {
      throw new Error(`${file}: unexpected front-matter line: ${line}`);
    }
    meta[pair[1]] = pair[2].trim();
  }
  if (!meta.title) {
    throw new Error(`${file}: front matter needs a title`);
  }
  if (!meta.description) {
    throw new Error(`${file}: front matter needs a description`);
  }
  return { meta, body: source.slice(match[0].length) };
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll('"', '&quot;');
}

// The URL path a built page answers at: index.html -> '/', docs/index.html ->
// '/docs/', 404.html -> '/404.html'.
function urlPathFor(outputPath) {
  if (outputPath === 'index.html') {
    return '/';
  }
  if (outputPath.endsWith('/index.html')) {
    return '/' + outputPath.slice(0, -'index.html'.length);
  }
  return '/' + outputPath;
}

function build() {
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });

  const layout = readFileSync(join(SRC, 'layout.html'), 'utf8');
  const nav = readFileSync(join(SRC, 'partials', 'nav.html'), 'utf8');
  const footer = readFileSync(join(SRC, 'partials', 'footer.html'), 'utf8');
  const year = String(new Date().getFullYear());

  const pagesDir = join(SRC, 'pages');
  const pages = walk(pagesDir).filter((file) => file.endsWith('.html'));
  const sitemapUrls = [];
  const built = [];

  for (const file of pages) {
    const rel = relative(pagesDir, file).split(sep).join('/');
    const { meta, body } = parseFrontMatter(readFileSync(file, 'utf8'), rel);
    const urlPath = urlPathFor(rel);
    const indexed = meta.noindex !== 'true' && meta.canonical !== 'none';
    const canonical = indexed
      ? `<link rel="canonical" href="${SITE}${urlPath}" />\n    `
      : '';
    const ogUrl = indexed
      ? `<meta property="og:url" content="${SITE}${urlPath}" />\n    `
      : '';
    const robots =
      meta.noindex === 'true'
        ? '<meta name="robots" content="noindex" />\n    '
        : '';

    let navHtml = nav;
    if (meta.nav && meta.nav !== 'none') {
      const active = `class="nav-link" data-nav="${meta.nav}"`;
      if (!navHtml.includes(active)) {
        throw new Error(`${rel}: no nav link for data-nav="${meta.nav}"`);
      }
      navHtml = navHtml.replace(
        active,
        `class="nav-link active" aria-current="page" data-nav="${meta.nav}"`,
      );
    }

    const html = layout
      .replaceAll('{{title}}', escapeHtml(meta.title))
      .replaceAll('{{description}}', escapeAttr(meta.description))
      .replace('{{canonical}}', canonical)
      .replace('{{robots}}', robots)
      .replace('{{og_url}}', ogUrl)
      .replace('{{nav}}', navHtml.trimEnd())
      .replace('{{footer}}', footer.replaceAll('{{year}}', year).trimEnd())
      .replace('{{content}}', body.trimEnd());

    if (html.includes('{{')) {
      throw new Error(`${rel}: unresolved template placeholder in output`);
    }

    const out = join(DIST, rel);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, html);
    built.push(rel);
    if (indexed) {
      sitemapUrls.push(SITE + urlPath);
    }
  }

  const sitemap =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    sitemapUrls.map((url) => `  <url><loc>${url}</loc></url>`).join('\n') +
    '\n</urlset>\n';
  writeFileSync(join(DIST, 'sitemap.xml'), sitemap);

  cpSync(join(SRC, 'assets'), join(DIST, 'assets'), { recursive: true });
  for (const entry of readdirSync(PUBLIC).sort()) {
    cpSync(join(PUBLIC, entry), join(DIST, entry), { recursive: true });
  }

  console.log(`built ${built.length} pages + sitemap.xml + assets + public into dist/`);
  for (const rel of built) {
    console.log(`  ${rel}`);
  }
}

build();

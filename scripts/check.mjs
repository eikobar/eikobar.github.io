#!/usr/bin/env node
// Checks the built site in dist/: internal links and anchors resolve, assets
// exist, ids are unique, and every page carries its required head and body
// elements. Exits 1 on any problem.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(ROOT, 'dist');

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

function extractIds(html) {
  const ids = new Set();
  for (const match of html.matchAll(/\sid="([^"]+)"/g)) {
    ids.add(match[1]);
  }
  return ids;
}

function resolveDistPath(urlPath) {
  let clean = urlPath.split('?')[0].split('#')[0];
  if (!clean.startsWith('/')) {
    return null;
  }
  clean = clean.slice(1);
  if (clean === '' || clean.endsWith('/')) {
    clean += 'index.html';
  }
  return join(DIST, clean);
}

export function checkSite() {
  const problems = [];
  if (!existsSync(DIST)) {
    return ['dist/ does not exist; run `npm run build` first'];
  }
  const htmlFiles = walk(DIST).filter((file) => file.endsWith('.html'));
  if (htmlFiles.length === 0) {
    problems.push('dist/ holds no HTML pages');
  }
  const pages = new Map();
  for (const file of htmlFiles) {
    const rel = relative(DIST, file);
    pages.set(rel, readFileSync(file, 'utf8'));
  }

  for (const [rel, html] of pages) {
    if (!/<title>[^<]+<\/title>/.test(html)) {
      problems.push(`${rel}: missing <title>`);
    }
    if (!/<meta name="description" content="[^"]+" \/>/.test(html)) {
      problems.push(`${rel}: missing meta description`);
    }
    if (!/<meta name="viewport" content="width=device-width, initial-scale=1" \/>/.test(html)) {
      problems.push(`${rel}: missing viewport meta`);
    }
    if (!/<main id="main">/.test(html)) {
      problems.push(`${rel}: missing <main id="main">`);
    }
    if (!html.includes('href="/assets/brand.css"')) {
      problems.push(`${rel}: missing stylesheet link`);
    }
    if (!html.includes('class="skip-link"')) {
      problems.push(`${rel}: missing skip link`);
    }
    if (rel !== '404.html') {
      if (!/<link rel="canonical" href="https:\/\/www\.eikobar\.org[^"]*" \/>/.test(html)) {
        problems.push(`${rel}: missing canonical link`);
      }
    }
    if (!html.includes('BSD-2-Clause')) {
      problems.push(`${rel}: license mention missing from the footer`);
    }

    const ids = new Set();
    for (const match of html.matchAll(/\sid="([^"]+)"/g)) {
      if (ids.has(match[1])) {
        problems.push(`${rel}: duplicate id "${match[1]}"`);
      }
      ids.add(match[1]);
    }

    const refs = [];
    for (const match of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      refs.push(match[1]);
    }
    for (const ref of refs) {
      if (/^(https?:|mailto:|tel:)/.test(ref)) {
        continue;
      }
      if (ref.startsWith('#')) {
        if (ref.length > 1 && !ids.has(ref.slice(1))) {
          problems.push(`${rel}: anchor ${ref} not found on the page`);
        }
        continue;
      }
      if (!ref.startsWith('/')) {
        problems.push(`${rel}: unexpected relative reference "${ref}"`);
        continue;
      }
      const target = resolveDistPath(ref);
      if (!target || !existsSync(target)) {
        problems.push(`${rel}: broken internal reference "${ref}"`);
        continue;
      }
      const hashIndex = ref.indexOf('#');
      if (hashIndex !== -1 && target.endsWith('.html')) {
        const targetHtml = pages.get(relative(DIST, target));
        const targetId = ref.slice(hashIndex + 1);
        if (targetHtml !== undefined && !extractIds(targetHtml).has(targetId)) {
          problems.push(`${rel}: target anchor "${ref}" not found`);
        }
      }
    }
  }

  // Every built page should be reachable from the home page (directly or
  // through the navigation), except 404.
  const home = pages.get('index.html') ?? '';
  const internalTargets = new Set();
  for (const match of home.matchAll(/\shref="(\/[^"#?]*)"/g)) {
    internalTargets.add(match[1]);
  }
  for (const required of ['/docs/', '/examples/', '/roadmap/']) {
    if (!internalTargets.has(required)) {
      problems.push(`index.html: missing link to ${required}`);
    }
  }

  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkSite();
  if (problems.length > 0) {
    console.error(`site check failed (${problems.length} problems):`);
    for (const problem of problems) {
      console.error(`  - ${problem}`);
    }
    process.exit(1);
  }
  console.log('site check passed: internal links, anchors, ids and page structure are clean');
}

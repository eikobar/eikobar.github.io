#!/usr/bin/env node
// Minimal static server for `npm run dev` / `npm run preview` (no
// dependencies). Serves dist/ on http://localhost:4321 by default.

import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT ?? 4321);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', `http://localhost:${PORT}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }
  let relativePath = normalize(pathname).replace(/^([/\\])+/, '');
  if (relativePath.startsWith('..')) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  let filePath = join(DIST, relativePath);
  if (pathname.endsWith('/')) {
    filePath = join(filePath, 'index.html');
  }
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    const fallback = join(DIST, '404.html');
    response.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    response.end(existsSync(fallback) ? readFileSync(fallback) : 'Not found');
    return;
  }
  response.writeHead(200, {
    'content-type': TYPES[extname(filePath)] ?? 'application/octet-stream',
  });
  response.end(readFileSync(filePath));
});

server.listen(PORT, () => {
  console.log(`eikobar site preview: http://localhost:${PORT} (serving dist/)`);
});

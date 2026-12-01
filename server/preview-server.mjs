import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { loadEnvFiles } from './env.mjs';
import { createReviewApiHandler } from './review-api.mjs';

loadEnvFiles();

const port = Number(process.env.PREVIEW_PORT || 3000);
const outDir = path.resolve(process.cwd(), 'out');
const handleGenerateReview = createReviewApiHandler();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function resolveStaticFile(pathname) {
  if (!pathname.startsWith('/reviews')) return null;

  const relativePath = pathname.slice('/reviews'.length) || '/';
  const safePath = path.normalize(relativePath).replace(/^(\.\.[/\\])+/, '');
  let candidate = path.join(outDir, safePath);

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html');
  }

  if (!candidate.startsWith(outDir) || !fs.existsSync(candidate)) {
    return null;
  }
  return candidate;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);

  if (url.pathname === '/api/reviews/generate') {
    await handleGenerateReview(req, res);
    return;
  }

  if (url.pathname === '/reviews') {
    res.writeHead(301, { Location: '/reviews/' });
    res.end();
    return;
  }

  const filePath = resolveStaticFile(url.pathname);
  if (filePath) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${port}/reviews/`);
});

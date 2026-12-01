import http from 'node:http';
import { loadEnvFiles } from './env.mjs';
import { createReviewApiHandler } from './review-api.mjs';

loadEnvFiles();

const port = Number(process.env.LOCAL_API_PORT || 3001);
const handleGenerateReview = createReviewApiHandler();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
  if (url.pathname === '/api/reviews/generate') {
    await handleGenerateReview(req, res);
    return;
  }

  res.writeHead(404, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Local review API listening on http://127.0.0.1:${port}`);
});

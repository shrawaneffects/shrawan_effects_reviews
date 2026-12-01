import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ALLOWED_SERVICES,
  createRateLimiter,
  createReviewApiHandler,
} from '../server/review-api.mjs';

function createMockReq({ method = 'POST', body = '', ip = '127.0.0.1' } = {}) {
  const emitter = new EventEmitter();
  emitter.method = method;
  emitter.headers = {};
  emitter.socket = { remoteAddress: ip };
  emitter.destroy = () => {};

  process.nextTick(() => {
    if (body) {
      emitter.emit('data', Buffer.from(body, 'utf8'));
    }
    emitter.emit('end');
  });

  return emitter;
}

function createMockRes() {
  let statusCode = 200;
  let headers = {};
  let rawBody = '';

  return {
    writeHead(status, hdrs) {
      statusCode = status;
      headers = hdrs;
    },
    end(chunk = '') {
      rawBody += chunk;
    },
    get result() {
      return {
        status: statusCode,
        headers,
        body: rawBody ? JSON.parse(rawBody) : null,
      };
    },
  };
}

test('service catalog stays synchronized across frontend, Node API, and Laravel catalog', () => {
  assert.equal(ALLOWED_SERVICES.length, 17);

  const tsContent = fs.readFileSync(
    path.resolve(process.cwd(), 'src/config/services.ts'),
    'utf8'
  );
  const phpContent = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'laravel-module/app/Services/ReviewGenerator/ReviewServiceCatalog.php'
    ),
    'utf8'
  );

  for (const service of ALLOWED_SERVICES) {
    assert.ok(
      tsContent.includes(`'${service}'`),
      `Missing service in src/config/services.ts: ${service}`
    );
    assert.ok(
      phpContent.includes(`'${service}'`),
      `Missing service in ReviewServiceCatalog.php: ${service}`
    );
  }
});

test('rejects non-POST methods with 405', async () => {
  const handler = createReviewApiHandler();
  const req = createMockReq({ method: 'GET' });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.result.status, 405);
  assert.equal(res.result.headers.Allow, 'POST');
  assert.equal(res.result.headers['X-Robots-Tag'], 'noindex, nofollow');
});

test('rejects invalid JSON with 400', async () => {
  const handler = createReviewApiHandler();
  const req = createMockReq({ body: '{bad-json' });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.result.status, 400);
});

test('rejects unknown service with 422', async () => {
  const handler = createReviewApiHandler();
  const req = createMockReq({
    body: JSON.stringify({ service: 'Unknown Service', locale: 'en' }),
  });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.result.status, 422);
});

test('returns 503 without fake review when OPENAI_API_KEY is missing', async () => {
  const handler = createReviewApiHandler({
    getConfig: () => ({
      apiKey: '',
      model: 'gpt-4o-mini',
      baseUrl: 'https://api.openai.com/v1',
    }),
  });
  const req = createMockReq({
    body: JSON.stringify({ service: 'Laravel Development', locale: 'en' }),
  });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.result.status, 503);
  assert.match(res.result.body.error, /temporarily unavailable/);
  assert.equal(res.result.body.review, undefined);
});

test('calls OpenAI API and returns sanitized draft with security headers', async () => {
  let capturedAuth = '';
  let capturedBody = null;

  const handler = createReviewApiHandler({
    getConfig: () => ({
      apiKey: 'sk-test-secret-do-not-leak',
      model: 'gpt-4o-mini',
      baseUrl: 'https://api.openai.com/v1',
    }),
    fetchImpl: async (_url, init) => {
      capturedAuth = init.headers.Authorization;
      capturedBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            choices: [
              {
                message: {
                  content:
                    '"I worked with Shrawan Effects for Next.js Development. [Share your honest thoughts on communication and the final result here.]"',
                },
              },
            ],
          };
        },
      };
    },
  });

  const req = createMockReq({
    body: JSON.stringify({ service: 'Next.js Development', locale: 'en' }),
  });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(capturedAuth, 'Bearer sk-test-secret-do-not-leak');
  assert.equal(capturedBody.model, 'gpt-4o-mini');
  assert.equal(res.result.status, 200);
  assert.equal(res.result.headers['Cache-Control'], 'no-store');
  assert.equal(res.result.headers['X-Robots-Tag'], 'noindex, nofollow');
  assert.equal(res.result.body.service, 'Next.js Development');
  assert.ok(!res.result.body.review.startsWith('"'));
  assert.ok(!JSON.stringify(res.result.body).includes('sk-test-secret'));
});

test('handles OpenAI 401 without exposing API key', async () => {
  const handler = createReviewApiHandler({
    getConfig: () => ({
      apiKey: 'sk-bad-secret-value',
      model: 'gpt-4o-mini',
      baseUrl: 'https://api.openai.com/v1',
    }),
    fetchImpl: async () => ({
      ok: false,
      status: 401,
      async json() {
        return { error: { message: 'Incorrect API key provided: sk-bad-secret-value' } };
      },
    }),
  });

  const req = createMockReq({
    body: JSON.stringify({ service: 'SEO', locale: 'en' }),
  });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.result.status, 503);
  assert.ok(!JSON.stringify(res.result.body).includes('sk-bad-secret-value'));
});

test('maps OpenAI insufficient_quota 429 to clean 503 without billing details', async () => {
  const handler = createReviewApiHandler({
    getConfig: () => ({
      apiKey: 'sk-test-123',
      model: 'gpt-4o-mini',
      baseUrl: 'https://api.openai.com/v1',
    }),
    fetchImpl: async () => ({
      ok: false,
      status: 429,
      async json() {
        return {
          error: {
            message: 'You have no credits remaining.',
            type: 'insufficient_quota',
            code: 'credit_balance_exhausted',
          },
        };
      },
    }),
  });

  const req = createMockReq({
    body: JSON.stringify({ service: 'SEO', locale: 'en' }),
  });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.result.status, 503);
  assert.match(res.result.body.error, /temporarily unavailable/);
  assert.ok(!JSON.stringify(res.result.body).includes('credits'));
});

test('enforces per-IP rate limiting with 429 and Retry-After', async () => {
  const limiter = createRateLimiter({ maxRequests: 2, windowMs: 60000 });
  const handler = createReviewApiHandler({
    rateLimiter: limiter,
    getConfig: () => ({
      apiKey: 'sk-test-123',
      model: 'gpt-4o-mini',
      baseUrl: 'https://api.openai.com/v1',
    }),
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          choices: [
            {
              message: {
                content:
                  'I engaged Shrawan Effects for SEO. [Add your genuine experience here.]',
              },
            },
          ],
        };
      },
    }),
  });

  for (let i = 0; i < 2; i++) {
    const req = createMockReq({
      body: JSON.stringify({ service: 'SEO', locale: 'en' }),
      ip: '10.0.0.5',
    });
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.result.status, 200);
  }

  const req3 = createMockReq({
    body: JSON.stringify({ service: 'SEO', locale: 'en' }),
    ip: '10.0.0.5',
  });
  const res3 = createMockRes();
  await handler(req3, res3);
  assert.equal(res3.result.status, 429);
  assert.ok(Number(res3.result.headers['Retry-After']) >= 1);
});

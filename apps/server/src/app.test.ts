import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app';
import { HttpError } from './lib/errors';
import { MemoryCache } from './services/cache';
import { Translator } from './services/translator';

function makeApp(translate = vi.fn(async (texts: string[]) => texts.map((t) => `mn:${t}`))) {
  const translator = new Translator({ translate }, new MemoryCache(100), 'm');
  const app = createApp({
    config: { CORS_ORIGINS: [], RATE_LIMIT_PER_MINUTE: 1000 },
    translator,
  });
  return { app, translate };
}

describe('app', () => {
  it('GET /health', async () => {
    const res = await request(makeApp().app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('POST /v1/translate returns translations', async () => {
    const res = await request(makeApp().app)
      .post('/v1/translate')
      .send({ texts: ['Hello'], domain: 'it' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ translations: ['mn:Hello'] });
  });

  it('uses the general domain by default', async () => {
    const { app, translate } = makeApp();
    await request(app)
      .post('/v1/translate')
      .send({ texts: ['x'] });
    expect(translate).toHaveBeenCalledWith(['x'], 'general');
  });

  it.each([
    [{}],
    [{ texts: [] }],
    [{ texts: [''] }],
    [{ texts: ['a'], domain: 'medical' }],
    [{ texts: Array.from({ length: 51 }, () => 'a') }],
  ])('rejects bad body %j with 400', async (body) => {
    const res = await request(makeApp().app).post('/v1/translate').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('rejects broken JSON with 400', async () => {
    const res = await request(makeApp().app)
      .post('/v1/translate')
      .set('content-type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
  });

  it('passes upstream errors to the client', async () => {
    const { app } = makeApp(
      vi.fn(async () => {
        throw new HttpError(503, 'UPSTREAM_BUSY', 'busy');
      }),
    );
    const res = await request(app)
      .post('/v1/translate')
      .send({ texts: ['a'] });
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: { code: 'UPSTREAM_BUSY', message: 'busy' } });
  });

  it('allows chrome-extension origins only', async () => {
    const { app } = makeApp();
    const ok = await request(app).get('/health').set('Origin', 'chrome-extension://abc');
    expect(ok.headers['access-control-allow-origin']).toBe('chrome-extension://abc');
    const bad = await request(app).get('/health').set('Origin', 'https://evil.example');
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(makeApp().app).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

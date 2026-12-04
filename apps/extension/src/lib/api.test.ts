import { describe, expect, it, vi } from 'vitest';
import { ApiError, translate } from './api';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

describe('translate', () => {
  it('posts texts and domain to the server', async () => {
    const fetchFn = vi.fn(async () => json({ translations: ['Сайн уу'] }));
    const out = await translate(['Hello'], 'it', { baseUrl: 'http://x', fetchFn });
    expect(out).toEqual(['Сайн уу']);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://x/v1/translate');
    expect(JSON.parse(init.body as string)).toEqual({ texts: ['Hello'], domain: 'it' });
  });

  it('shows a Mongolian message for known error codes', async () => {
    const fetchFn = vi.fn(async () =>
      json({ error: { code: 'RATE_LIMITED', message: 'Too many' } }, 429),
    );
    const err = await translate(['a'], 'general', { fetchFn }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe('RATE_LIMITED');
    expect(err.message).toContain('Хэт олон хүсэлт');
  });

  it('reports network errors', async () => {
    const fetchFn = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const err = await translate(['a'], 'general', { fetchFn }).catch((e) => e);
    expect(err.code).toBe('NETWORK');
  });

  it('rejects a wrong number of translations', async () => {
    const fetchFn = vi.fn(async () => json({ translations: ['a', 'b'] }));
    const err = await translate(['a'], 'general', { fetchFn }).catch((e) => e);
    expect(err.code).toBe('BAD_RESPONSE');
  });
});

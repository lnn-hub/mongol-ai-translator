import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadModelOutputError, GeminiClient, parseTranslations } from './gemini';
import { HttpError } from '../lib/errors';

const answer = (arr: unknown) => ({
  candidates: [{ content: { parts: [{ text: JSON.stringify(arr) }] } }],
});

const noSleep = async () => {};

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

describe('parseTranslations', () => {
  it('returns the array', () => {
    expect(parseTranslations(answer(['а', 'б']), 2)).toEqual(['а', 'б']);
  });

  it('ignores thought parts', () => {
    const data = {
      candidates: [
        { content: { parts: [{ text: 'thinking', thought: true }, { text: '["а"]' }] } },
      ],
    };
    expect(parseTranslations(data, 1)).toEqual(['а']);
  });

  it('throws on wrong length, bad JSON and empty answer', () => {
    expect(() => parseTranslations(answer(['а']), 2)).toThrow(BadModelOutputError);
    expect(() =>
      parseTranslations({ candidates: [{ content: { parts: [{ text: 'not json' }] } }] }, 1),
    ).toThrow(BadModelOutputError);
    expect(() => parseTranslations({ candidates: [{ finishReason: 'SAFETY' }] }, 1)).toThrow(
      /SAFETY/,
    );
  });
});

describe('GeminiClient', () => {
  it('sends the key in a header and the texts as JSON', async () => {
    const fetchFn = vi.fn(async () => jsonResponse(answer(['Сайн уу'])));
    const client = new GeminiClient({ apiKey: 'k', models: ['m'], fetchFn, sleep: noSleep });
    await expect(client.translate(['Hello'], 'general')).resolves.toEqual(['Сайн уу']);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('/models/m:generateContent');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('k');
    expect(JSON.parse(init.body as string).contents[0].parts[0].text).toBe('["Hello"]');
  });

  it('splits the batch when the answer has the wrong length', async () => {
    const fetchFn = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const texts: string[] = JSON.parse(
        JSON.parse(init!.body as string).contents[0].parts[0].text,
      );
      // Bad answer for the full batch, good answer for halves.
      return jsonResponse(answer(texts.length > 1 ? ['x'] : [`mn:${texts[0]}`]));
    });
    const client = new GeminiClient({ apiKey: 'k', models: ['m'], fetchFn, sleep: noSleep });
    await expect(client.translate(['a', 'b', 'c'], 'it')).resolves.toEqual([
      'mn:a',
      'mn:b',
      'mn:c',
    ]);
  });
});

describe('GeminiClient retries and fallbacks', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  /** Answers with the given status codes in order; 200 means a good answer. */
  function scripted(statuses: number[]) {
    const calls: string[] = [];
    const fetchFn = vi.fn(async (url: string | URL | Request) => {
      calls.push(String(url).match(/models\/(.+):generateContent/)![1]!);
      const status = statuses.shift() ?? 200;
      return status === 200 ? jsonResponse(answer(['ok'])) : new Response('{}', { status });
    });
    return { fetchFn, calls };
  }

  it('retries the same model when it is busy', async () => {
    const { fetchFn, calls } = scripted([503, 503, 200]);
    const sleep = vi.fn(async (_ms: number) => {});
    const client = new GeminiClient({ apiKey: 'k', models: ['a'], fetchFn, sleep, retries: 2 });
    await expect(client.translate(['x'], 'general')).resolves.toEqual(['ok']);
    expect(calls).toEqual(['a', 'a', 'a']);
    expect(sleep.mock.calls.map((c) => c[0])).toEqual([500, 1000]); // waits get longer
  });

  it('moves to the fallback model when the main one stays busy', async () => {
    const { fetchFn, calls } = scripted([503, 503, 200]);
    const client = new GeminiClient({
      apiKey: 'k',
      models: ['a', 'b'],
      fetchFn,
      sleep: noSleep,
      retries: 1,
    });
    await expect(client.translate(['x'], 'general')).resolves.toEqual(['ok']);
    expect(calls).toEqual(['a', 'a', 'b']);
  });

  it('moves to the next model at once when a model is not found', async () => {
    const { fetchFn, calls } = scripted([404, 200]);
    const client = new GeminiClient({
      apiKey: 'k',
      models: ['old', 'new'],
      fetchFn,
      sleep: noSleep,
    });
    await expect(client.translate(['x'], 'general')).resolves.toEqual(['ok']);
    expect(calls).toEqual(['old', 'new']);
  });

  it('stops at once on a bad request or bad key', async () => {
    const { fetchFn, calls } = scripted([403]);
    const client = new GeminiClient({ apiKey: 'k', models: ['a', 'b'], fetchFn, sleep: noSleep });
    const err = await client.translate(['x'], 'general').catch((e) => e);
    expect(err).toBeInstanceOf(HttpError);
    expect(err.code).toBe('UPSTREAM_ERROR');
    expect(calls).toEqual(['a']);
  });

  it('reports busy when every model and retry fails', async () => {
    const { fetchFn } = scripted([503, 503, 503, 503]);
    const client = new GeminiClient({
      apiKey: 'k',
      models: ['a', 'b'],
      fetchFn,
      sleep: noSleep,
      retries: 1,
    });
    const err = await client.translate(['x'], 'general').catch((e) => e);
    expect(err.status).toBe(503);
    expect(err.code).toBe('UPSTREAM_BUSY');
    expect(fetchFn).toHaveBeenCalledTimes(4);
  });

  it('treats a timeout as busy and retries', async () => {
    let first = true;
    const fetchFn = vi.fn(async () => {
      if (first) {
        first = false;
        throw new DOMException('timed out', 'TimeoutError');
      }
      return jsonResponse(answer(['ok']));
    });
    const client = new GeminiClient({ apiKey: 'k', models: ['a'], fetchFn, sleep: noSleep });
    await expect(client.translate(['x'], 'general')).resolves.toEqual(['ok']);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('stops trying when the total time budget is used', async () => {
    let now = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const fetchFn = vi.fn(async () => {
      now += 10_000; // each call takes 10 s
      return new Response('{}', { status: 503 });
    });
    const client = new GeminiClient({
      apiKey: 'k',
      models: ['a', 'b'],
      fetchFn,
      sleep: noSleep,
      retries: 2,
      deadlineMs: 25_000,
    });
    const err = await client.translate(['x'], 'general').catch((e) => e);
    expect(err.code).toBe('UPSTREAM_BUSY');
    expect(fetchFn).toHaveBeenCalledTimes(3); // not 6
    vi.mocked(Date.now).mockRestore();
  });

  it('sends a timeout signal with each request', async () => {
    const fetchFn = vi.fn(async () => jsonResponse(answer(['ok'])));
    const client = new GeminiClient({ apiKey: 'k', models: ['a'], fetchFn, timeoutMs: 1234 });
    await client.translate(['x'], 'general');
    const init = (fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});

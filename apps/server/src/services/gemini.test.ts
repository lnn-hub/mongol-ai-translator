import { describe, expect, it, vi } from 'vitest';
import { BadModelOutputError, GeminiClient, parseTranslations } from './gemini';
import { HttpError } from '../lib/errors';

const answer = (arr: unknown) => ({
  candidates: [{ content: { parts: [{ text: JSON.stringify(arr) }] } }],
});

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
    const client = new GeminiClient({ apiKey: 'k', model: 'm', fetchFn });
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
    const client = new GeminiClient({ apiKey: 'k', model: 'm', fetchFn });
    await expect(client.translate(['a', 'b', 'c'], 'it')).resolves.toEqual([
      'mn:a',
      'mn:b',
      'mn:c',
    ]);
  });

  it('does not retry on HTTP errors', async () => {
    const fetchFn = vi.fn(async () => new Response('quota', { status: 429 }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const client = new GeminiClient({ apiKey: 'k', model: 'm', fetchFn });
    const err = await client.translate(['a', 'b'], 'general').catch((e) => e);
    expect(err).toBeInstanceOf(HttpError);
    expect(err.status).toBe(503);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

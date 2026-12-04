import { systemPrompt, type Domain } from './prompts';

export interface GeminiOptions {
  apiKey: string;
  model: string;
  domain: Domain;
}

export class TranslateError extends Error {}

export function buildRequestBody(texts: string[], domain: Domain) {
  return {
    systemInstruction: { parts: [{ text: systemPrompt(domain) }] },
    contents: [{ role: 'user', parts: [{ text: JSON.stringify(texts) }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: { type: 'ARRAY', items: { type: 'STRING' } },
    },
  };
}

/** Reads the model answer and checks it is a string array of the right length. */
export function parseTranslations(data: any, expected: number): string[] {
  const parts: any[] = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((p) => typeof p.text === 'string' && !p.thought)
    .map((p) => p.text)
    .join('');
  if (!text) {
    const reason = data?.candidates?.[0]?.finishReason ?? data?.promptFeedback?.blockReason;
    throw new TranslateError(`Хариу хоосон ирлээ${reason ? ` (${reason})` : ''}`);
  }
  let arr: unknown;
  try {
    arr = JSON.parse(text);
  } catch {
    throw new TranslateError('Хариу JSON биш байна');
  }
  if (!Array.isArray(arr) || !arr.every((s) => typeof s === 'string')) {
    throw new TranslateError('Хариу мөрийн массив биш байна');
  }
  if (arr.length !== expected) {
    throw new TranslateError(`Тоо таарахгүй байна: ${arr.length}/${expected}`);
  }
  return arr;
}

export function friendlyHttpError(status: number, body: string): string {
  if (status === 400 && /API key/i.test(body)) return 'API key буруу байна. Тохиргоогоо шалгана уу.';
  if (status === 401 || status === 403) return 'API key-д эрх алга. Тохиргоогоо шалгана уу.';
  if (status === 404) return 'Загвар (model) олдсонгүй. Тохиргоонд model-ийн нэрийг шалгана уу.';
  if (status === 429) return 'Хэт олон хүсэлт (rate limit). Түр хүлээгээд дахин оролдоно уу.';
  return `Gemini алдаа ${status}: ${body.slice(0, 200)}`;
}

type FetchFn = typeof fetch;

async function callOnce(texts: string[], opts: GeminiOptions, fetchFn: FetchFn): Promise<string[]> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(opts.model)}:generateContent`;
  const res = await fetchFn(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': opts.apiKey },
    body: JSON.stringify(buildRequestBody(texts, opts.domain)),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    // HTTP errors are not fixed by splitting, so mark them as final.
    const err = new TranslateError(friendlyHttpError(res.status, body));
    (err as any).fatal = true;
    throw err;
  }
  return parseTranslations(await res.json(), texts.length);
}

/**
 * Translates a batch. If the model returns a bad answer for a batch,
 * it splits the batch in two and tries again, down to single items.
 */
export async function translateTexts(
  texts: string[],
  opts: GeminiOptions,
  fetchFn: FetchFn = fetch,
): Promise<string[]> {
  if (texts.length === 0) return [];
  if (!opts.apiKey) throw new TranslateError('Gemini API key оруулаагүй байна. Тохиргоо руу орно уу.');
  try {
    return await callOnce(texts, opts, fetchFn);
  } catch (e) {
    if ((e as any).fatal || texts.length === 1) throw e;
    const mid = Math.ceil(texts.length / 2);
    const [a, b] = await Promise.all([
      translateTexts(texts.slice(0, mid), opts, fetchFn),
      translateTexts(texts.slice(mid), opts, fetchFn),
    ]);
    return [...a, ...b];
  }
}

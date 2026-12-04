import { systemPrompt, type Domain } from '@mnt/shared';
import { HttpError } from '../lib/errors';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export interface TranslationModel {
  translate(texts: string[], domain: Domain): Promise<string[]>;
}

/** The model answered, but the answer is not usable (bad JSON, wrong length). */
export class BadModelOutputError extends Error {
  override name = 'BadModelOutputError';
}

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

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiResponse {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
}

/** Reads the model answer and checks it is a string array of the right length. */
export function parseTranslations(data: GeminiResponse, expected: number): string[] {
  const candidate = data.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((p) => typeof p.text === 'string' && !p.thought)
    .map((p) => p.text)
    .join('');
  if (!text) {
    const reason = candidate?.finishReason ?? data.promptFeedback?.blockReason ?? 'unknown';
    throw new BadModelOutputError(`Empty answer (${reason})`);
  }
  let arr: unknown;
  try {
    arr = JSON.parse(text);
  } catch {
    throw new BadModelOutputError('Answer is not valid JSON');
  }
  if (!Array.isArray(arr) || !arr.every((s) => typeof s === 'string')) {
    throw new BadModelOutputError('Answer is not an array of strings');
  }
  if (arr.length !== expected) {
    throw new BadModelOutputError(`Expected ${expected} items, got ${arr.length}`);
  }
  return arr;
}

/** 0 means a network error or a timeout (no HTTP answer). */
const BUSY_STATUSES = new Set([0, 429, 500, 503, 504]);

/** Maps a Gemini HTTP error to an error we can send to the client. */
export function upstreamError(status: number): HttpError {
  if (BUSY_STATUSES.has(status)) {
    return new HttpError(503, 'UPSTREAM_BUSY', 'Translation service is busy. Try again later.');
  }
  return new HttpError(502, 'UPSTREAM_ERROR', `Translation service error (${status}).`);
}

/** Gemini did not answer with 2xx. */
class GeminiHttpError extends Error {
  override name = 'GeminiHttpError';
  constructor(readonly status: number) {
    super(`Gemini HTTP ${status}`);
  }
}

export interface GeminiOptions {
  apiKey: string;
  /** Models to try in order. The first one is the main model, the rest are fallbacks. */
  models: string[];
  fetchFn?: typeof fetch;
  /** Time limit for one request to Gemini. */
  timeoutMs?: number;
  /** Time limit for all tries together. No new try starts after this. */
  deadlineMs?: number;
  /** Extra tries for the same model when Gemini is busy. */
  retries?: number;
  /** First wait before a retry. It doubles each time. */
  retryDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class GeminiClient implements TranslationModel {
  private readonly fetchFn: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(private readonly opts: GeminiOptions) {
    if (opts.models.length === 0) throw new Error('GeminiClient needs at least one model');
    this.fetchFn = opts.fetchFn ?? fetch;
    this.sleep = opts.sleep ?? defaultSleep;
  }

  /**
   * Translates a batch. If the model gives a bad answer, the batch is split
   * in two and tried again, down to single items.
   */
  async translate(texts: string[], domain: Domain): Promise<string[]> {
    if (texts.length === 0) return [];
    try {
      return await this.callOnce(texts, domain);
    } catch (e) {
      if (!(e instanceof BadModelOutputError) || texts.length === 1) throw e;
      const mid = Math.ceil(texts.length / 2);
      const [a, b] = await Promise.all([
        this.translate(texts.slice(0, mid), domain),
        this.translate(texts.slice(mid), domain),
      ]);
      return [...a, ...b];
    }
  }

  /**
   * Tries each model in order. When a model is busy it waits and tries again,
   * then moves to the next model. Errors like a bad API key stop at once.
   */
  private async callOnce(texts: string[], domain: Domain): Promise<string[]> {
    const { retries = 1, retryDelayMs = 500, deadlineMs = 45_000 } = this.opts;
    const start = Date.now();
    let lastStatus = 0;
    for (const model of this.opts.models) {
      for (let attempt = 0; attempt <= retries; attempt++) {
        if (Date.now() - start >= deadlineMs) throw upstreamError(lastStatus);
        if (attempt > 0) await this.sleep(retryDelayMs * 2 ** (attempt - 1));
        try {
          return await this.request(model, texts, domain);
        } catch (e) {
          if (!(e instanceof GeminiHttpError)) throw e;
          lastStatus = e.status;
          if (e.status === 404) break; // model not available: try the next model
          if (!BUSY_STATUSES.has(e.status)) throw upstreamError(e.status);
        }
      }
    }
    throw upstreamError(lastStatus);
  }

  private async request(model: string, texts: string[], domain: Domain): Promise<string[]> {
    const url = `${API_BASE}/${encodeURIComponent(model)}:generateContent`;
    let res: Response;
    try {
      res = await this.fetchFn(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.opts.apiKey },
        body: JSON.stringify(buildRequestBody(texts, domain)),
        signal: AbortSignal.timeout(this.opts.timeoutMs ?? 20_000),
      });
    } catch (e) {
      console.error(`[gemini] ${model}: no answer (${e instanceof Error ? e.name : e})`);
      throw new GeminiHttpError(0);
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(`[gemini] ${model}: HTTP ${res.status}: ${body.slice(0, 300)}`);
      throw new GeminiHttpError(res.status);
    }
    return parseTranslations((await res.json()) as GeminiResponse, texts.length);
  }
}

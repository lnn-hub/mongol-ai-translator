import type { Domain, ErrorResponseBody, TranslateResponseBody } from '@mnt/shared';

export const API_URL: string = import.meta.env.WXT_API_URL ?? 'http://localhost:8787';

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Messages shown to the user, by error code from the server. */
const MESSAGES: Record<string, string> = {
  RATE_LIMITED: 'Хэт олон хүсэлт илгээлээ. Түр хүлээгээд дахин оролдоно уу.',
  UPSTREAM_BUSY: 'Орчуулгын үйлчилгээ завгүй байна. Түр хүлээнэ үү.',
  UPSTREAM_ERROR: 'Орчуулгын үйлчилгээнд алдаа гарлаа.',
  BAD_REQUEST: 'Хүсэлт буруу байна.',
};

export async function translate(
  texts: string[],
  domain: Domain,
  { baseUrl = API_URL, fetchFn = fetch }: { baseUrl?: string; fetchFn?: typeof fetch } = {},
): Promise<string[]> {
  let res: Response;
  try {
    res = await fetchFn(`${baseUrl}/v1/translate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ texts, domain }),
    });
  } catch {
    throw new ApiError('NETWORK', 'Сервертэй холбогдож чадсангүй. Интернэтээ шалгана уу.');
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const code = (data as ErrorResponseBody | null)?.error?.code ?? 'UNKNOWN';
    throw new ApiError(code, MESSAGES[code] ?? `Серверийн алдаа (${res.status}).`);
  }
  const translations = (data as TranslateResponseBody | null)?.translations;
  if (!Array.isArray(translations) || translations.length !== texts.length) {
    throw new ApiError('BAD_RESPONSE', 'Серверээс буруу хариу ирлээ.');
  }
  return translations;
}

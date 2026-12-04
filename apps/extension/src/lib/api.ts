import type { Domain, ErrorResponseBody, TranslateResponseBody } from '@mnt/shared';

export const API_URL: string = import.meta.env.WXT_API_URL ?? 'http://localhost:8787';

/** An error from the translation server. The text for users comes from i18n.errorText(). */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status?: number,
  ) {
    super(status ? `${code} (${status})` : code);
    this.name = 'ApiError';
  }
}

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
    throw new ApiError('NETWORK');
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const code = (data as ErrorResponseBody | null)?.error?.code ?? 'SERVER';
    throw new ApiError(code, res.status);
  }
  const translations = (data as TranslateResponseBody | null)?.translations;
  if (!Array.isArray(translations) || translations.length !== texts.length) {
    throw new ApiError('BAD_RESPONSE');
  }
  return translations;
}

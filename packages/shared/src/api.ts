import type { Domain } from './prompts';

/** Limits for one POST /v1/translate request. The server and the extension both use them. */
export const LIMITS = {
  maxTexts: 50,
  maxTextLength: 5000,
  maxTotalChars: 20000,
} as const;

export interface TranslateRequestBody {
  texts: string[];
  domain: Domain;
}

export interface TranslateResponseBody {
  translations: string[];
}

export interface ErrorResponseBody {
  error: { code: string; message: string };
}

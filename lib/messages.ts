import type { Domain } from './prompts';

export type TranslateRequest = { type: 'translate'; texts: string[]; domain: Domain };
export type TranslateResponse = { ok: true; translations: string[] } | { ok: false; error: string };

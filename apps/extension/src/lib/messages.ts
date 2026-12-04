import type { Domain } from '@mnt/shared';

/** Message from the content script to the background script. */
export interface TranslateMessage {
  type: 'translate';
  texts: string[];
  domain: Domain;
}

export type TranslateResult = { ok: true; translations: string[] } | { ok: false; error: string };

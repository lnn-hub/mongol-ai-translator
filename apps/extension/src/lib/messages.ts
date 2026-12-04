import type { Domain } from '@mnt/shared';

/** Message from the content script to the background script. */
export interface TranslateMessage {
  type: 'translate';
  texts: string[];
  domain: Domain;
}

export type TranslateResult = { ok: true; translations: string[] } | { ok: false; error: string };

/** Message from the popup to the content script: "what is your state?" */
export interface StatusMessage {
  type: 'status';
}

export interface PageStatus {
  active: boolean;
  translated: number;
  pending: number;
  error?: string;
}

export const INACTIVE_STATUS: PageStatus = { active: false, translated: 0, pending: 0 };

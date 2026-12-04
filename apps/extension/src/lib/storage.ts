import { storage } from 'wxt/utils/storage';
import type { Domain } from './prompts';

export const DEFAULT_MODEL = 'gemini-3.8-flash';

// The API key stays on this device only (local, not sync).
export const apiKeyItem = storage.defineItem<string>('local:apiKey', { fallback: '' });
export const modelItem = storage.defineItem<string>('sync:model', { fallback: DEFAULT_MODEL });
export const domainItem = storage.defineItem<Domain>('sync:domain', { fallback: 'general' });

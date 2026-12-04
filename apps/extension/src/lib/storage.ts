import type { Domain } from '@mnt/shared';
import { storage } from 'wxt/utils/storage';
import type { Lang } from './i18n';

/** How the translation is shown on the page. Names for users are in i18n. */
export const DISPLAY_MODE_IDS = ['below', 'replace'] as const;
export type DisplayMode = (typeof DISPLAY_MODE_IDS)[number];

export const domainItem = storage.defineItem<Domain>('sync:domain', { fallback: 'general' });

export const displayModeItem = storage.defineItem<DisplayMode>('sync:displayMode', {
  fallback: 'below',
});

/** Language of the extension screens. English by default. */
export const uiLangItem = storage.defineItem<Lang>('sync:uiLang', { fallback: 'en' });

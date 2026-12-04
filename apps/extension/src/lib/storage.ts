import type { Domain } from '@mnt/shared';
import { storage } from 'wxt/utils/storage';

/** How the translation is shown on the page. */
export type DisplayMode = 'below' | 'replace';

export const DISPLAY_MODES: { id: DisplayMode; label: string }[] = [
  { id: 'below', label: 'Доор нь (хоёр хэлээр)' },
  { id: 'replace', label: 'Орлуулах (зөвхөн Монгол)' },
];

export const domainItem = storage.defineItem<Domain>('sync:domain', { fallback: 'general' });

export const displayModeItem = storage.defineItem<DisplayMode>('sync:displayMode', {
  fallback: 'below',
});

import type { Domain } from '@mnt/shared';
import { storage } from 'wxt/utils/storage';

export const domainItem = storage.defineItem<Domain>('sync:domain', { fallback: 'general' });

import { describe, expect, it } from 'vitest';
import { INACTIVE_STATUS } from './messages';
import { statusText } from './status';

describe('statusText', () => {
  it('is empty when the page is not translated', () => {
    expect(statusText(INACTIVE_STATUS, 'en')).toBe('');
  });

  it('shows counts in English', () => {
    expect(statusText({ active: true, translated: 12, pending: 0 }, 'en')).toBe('Translated: 12');
    expect(statusText({ active: true, translated: 3, pending: 5 }, 'en')).toBe(
      'Translated: 3 · in progress: 5',
    );
  });

  it('shows counts in Mongolian', () => {
    expect(statusText({ active: true, translated: 3, pending: 5 }, 'mn')).toBe(
      'Орчуулсан: 3 · орчуулж байна: 5',
    );
  });
});

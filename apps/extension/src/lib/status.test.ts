import { describe, expect, it } from 'vitest';
import { INACTIVE_STATUS } from './messages';
import { statusText } from './status';

describe('statusText', () => {
  it('is empty when the page is not translated', () => {
    expect(statusText(INACTIVE_STATUS)).toBe('');
  });

  it('shows counts', () => {
    expect(statusText({ active: true, translated: 12, pending: 0 })).toBe('Орчуулсан: 12');
    expect(statusText({ active: true, translated: 3, pending: 5 })).toBe(
      'Орчуулсан: 3 · орчуулж байна: 5',
    );
  });
});

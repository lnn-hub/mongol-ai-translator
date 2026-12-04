import { describe, expect, it } from 'vitest';
import { ApiError } from './api';
import { errorText, isLang, t } from './i18n';

/** All key paths of an object, like "bubble.title". */
function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('i18n', () => {
  it('has the same texts in English and Mongolian', () => {
    expect(keys(t('mn')).sort()).toEqual(keys(t('en')).sort());
  });

  it('has no empty texts', () => {
    for (const lang of ['en', 'mn'] as const) {
      const strings = keys(t(lang)).map((path) =>
        path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], t(lang)),
      );
      for (const s of strings) if (typeof s === 'string') expect(s.trim()).not.toBe('');
    }
  });

  it('uses English by default for unknown languages', () => {
    expect(t('xx' as never).translatePage).toBe('Translate this page');
    expect(isLang('mn')).toBe(true);
    expect(isLang('ru')).toBe(false);
  });

  it('keeps %s in the menu title for the selected text', () => {
    expect(t('en').menuTitle).toContain('%s');
    expect(t('mn').menuTitle).toContain('%s');
  });
});

describe('errorText', () => {
  it('maps server error codes to text in each language', () => {
    expect(errorText('en', new ApiError('RATE_LIMITED', 429))).toContain('Too many requests');
    expect(errorText('mn', new ApiError('RATE_LIMITED', 429))).toContain('Хэт олон хүсэлт');
    expect(errorText('mn', new ApiError('NETWORK'))).toContain('Сервертэй холбогдож');
  });

  it('shows the HTTP status for unknown codes', () => {
    expect(errorText('en', new ApiError('SOMETHING_NEW', 500))).toBe('Server error (500).');
    expect(errorText('en', new ApiError('server', 500))).toBe('Server error (500).');
  });

  it('handles other errors', () => {
    expect(errorText('en', new Error('boom'))).toBe('boom');
    expect(errorText('mn', 'x')).toBe('Тодорхойгүй алдаа.');
  });
});

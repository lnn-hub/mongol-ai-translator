import { describe, expect, it } from 'vitest';
import { loadConfig } from './config';

describe('loadConfig', () => {
  it('uses defaults', () => {
    const c = loadConfig({ GEMINI_API_KEY: 'k' });
    expect(c.PORT).toBe(8787);
    expect(c.CORS_ORIGINS).toEqual([]);
  });

  it('parses values', () => {
    const c = loadConfig({
      GEMINI_API_KEY: 'k',
      PORT: '3000',
      CORS_ORIGINS: 'https://a.mn, https://b.mn',
    });
    expect(c.PORT).toBe(3000);
    expect(c.CORS_ORIGINS).toEqual(['https://a.mn', 'https://b.mn']);
  });

  it('fails without the API key', () => {
    expect(() => loadConfig({})).toThrow(/GEMINI_API_KEY/);
  });
});

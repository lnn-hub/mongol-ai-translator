import { describe, expect, it } from 'vitest';
import { loadConfig } from './config';

describe('loadConfig', () => {
  it('uses defaults', () => {
    const c = loadConfig({ GEMINI_API_KEY: 'k' });
    expect(c.PORT).toBe(8787);
    expect(c.CORS_ORIGINS).toEqual([]);
    expect(c.GEMINI_MODEL).toBe('gemini-3.5-flash-lite');
    expect(c.GEMINI_FALLBACK_MODELS).toEqual(['gemini-3.8-flash', 'gemini-3.7-flash']);
  });

  it('parses the fallback model list', () => {
    const c = loadConfig({ GEMINI_API_KEY: 'k', GEMINI_FALLBACK_MODELS: ' a , b,' });
    expect(c.GEMINI_FALLBACK_MODELS).toEqual(['a', 'b']);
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

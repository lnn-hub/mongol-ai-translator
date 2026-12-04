import { describe, expect, it } from 'vitest';
import { DOMAIN_IDS, isDomain, systemPrompt } from './prompts';

describe('systemPrompt', () => {
  it('always asks for Mongolian Cyrillic and a JSON array', () => {
    for (const id of DOMAIN_IDS) {
      const p = systemPrompt(id);
      expect(p).toContain('Mongolian (Cyrillic script)');
      expect(p).toContain('JSON array');
    }
  });

  it('adds domain rules', () => {
    expect(systemPrompt('it')).toContain('Never translate code');
    expect(systemPrompt('formal')).toContain('official Mongolian terminology');
    expect(systemPrompt('general')).not.toContain('Never translate code');
  });
});

describe('isDomain', () => {
  it('accepts only known domains', () => {
    expect(isDomain('it')).toBe(true);
    expect(isDomain('medical')).toBe(false);
    expect(isDomain(undefined)).toBe(false);
  });
});

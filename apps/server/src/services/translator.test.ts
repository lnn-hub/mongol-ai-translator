import { describe, expect, it, vi } from 'vitest';
import { MemoryCache } from './cache';
import { Translator } from './translator';

function fakeModel() {
  return { translate: vi.fn(async (texts: string[]) => texts.map((t) => `mn:${t}`)) };
}

describe('Translator', () => {
  it('calls the model only for texts not in the cache', async () => {
    const model = fakeModel();
    const t = new Translator(model, new MemoryCache(100), 'm');
    expect(await t.translate(['a', 'b'], 'general')).toEqual(['mn:a', 'mn:b']);
    expect(await t.translate(['b', 'c'], 'general')).toEqual(['mn:b', 'mn:c']);
    expect(model.translate).toHaveBeenLastCalledWith(['c'], 'general');
  });

  it('sends duplicate texts once', async () => {
    const model = fakeModel();
    const t = new Translator(model, new MemoryCache(100), 'm');
    expect(await t.translate(['a', 'a', 'b'], 'it')).toEqual(['mn:a', 'mn:a', 'mn:b']);
    expect(model.translate).toHaveBeenCalledWith(['a', 'b'], 'it');
  });

  it('keeps domains apart in the cache', async () => {
    const model = fakeModel();
    const t = new Translator(model, new MemoryCache(100), 'm');
    await t.translate(['a'], 'general');
    await t.translate(['a'], 'formal');
    expect(model.translate).toHaveBeenCalledTimes(2);
  });
});

describe('MemoryCache', () => {
  it('drops the least recently used entry', async () => {
    const c = new MemoryCache(2);
    await c.setMany([
      ['a', '1'],
      ['b', '2'],
    ]);
    await c.getMany(['a']); // a is now newer than b
    await c.setMany([['c', '3']]);
    expect(await c.getMany(['a', 'b', 'c'])).toEqual(['1', undefined, '3']);
    expect(c.size).toBe(2);
  });
});

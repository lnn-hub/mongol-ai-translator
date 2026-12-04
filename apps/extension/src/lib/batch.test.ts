import { describe, expect, it } from 'vitest';
import { makeBatches } from './batch';

const id = (s: string) => s;

describe('makeBatches', () => {
  it('returns no batches for no items', () => {
    expect(makeBatches([], id)).toEqual([]);
  });

  it('splits by item count', () => {
    expect(makeBatches(['a', 'b', 'c'], id, 1000, 2)).toEqual([['a', 'b'], ['c']]);
  });

  it('splits by characters', () => {
    expect(makeBatches(['aaa', 'bbb', 'c'], id, 5)).toEqual([['aaa'], ['bbb', 'c']]);
  });

  it('keeps a long item alone instead of dropping it', () => {
    expect(makeBatches(['x'.repeat(10), 'y'], id, 5)).toEqual([['x'.repeat(10)], ['y']]);
  });

  it('never goes over the server limits', () => {
    const items = Array.from({ length: 120 }, () => 'a');
    const batches = makeBatches(items, id, 1_000_000, 1000);
    expect(Math.max(...batches.map((b) => b.length))).toBe(50);
  });
});

import { LIMITS } from '@mnt/shared';

/** Splits items into groups that stay inside the server limits. */
export function makeBatches<T>(
  items: T[],
  getText: (item: T) => string,
  maxChars = 4000,
  maxItems = 25,
): T[][] {
  const charLimit = Math.min(maxChars, LIMITS.maxTotalChars);
  const itemLimit = Math.min(maxItems, LIMITS.maxTexts);
  const batches: T[][] = [];
  let current: T[] = [];
  let size = 0;
  for (const item of items) {
    const len = getText(item).length;
    if (current.length > 0 && (size + len > charLimit || current.length >= itemLimit)) {
      batches.push(current);
      current = [];
      size = 0;
    }
    current.push(item);
    size += len;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

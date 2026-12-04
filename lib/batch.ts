/** Splits items into groups so that each group stays under the limits. */
export function makeBatches<T>(
  items: T[],
  getText: (item: T) => string,
  maxChars = 4000,
  maxItems = 25,
): T[][] {
  const batches: T[][] = [];
  let current: T[] = [];
  let size = 0;
  for (const item of items) {
    const len = getText(item).length;
    if (current.length > 0 && (size + len > maxChars || current.length >= maxItems)) {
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

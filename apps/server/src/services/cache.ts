/** Cache for finished translations. Memory now; Redis can implement the same interface later. */
export interface TranslationCache {
  getMany(keys: string[]): Promise<(string | undefined)[]>;
  setMany(entries: [key: string, value: string][]): Promise<void>;
}

/** Simple LRU cache in memory. */
export class MemoryCache implements TranslationCache {
  private readonly map = new Map<string, string>();

  constructor(private readonly maxEntries: number) {}

  async getMany(keys: string[]): Promise<(string | undefined)[]> {
    return keys.map((k) => {
      const v = this.map.get(k);
      if (v !== undefined) {
        // Move to the end: recently used.
        this.map.delete(k);
        this.map.set(k, v);
      }
      return v;
    });
  }

  async setMany(entries: [string, string][]): Promise<void> {
    for (const [k, v] of entries) {
      this.map.delete(k);
      this.map.set(k, v);
    }
    while (this.map.size > this.maxEntries) {
      const oldest = this.map.keys().next().value;
      if (oldest === undefined) break;
      this.map.delete(oldest);
    }
  }

  get size(): number {
    return this.map.size;
  }
}

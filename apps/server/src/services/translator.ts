import type { Domain } from '@mnt/shared';
import { sha256 } from '../lib/hash';
import type { TranslationCache } from './cache';
import type { TranslationModel } from './gemini';

/** Translates texts: reads the cache first and calls the model only for new texts. */
export class Translator {
  constructor(
    private readonly model: TranslationModel,
    private readonly cache: TranslationCache,
    private readonly modelName: string,
  ) {}

  private key(domain: Domain, text: string): string {
    return sha256(`${this.modelName}|${domain}|${text}`);
  }

  async translate(texts: string[], domain: Domain): Promise<string[]> {
    const keys = texts.map((t) => this.key(domain, t));
    const cached = await this.cache.getMany(keys);

    // Unique texts that are not in the cache.
    const missing = [...new Set(texts.filter((_, i) => cached[i] === undefined))];
    const fresh = new Map<string, string>();
    if (missing.length > 0) {
      const out = await this.model.translate(missing, domain);
      missing.forEach((t, i) => fresh.set(t, out[i]!));
      await this.cache.setMany(missing.map((t) => [this.key(domain, t), fresh.get(t)!]));
    }
    return texts.map((t, i) => cached[i] ?? fresh.get(t)!);
  }
}

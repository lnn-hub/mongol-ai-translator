import { z } from 'zod';

/** "a, b,c" -> ["a", "b", "c"] */
const commaList = z.string().transform((s) =>
  s
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean),
);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8787),
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  GEMINI_MODEL: z.string().min(1).default('gemini-3.5-flash-lite'),
  GEMINI_FALLBACK_MODELS: commaList.default(['gemini-3.8-flash', 'gemini-3.7-flash']),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().default(20_000),
  GEMINI_DEADLINE_MS: z.coerce.number().int().positive().default(45_000),
  CORS_ORIGINS: commaList.default([]),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(60),
  CACHE_MAX_ENTRIES: z.coerce.number().int().positive().default(10_000),
});

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = schema.safeParse(env);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${lines.join('\n')}`);
  }
  return result.data;
}

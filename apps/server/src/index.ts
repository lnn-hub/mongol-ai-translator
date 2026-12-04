import { createApp } from './app';
import { loadConfig } from './config';
import { MemoryCache } from './services/cache';
import { GeminiClient } from './services/gemini';
import { Translator } from './services/translator';

const config = loadConfig();

const models = [
  config.GEMINI_MODEL,
  ...config.GEMINI_FALLBACK_MODELS.filter((m) => m !== config.GEMINI_MODEL),
];
const model = new GeminiClient({
  apiKey: config.GEMINI_API_KEY,
  models,
  timeoutMs: config.GEMINI_TIMEOUT_MS,
  deadlineMs: config.GEMINI_DEADLINE_MS,
});
const cache = new MemoryCache(config.CACHE_MAX_ENTRIES);
const translator = new Translator(model, cache, config.GEMINI_MODEL);

const server = createApp({ config, translator }).listen(config.PORT, () => {
  console.log(`Server listening on http://localhost:${config.PORT} (models: ${models.join(', ')})`);
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

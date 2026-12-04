import { createApp } from './app';
import { loadConfig } from './config';
import { MemoryCache } from './services/cache';
import { GeminiClient } from './services/gemini';
import { Translator } from './services/translator';

const config = loadConfig();

const model = new GeminiClient({ apiKey: config.GEMINI_API_KEY, model: config.GEMINI_MODEL });
const cache = new MemoryCache(config.CACHE_MAX_ENTRIES);
const translator = new Translator(model, cache, config.GEMINI_MODEL);

const server = createApp({ config, translator }).listen(config.PORT, () => {
  console.log(
    `Server listening on http://localhost:${config.PORT} (model: ${config.GEMINI_MODEL})`,
  );
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

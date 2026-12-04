import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import type { Config } from './config';
import { errorHandler, notFound } from './middleware/error-handler';
import { translateRouter } from './routes/translate';
import type { Translator } from './services/translator';

export interface AppDeps {
  config: Pick<Config, 'CORS_ORIGINS' | 'RATE_LIMIT_PER_MINUTE'>;
  translator: Translator;
}

export function createApp({ config, translator }: AppDeps) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => {
        const ok =
          !origin ||
          origin.startsWith('chrome-extension://') ||
          config.CORS_ORIGINS.includes(origin);
        cb(null, ok);
      },
    }),
  );
  app.use(express.json({ limit: '200kb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(
    '/v1/translate',
    rateLimit({
      windowMs: 60_000,
      limit: config.RATE_LIMIT_PER_MINUTE,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.' } },
    }),
    translateRouter(translator),
  );

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

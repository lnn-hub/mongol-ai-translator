import { Router } from 'express';
import { z } from 'zod';
import { DOMAIN_IDS, LIMITS, type TranslateResponseBody } from '@mnt/shared';
import { HttpError } from '../lib/errors';
import type { Translator } from '../services/translator';

const bodySchema = z
  .object({
    texts: z.array(z.string().min(1).max(LIMITS.maxTextLength)).min(1).max(LIMITS.maxTexts),
    domain: z.enum(DOMAIN_IDS).default('general'),
  })
  .refine((b) => b.texts.reduce((n, t) => n + t.length, 0) <= LIMITS.maxTotalChars, {
    message: `Total text length must be at most ${LIMITS.maxTotalChars} characters`,
    path: ['texts'],
  });

export function translateRouter(translator: Translator): Router {
  const router = Router();

  router.post('/', async (req, res) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new HttpError(400, 'BAD_REQUEST', msg);
    }
    const { texts, domain } = parsed.data;
    const translations = await translator.translate(texts, domain);
    const body: TranslateResponseBody = { translations };
    res.json(body);
  });

  return router;
}

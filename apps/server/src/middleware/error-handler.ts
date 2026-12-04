import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ErrorResponseBody } from '@mnt/shared';
import { HttpError } from '../lib/errors';

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, 'NOT_FOUND', 'Not found'));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Body too big or bad JSON from express.json().
  const status = typeof err?.status === 'number' ? err.status : 500;
  const httpErr =
    err instanceof HttpError
      ? err
      : status < 500
        ? new HttpError(status, 'BAD_REQUEST', err.message ?? 'Bad request')
        : new HttpError(500, 'INTERNAL', 'Internal server error');
  if (httpErr.status >= 500) console.error(err);
  const body: ErrorResponseBody = { error: { code: httpErr.code, message: httpErr.message } };
  res.status(httpErr.status).json(body);
};

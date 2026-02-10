import type { Context } from 'hono';

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class NotFoundError extends ApiError {
  constructor(message = 'Resource not found', details?: unknown) {
    super(404, message, details);
    this.name = 'NotFoundError';
  }
}

export class ValidationError extends ApiError {
  constructor(message = 'Validation failed', details?: unknown) {
    super(400, message, details);
    this.name = 'ValidationError';
  }
}

export class ExternalServiceError extends ApiError {
  constructor(message = 'External service unavailable', details?: unknown) {
    super(502, message, details);
    this.name = 'ExternalServiceError';
  }
}

export function errorHandler(err: Error, c: Context) {
  if (err instanceof ApiError) {
    return c.json(
      { error: err.name, message: err.message, details: err.details },
      err.statusCode as 400 | 404 | 500 | 502,
    );
  }

  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'error',
    event: 'unhandled_error',
    message: err.message,
    stack: err.stack,
  }));

  return c.json(
    { error: 'InternalServerError', message: 'An unexpected error occurred' },
    500,
  );
}

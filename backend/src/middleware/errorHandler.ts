import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { sendError } from '../utils/response.js';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('Unhandled Application Error:', err);

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const fieldErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    sendError(res, 'Validation failed', 400, 'VALIDATION_ERROR', fieldErrors);
    return;
  }

  // Handle SQLite constraint errors
  if (err.message && err.message.includes('UNIQUE constraint failed')) {
    sendError(res, 'A record with this information already exists', 409, 'DUPLICATE_ENTRY');
    return;
  }

  if (err.message && err.message.includes('FOREIGN KEY constraint failed')) {
    sendError(res, 'Referenced record was not found', 400, 'FOREIGN_KEY_VIOLATION');
    return;
  }

  // Generic production-safe error
  const message = process.env.NODE_ENV === 'production' 
    ? 'An unexpected error occurred. Please try again later.' 
    : err.message || 'Internal Server Error';

  sendError(res, message, 500, 'INTERNAL_SERVER_ERROR');
}

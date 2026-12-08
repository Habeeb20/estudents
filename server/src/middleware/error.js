import { ZodError } from 'zod';
import { env } from '../config/env.js';

export const notFound = (req, res) =>
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let status = err.statusCode ?? 500;
  let message = err.message || 'Something went wrong';
  let errors;

  if (err instanceof ZodError) {
    status = 422;
    message = 'Please check the highlighted fields';
    errors = err.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
  } else if (err.code === 11000) {
    status = 409;
    const key = Object.keys(err.keyPattern ?? {})[0];
    if (key === 'email') message = 'An account with this email already exists';
    else if (key === 'matricNumber' || key === 'institution')
      message = 'This matric number is already registered for that institution';
    else message = 'A record with these details already exists';
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 6MB)' : err.message;
  } else if (err.name === 'ValidationError') {
    status = 422;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier supplied';
  }

  if (status >= 500) {
    console.error(err);
    if (env.isProd) message = 'Internal server error';
  }

  res.status(status).json({
    success: false,
    message,
    ...((errors ?? err.fieldErrors) && { errors: errors ?? err.fieldErrors }),
    ...(err.details && { details: err.details }),
  });
};

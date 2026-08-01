import mongoose from 'mongoose';
import multer from 'multer';

import { HTTP_STATUS } from '../config/constants.js';
import CONFIG from '../config/env.js';
import { AppError } from '../utils/errors.utils.js';
import logger from '../utils/logger.utils.js';
import { sendError } from '../utils/response.utils.js';

const DUPLICATE_KEY_CODE = 11000;

/**
 * Turns a Mongoose document-validation failure into field-level detail.
 * These only fire for writes that bypassed express-validator, so they are a
 * safety net rather than the primary validation path.
 */
function fromMongooseValidationError(error) {
  return {
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'Validation failed',
    errors: Object.values(error.errors).map((fieldError) => ({
      field: fieldError.path,
      message: fieldError.message,
    })),
  };
}

/** A malformed ObjectId in a URL is a client mistake, not a server fault. */
function fromCastError(error) {
  return {
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: `Invalid value for "${error.path}"`,
    errors: [{ field: error.path, message: `"${error.value}" is not a valid ${error.kind}` }],
  };
}

function fromDuplicateKeyError(error) {
  const [field] = Object.keys(error.keyValue ?? {});

  return {
    statusCode: HTTP_STATUS.CONFLICT,
    message: field ? `A record with this ${field} already exists` : 'Duplicate value',
    errors: field ? [{ field, message: `${field} must be unique` }] : [],
  };
}

/** Upload failures are the client's fault, so they get a 400 with the field. */
function fromMulterError(error) {
  const messages = {
    LIMIT_FILE_SIZE: 'The image is too large. Maximum size is 2 MB.',
    LIMIT_FILE_COUNT: 'Only one image may be uploaded at a time.',
    LIMIT_UNEXPECTED_FILE: `Unexpected file field "${error.field}". Use "avatar".`,
  };

  return {
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: messages[error.code] ?? 'The file could not be uploaded',
    errors: [{ field: error.field ?? 'avatar', message: messages[error.code] ?? error.message }],
  };
}

/**
 * Maps any thrown value onto an HTTP response shape.
 * Order matters: `AppError` is checked first because our own `ValidationError`
 * shares a class name with Mongoose's.
 */
function normalize(error) {
  if (error instanceof AppError) {
    return { statusCode: error.statusCode, message: error.message, errors: error.errors };
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return fromMongooseValidationError(error);
  }

  if (error instanceof mongoose.Error.CastError) {
    return fromCastError(error);
  }

  if (error?.code === DUPLICATE_KEY_CODE) {
    return fromDuplicateKeyError(error);
  }

  if (error instanceof multer.MulterError) {
    return fromMulterError(error);
  }

  // Thrown by express.json() when the request body is not parseable.
  if (error instanceof SyntaxError && 'body' in error) {
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Request body is not valid JSON',
      errors: [],
    };
  }

  return {
    statusCode: error?.statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message: error?.message ?? 'Internal server error',
    errors: [],
    isUnexpected: true,
  };
}

/**
 * Centralised error handler. Must be registered last, and must keep all four
 * parameters — Express identifies error middleware by arity.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, _next) {
  const { statusCode, message, errors, isUnexpected } = normalize(error);

  if (isUnexpected || statusCode >= HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, error);
  }

  // An unexpected failure may carry internals in its message, so replace it in
  // production. Deliberate AppErrors are always safe to show.
  const clientMessage =
    isUnexpected && CONFIG.IS_PRODUCTION ? 'Internal server error' : message;

  return sendError(res, {
    statusCode,
    message: clientMessage,
    errors,
    stack: CONFIG.IS_PRODUCTION ? undefined : error?.stack,
  });
}

export default errorHandler;

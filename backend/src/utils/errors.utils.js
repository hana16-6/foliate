import { HTTP_STATUS } from '../config/constants.js';

/**
 * Base class for every error this application throws on purpose.
 *
 * `isOperational` separates expected failures (bad input, missing record) from
 * genuine bugs. The error handler reports the former verbatim and hides the
 * latter behind a generic 500 in production.
 */
class AppError extends Error {
  /**
   * @param {string} message Safe to show the client.
   * @param {number} statusCode
   * @param {Array<{ field?: string, message: string }>} [errors] Field-level detail.
   */
  constructor(message, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, errors = []) {
    super(message);

    this.name = new.target.name;
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;

    Error.captureStackTrace(this, new.target);
  }
}

/** 400 — the request was understood but is not acceptable. */
class BadRequestError extends AppError {
  constructor(message = 'Bad request', errors = []) {
    super(message, HTTP_STATUS.BAD_REQUEST, errors);
  }
}

/** 400 — one or more fields failed validation. */
class ValidationError extends AppError {
  constructor(message = 'Validation failed', errors = []) {
    super(message, HTTP_STATUS.BAD_REQUEST, errors);
  }
}

/** 401 — missing, malformed, or expired credentials. */
class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required', errors = []) {
    super(message, HTTP_STATUS.UNAUTHORIZED, errors);
  }
}

/** 403 — authenticated, but not allowed to touch this resource. */
class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action', errors = []) {
    super(message, HTTP_STATUS.FORBIDDEN, errors);
  }
}

/** 404 — no such resource. */
class NotFoundError extends AppError {
  constructor(message = 'Resource not found', errors = []) {
    super(message, HTTP_STATUS.NOT_FOUND, errors);
  }
}

/** 409 — the request conflicts with the current state (duplicate email, ...). */
class ConflictError extends AppError {
  constructor(message = 'Resource already exists', errors = []) {
    super(message, HTTP_STATUS.CONFLICT, errors);
  }
}

export {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
};

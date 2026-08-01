/**
 * Application-wide constants.
 *
 * The operation vocabulary here is dictated by the frontend: `OperationType`
 * in `frontend/src/types/operation.d.ts` is the literal union
 * 'add' | 'subtract' | 'multiply' | 'divide'.
 */

const OPERATION_TYPES = Object.freeze({
  ADD: 'add',
  SUBTRACT: 'subtract',
  MULTIPLY: 'multiply',
  DIVIDE: 'divide',
});

const OPERATION_TYPE_VALUES = Object.freeze(Object.values(OPERATION_TYPES));

/** Symbols used in human-readable messages and auto-generated titles. */
const OPERATION_SYMBOLS = Object.freeze({
  [OPERATION_TYPES.ADD]: '+',
  [OPERATION_TYPES.SUBTRACT]: '-',
  [OPERATION_TYPES.MULTIPLY]: '*',
  [OPERATION_TYPES.DIVIDE]: '/',
});

const SORT_ORDERS = Object.freeze({ ASC: 'asc', DESC: 'desc' });

/** Whitelist of fields a client may sort discussions by. */
const DISCUSSION_SORT_FIELDS = Object.freeze(['updatedAt', 'createdAt', 'title', 'startingValue']);

const TOKEN_TYPES = Object.freeze({ ACCESS: 'access', REFRESH: 'refresh' });

const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
});

export {
  DISCUSSION_SORT_FIELDS,
  HTTP_STATUS,
  OPERATION_SYMBOLS,
  OPERATION_TYPE_VALUES,
  OPERATION_TYPES,
  SORT_ORDERS,
  TOKEN_TYPES,
};

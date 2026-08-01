import { validationResult } from 'express-validator';

import { ValidationError } from '../utils/errors.utils.js';

/**
 * Runs a set of express-validator chains and converts any failures into the
 * standard error envelope.
 *
 * Usage:
 *   router.post('/', validateRequest(createDiscussionRules), controller.create);
 *
 * @param {Array} validations express-validator chains.
 */
function validateRequest(validations) {
  return async function runValidations(req, _res, next) {
    // The chains are independent, so run them together rather than in series.
    await Promise.all(validations.map((validation) => validation.run(req)));

    const result = validationResult(req);

    if (result.isEmpty()) {
      return next();
    }

    // One message per field keeps the response readable; a single bad value
    // otherwise produces a message for every rule it violated.
    const errors = result.array({ onlyFirstError: true }).map((error) => ({
      field: error.type === 'field' ? error.path : undefined,
      message: error.msg,
    }));

    return next(new ValidationError('Validation failed', errors));
  };
}

export default validateRequest;

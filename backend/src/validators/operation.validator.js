import { body, param, query } from 'express-validator';

import { OPERATION_TYPE_VALUES, OPERATION_TYPES } from '../config/constants.js';
import CONFIG from '../config/env.js';

const operationIdRules = [
  param('operationId').isMongoId().withMessage('Operation id must be a valid identifier'),
];

const listOperationsRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be an integer of at least 1'),

  query('pageSize')
    .optional()
    .isInt({ min: 1, max: CONFIG.MAX_PAGE_SIZE })
    .withMessage(`Page size must be an integer between 1 and ${CONFIG.MAX_PAGE_SIZE}`),

  query('discussionId')
    .optional()
    .isMongoId()
    .withMessage('Discussion id must be a valid identifier'),

  query('userId').optional().isMongoId().withMessage('User id must be a valid identifier'),

  // The literal string "null" selects root operations.
  query('parentId')
    .optional()
    .custom((value) => value === 'null' || /^[a-f\d]{24}$/i.test(value))
    .withMessage('Parent id must be a valid identifier or the string "null"'),

  query('operationType')
    .optional()
    .isIn(OPERATION_TYPE_VALUES)
    .withMessage(`Operation type must be one of: ${OPERATION_TYPE_VALUES.join(', ')}`),
];

const createOperationRules = [
  body('discussionId')
    .exists()
    .withMessage('Discussion id is required')
    .bail()
    .isMongoId()
    .withMessage('Discussion id must be a valid identifier'),

  // A root operation is created by sending `parentId: null` or omitting it.
  body('parentId')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Parent id must be a valid identifier'),

  body('operationType')
    .exists()
    .withMessage('Operation type is required')
    .bail()
    .isIn(OPERATION_TYPE_VALUES)
    .withMessage(`Operation type must be one of: ${OPERATION_TYPE_VALUES.join(', ')}`),

  body('value')
    .exists()
    .withMessage('Value is required')
    .bail()
    .isFloat()
    .withMessage('Value must be a finite number')
    .bail()
    .custom((value, { req }) => {
      if (req.body.operationType === OPERATION_TYPES.DIVIDE && Number(value) === 0) {
        throw new Error('Cannot divide by zero');
      }

      return true;
    }),

  body('title')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
];

export default { createOperationRules, listOperationsRules, operationIdRules };

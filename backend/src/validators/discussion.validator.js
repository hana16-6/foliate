import { body, param, query } from 'express-validator';

import { DISCUSSION_SORT_FIELDS, SORT_ORDERS } from '../config/constants.js';
import CONFIG from '../config/env.js';

const discussionIdRules = [
  param('discussionId').isMongoId().withMessage('Discussion id must be a valid identifier'),
];

const listDiscussionsRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be an integer of at least 1'),

  query('pageSize')
    .optional()
    .isInt({ min: 1, max: CONFIG.MAX_PAGE_SIZE })
    .withMessage(`Page size must be an integer between 1 and ${CONFIG.MAX_PAGE_SIZE}`),

  query('title')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search term must be between 1 and 100 characters'),

  query('userId').optional().isMongoId().withMessage('User id must be a valid identifier'),

  query('sortBy')
    .optional()
    .isIn(DISCUSSION_SORT_FIELDS)
    .withMessage(`Sort field must be one of: ${DISCUSSION_SORT_FIELDS.join(', ')}`),

  query('sortOrder')
    .optional()
    .isIn(Object.values(SORT_ORDERS))
    .withMessage('Sort order must be either asc or desc'),
];

const createDiscussionRules = [
  body('title')
    .exists()
    .withMessage('Title is required')
    .bail()
    .isString()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Title must be between 3 and 100 characters'),

  body('startingValue')
    .exists()
    .withMessage('Starting value is required')
    .bail()
    // isFloat rejects NaN and Infinity, both of which would poison every
    // calculation performed against this discussion.
    .isFloat()
    .withMessage('Starting value must be a finite number'),
];

export default { createDiscussionRules, discussionIdRules, listDiscussionsRules };

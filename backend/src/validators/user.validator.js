import { body } from 'express-validator';

const updateMeRules = [
  body('name')
    .exists()
    .withMessage('Name is required')
    .bail()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
];

export default { updateMeRules };

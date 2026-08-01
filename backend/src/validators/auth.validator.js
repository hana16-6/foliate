import { body } from 'express-validator';

const MIN_PASSWORD_LENGTH = 6;

const registerRules = [
  body('name')
    .exists()
    .withMessage('Name is required')
    .bail()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),

  body('email')
    .exists()
    .withMessage('Email is required')
    .bail()
    .isEmail()
    .withMessage('Email must be a valid email address')
    .bail()
    .isLength({ max: 100 })
    .withMessage('Email must be at most 100 characters')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('password')
    .exists()
    .withMessage('Password is required')
    .bail()
    .isString()
    .isLength({ min: MIN_PASSWORD_LENGTH, max: 100 })
    .withMessage(`Password must be between ${MIN_PASSWORD_LENGTH} and 100 characters`),
];

const loginRules = [
  body('email')
    .exists()
    .withMessage('Email is required')
    .bail()
    .isEmail()
    .withMessage('Email must be a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('password').exists().withMessage('Password is required').bail().isString(),
];

const refreshTokenRules = [
  body('refreshToken')
    .exists()
    .withMessage('Refresh token is required')
    .bail()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Refresh token cannot be empty'),
];

export default { loginRules, refreshTokenRules, registerRules };

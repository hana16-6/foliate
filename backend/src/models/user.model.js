import bcrypt from 'bcrypt';
import mongoose from 'mongoose';

import CONFIG from '../config/env.js';
import { baseSchemaOptions } from '../utils/schema.utils.js';

const { Schema, model } = mongoose;

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must be at most 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [100, 'Email must be at most 100 characters'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      // Never loaded unless a query explicitly asks for it.
      select: false,
    },
    /**
     * Server-relative path to the uploaded avatar, e.g.
     * `/uploads/avatars/<uuid>.png`. Null when the user has no picture, in
     * which case the frontend falls back to their initial.
     */
    avatarUrl: {
      type: String,
      default: null,
    },
  },
  baseSchemaOptions(['password'])
);

/**
 * Discussions created by this user. Virtual rather than a stored array so the
 * two collections cannot drift apart.
 */
userSchema.virtual('discussions', {
  ref: 'Discussion',
  localField: '_id',
  foreignField: 'createdBy',
});

userSchema.virtual('operations', {
  ref: 'Operation',
  localField: '_id',
  foreignField: 'createdBy',
});

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    return next();
  }

  this.password = await bcrypt.hash(this.password, CONFIG.BCRYPT_SALT_ROUNDS);
  return next();
});

/**
 * @param {string} candidate Plain-text password from the login request.
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = function comparePassword(candidate) {
  // Guards against a document fetched without `.select('+password')`.
  if (!this.password) {
    throw new Error('comparePassword called on a user loaded without the password field');
  }

  return bcrypt.compare(candidate, this.password);
};

const User = model('User', userSchema);

export default User;

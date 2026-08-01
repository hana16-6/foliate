import mongoose from 'mongoose';

import { OPERATION_TYPE_VALUES } from '../config/constants.js';
import logger from '../utils/logger.utils.js';
import { baseSchemaOptions, finiteNumber } from '../utils/schema.utils.js';
import Discussion from './discussion.model.js';

const { Schema, model } = mongoose;

/**
 * One node in a discussion tree.
 *
 * `beforeValue` is the parent's `afterValue` (or the discussion's
 * `startingValue` for a root operation), and `afterValue` is the result of
 * applying `operationType` with `value`. Both are stored rather than derived so
 * the tree can be read without walking to the root on every request.
 */
const operationSchema = new Schema(
  {
    discussionId: {
      type: Schema.Types.ObjectId,
      ref: 'Discussion',
      required: [true, 'Discussion is required'],
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: 'Operation',
      default: null,
    },
    title: {
      type: String,
      trim: true,
      maxlength: [200, 'Title must be at most 200 characters'],
    },
    operationType: {
      type: String,
      required: [true, 'Operation type is required'],
      enum: {
        values: OPERATION_TYPE_VALUES,
        message: `Operation type must be one of: ${OPERATION_TYPE_VALUES.join(', ')}`,
      },
    },
    value: {
      type: Number,
      required: [true, 'Value is required'],
      validate: finiteNumber,
    },
    beforeValue: {
      type: Number,
      required: true,
      default: 0,
      validate: finiteNumber,
    },
    afterValue: {
      type: Number,
      required: true,
      default: 0,
      validate: finiteNumber,
    },
    depth: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Depth cannot be negative'],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
    },
  },
  baseSchemaOptions()
);

operationSchema.virtual('children', {
  ref: 'Operation',
  localField: '_id',
  foreignField: 'parentId',
});

/**
 * The frontend reads `operation.user.name` (`Operation` in
 * `frontend/src/types/operation.d.ts`), while the stored reference is
 * `createdBy`. This virtual bridges the two without duplicating the id.
 */
operationSchema.virtual('user', {
  ref: 'User',
  localField: 'createdBy',
  foreignField: '_id',
  justOne: true,
});

/** True for operations that hang directly off the discussion's starting value. */
operationSchema.virtual('isRoot').get(function isRoot() {
  return this.parentId === null || this.parentId === undefined;
});

/**
 * Any write to an operation counts as activity on its discussion. Failures are
 * logged rather than thrown: the operation itself is already persisted, and
 * rejecting the request over a timestamp would be worse than a stale sort key.
 */
operationSchema.post('save', async function touchDiscussion(document) {
  try {
    await Discussion.touch(document.discussionId);
  } catch (error) {
    logger.error(`Failed to bump updatedAt for discussion ${document.discussionId}`, error);
  }
});

// Building a tree fetches every operation in one discussion, ordered parents
// first; fetching children filters on parentId alone via the `children` virtual.
operationSchema.index({ discussionId: 1, parentId: 1 });
operationSchema.index({ discussionId: 1, depth: 1, createdAt: 1 });
operationSchema.index({ parentId: 1 });
operationSchema.index({ createdBy: 1, createdAt: -1 });

const Operation = model('Operation', operationSchema);

export default Operation;

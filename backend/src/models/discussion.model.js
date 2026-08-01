import mongoose from 'mongoose';

import { baseSchemaOptions, finiteNumber } from '../utils/schema.utils.js';

const { Schema, model } = mongoose;

/**
 * A discussion owns a starting value and a forest of operations.
 *
 * There is no persisted ROOT node: operations with `parentId: null` are the
 * roots of the tree and use `startingValue` as their `beforeValue`. The
 * `GET /api/discussions/:id/tree` endpoint synthesises a root wrapper in the
 * response only.
 */
const discussionSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title must be at most 100 characters'],
    },
    startingValue: {
      type: Number,
      required: [true, 'Starting value is required'],
      validate: finiteNumber,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
    },
  },
  baseSchemaOptions()
);

/**
 * Populate-only virtual matching `Discussion.operations` in
 * `frontend/src/types/discussion.d.ts`. The list endpoint populates it with
 * ids alone so cards can render an operation count cheaply.
 */
discussionSchema.virtual('operations', {
  ref: 'Operation',
  localField: '_id',
  foreignField: 'discussionId',
});

discussionSchema.virtual('operationsCount', {
  ref: 'Operation',
  localField: '_id',
  foreignField: 'discussionId',
  count: true,
});

/**
 * Bumps `updatedAt` without touching any other field, so a discussion sorts to
 * the top of the list whenever its tree changes. `timestamps: false` stops
 * Mongoose adding its own `updatedAt` to the same update document, which Mongo
 * would reject as a conflicting path.
 *
 * @param {import('mongoose').Types.ObjectId | string} discussionId
 */
discussionSchema.statics.touch = function touch(discussionId) {
  return this.updateOne(
    { _id: discussionId },
    { $set: { updatedAt: new Date() } },
    { timestamps: false }
  );
};

// Default listing: newest activity first, scoped per user on the "my
// discussions" view.
discussionSchema.index({ updatedAt: -1 });
discussionSchema.index({ createdBy: 1, updatedAt: -1 });

const Discussion = model('Discussion', discussionSchema);

export default Discussion;

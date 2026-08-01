import { DISCUSSION_SORT_FIELDS } from '../config/constants.js';
import { Discussion, Operation } from '../models/index.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.utils.js';
import { parsePagination, parseSort } from '../utils/pagination.utils.js';
import { escapeRegExp } from '../utils/string.utils.js';

/** Only the id is populated in list responses — cards just need a count. */
const OPERATION_ID_POPULATE = { path: 'operations', select: '_id' };

/**
 * Full operations for the detail view, ordered so parents precede children.
 * This array feeds `buildOperationTree()` on the frontend directly.
 */
const OPERATION_FULL_POPULATE = {
  path: 'operations',
  options: { sort: { depth: 1, createdAt: 1 } },
  populate: { path: 'user', select: 'name' },
};

/**
 * Paginated, searchable, sortable list of discussions.
 *
 * @param {object} query Raw `req.query`.
 * @returns {Promise<{ data: object[], total: number, page: number, pageSize: number }>}
 */
async function listDiscussions(query = {}) {
  const { page, pageSize, skip } = parsePagination(query);
  const filter = {};

  // Substring, case-insensitive — the same semantics as the frontend's
  // `title.toLowerCase().includes(...)` filter.
  if (query.title?.trim()) {
    filter.title = { $regex: escapeRegExp(query.title.trim()), $options: 'i' };
  }

  if (query.userId) {
    filter.createdBy = query.userId;
  }

  const sort = parseSort({
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
    allowedFields: DISCUSSION_SORT_FIELDS,
    defaultField: 'updatedAt',
  });

  // Count and page are independent — no reason to await them in series.
  const [total, discussions] = await Promise.all([
    Discussion.countDocuments(filter),
    Discussion.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(pageSize)
      .populate(OPERATION_ID_POPULATE)
      .populate({ path: 'createdBy', select: 'name' }),
  ]);

  return { data: discussions, total, page, pageSize };
}

/**
 * @param {string} discussionId
 * @param {{ withOperations?: boolean }} [options]
 * @throws {NotFoundError}
 */
async function getDiscussionById(discussionId, { withOperations = true } = {}) {
  const queryBuilder = Discussion.findById(discussionId).populate({
    path: 'createdBy',
    select: 'name',
  });

  if (withOperations) {
    queryBuilder.populate(OPERATION_FULL_POPULATE);
  }

  const discussion = await queryBuilder;

  if (!discussion) {
    throw new NotFoundError('Discussion not found');
  }

  return discussion;
}

/**
 * Creates an empty discussion. No root operation is persisted — operations
 * with `parentId: null` are the roots and read `startingValue` directly.
 *
 * @param {{ title: string, startingValue: number, userId: string }} input
 */
async function createDiscussion({ title, startingValue, userId }) {
  const discussion = await Discussion.create({
    title,
    startingValue: Number(startingValue),
    createdBy: userId,
  });

  // Re-read so the response matches the list/detail shape exactly.
  return discussion.populate({ path: 'createdBy', select: 'name' });
}

/**
 * Deletes a discussion and every operation inside it.
 *
 * @param {{ discussionId: string, userId: string }} input
 * @throws {NotFoundError|ForbiddenError}
 */
async function deleteDiscussion({ discussionId, userId }) {
  const discussion = await Discussion.findById(discussionId);

  if (!discussion) {
    throw new NotFoundError('Discussion not found');
  }

  if (String(discussion.createdBy) !== String(userId)) {
    throw new ForbiddenError('Only the author can delete this discussion');
  }

  // Children first: if the second delete fails the discussion survives with an
  // empty tree, which is recoverable. The reverse would orphan every operation.
  const { deletedCount } = await Operation.deleteMany({ discussionId });
  await discussion.deleteOne();

  return { deletedOperations: deletedCount };
}

export default {
  createDiscussion,
  deleteDiscussion,
  getDiscussionById,
  listDiscussions,
};

import { OPERATION_SYMBOLS, OPERATION_TYPES } from '../config/constants.js';
import CONFIG from '../config/env.js';
import { Discussion, Operation } from '../models/index.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors.utils.js';
import { parsePagination } from '../utils/pagination.utils.js';

const USER_POPULATE = { path: 'user', select: 'name' };

/**
 * Applies one operation to a value.
 *
 * @param {number} beforeValue
 * @param {string} operationType
 * @param {number} value
 * @returns {number}
 * @throws {BadRequestError} On division by zero or a non-finite result.
 */
function calculateResult(beforeValue, operationType, value) {
  let result;

  switch (operationType) {
    case OPERATION_TYPES.ADD:
      result = beforeValue + value;
      break;
    case OPERATION_TYPES.SUBTRACT:
      result = beforeValue - value;
      break;
    case OPERATION_TYPES.MULTIPLY:
      result = beforeValue * value;
      break;
    case OPERATION_TYPES.DIVIDE:
      // Also caught by the validator; repeated here so the service is safe to
      // call from the seed script and any future internal caller.
      if (value === 0) {
        throw new BadRequestError('Cannot divide by zero', [
          { field: 'value', message: 'Value must not be zero when dividing' },
        ]);
      }
      result = beforeValue / value;
      break;
    default:
      throw new BadRequestError(`Unsupported operation type: ${operationType}`);
  }

  // Overflow past Number.MAX_VALUE yields Infinity, which would corrupt every
  // descendant that reads this node's afterValue.
  if (!Number.isFinite(result)) {
    throw new BadRequestError('The result of this operation is not a finite number');
  }

  return result;
}

/** `MULTIPLY 3` — mirrors the auto-title the frontend's OperationModal builds. */
function buildDefaultTitle(operationType, value) {
  return `${operationType.toUpperCase()} ${value}`;
}

/**
 * Resolves the value an operation starts from: the parent's result, or the
 * discussion's starting value for a root operation.
 */
async function resolveContext({ discussionId, parentId }) {
  const discussion = await Discussion.findById(discussionId);

  if (!discussion) {
    throw new NotFoundError('Discussion not found');
  }

  if (!parentId) {
    return { discussion, parent: null, beforeValue: discussion.startingValue, depth: 0 };
  }

  const parent = await Operation.findById(parentId);

  if (!parent) {
    throw new NotFoundError('Parent operation not found');
  }

  if (String(parent.discussionId) !== String(discussion.id)) {
    throw new BadRequestError('The parent operation belongs to a different discussion', [
      { field: 'parentId', message: 'Parent must be in the same discussion' },
    ]);
  }

  const depth = parent.depth + 1;

  if (depth > CONFIG.MAX_TREE_DEPTH) {
    throw new BadRequestError(
      `Maximum tree depth of ${CONFIG.MAX_TREE_DEPTH} reached; this branch cannot grow further`,
      [{ field: 'parentId', message: 'Parent is already at the maximum depth' }]
    );
  }

  return { discussion, parent, beforeValue: parent.afterValue, depth };
}

/**
 * Creates a child node. The discussion's `updatedAt` is bumped by the model's
 * post-save hook.
 *
 * @param {object} input
 * @param {string} input.discussionId
 * @param {string|null} [input.parentId]
 * @param {string} input.operationType
 * @param {number} input.value
 * @param {string} [input.title]
 * @param {string} input.userId
 */
async function createOperation({ discussionId, parentId = null, operationType, value, title, userId }) {
  const numericValue = Number(value);
  const { beforeValue, depth } = await resolveContext({ discussionId, parentId });
  const afterValue = calculateResult(beforeValue, operationType, numericValue);

  const operation = await Operation.create({
    discussionId,
    parentId: parentId || null,
    operationType,
    value: numericValue,
    beforeValue,
    afterValue,
    depth,
    title: title?.trim() || buildDefaultTitle(operationType, numericValue),
    createdBy: userId,
  });

  return operation.populate(USER_POPULATE);
}

/**
 * @param {string} operationId
 * @throws {NotFoundError}
 */
async function getOperationById(operationId) {
  const operation = await Operation.findById(operationId).populate(USER_POPULATE);

  if (!operation) {
    throw new NotFoundError('Operation not found');
  }

  return operation;
}

/**
 * Flat, paginated list of operations. Pass `discussionId` to scope it to one
 * tree — this is the array the frontend's `buildOperationTree()` consumes.
 *
 * @param {object} query Raw `req.query`.
 */
async function listOperations(query = {}) {
  const { page, pageSize, skip } = parsePagination(query);
  const filter = {};

  if (query.discussionId) {
    filter.discussionId = query.discussionId;
  }

  if (query.operationType) {
    filter.operationType = query.operationType;
  }

  // Authored by one user, across every discussion.
  if (query.userId) {
    filter.createdBy = query.userId;
  }

  if (query.parentId === 'null') {
    filter.parentId = null;
  } else if (query.parentId) {
    filter.parentId = query.parentId;
  }

  const [total, operations] = await Promise.all([
    Operation.countDocuments(filter),
    Operation.find(filter)
      .sort({ depth: 1, createdAt: 1 })
      .skip(skip)
      .limit(pageSize)
      .populate(USER_POPULATE),
  ]);

  return { data: operations, total, page, pageSize };
}

/**
 * Collects every descendant id, one level at a time.
 *
 * A single query per level keeps this bounded by MAX_TREE_DEPTH round trips
 * regardless of how wide the tree is.
 *
 * @param {string} operationId
 * @returns {Promise<import('mongoose').Types.ObjectId[]>}
 */
async function collectDescendantIds(operationId) {
  const collected = [];
  let frontier = [operationId];

  while (frontier.length > 0) {
    const children = await Operation.find({ parentId: { $in: frontier } })
      .select('_id')
      .lean();

    if (children.length === 0) {
      break;
    }

    const childIds = children.map((child) => child._id);
    collected.push(...childIds);
    frontier = childIds;
  }

  return collected;
}

/**
 * Deletes an operation and its entire subtree. Removing a node without its
 * descendants would leave them pointing at a missing parent with a stale
 * `beforeValue`.
 *
 * @param {{ operationId: string, userId: string }} input
 * @throws {NotFoundError|ForbiddenError}
 */
async function deleteOperation({ operationId, userId }) {
  const operation = await Operation.findById(operationId);

  if (!operation) {
    throw new NotFoundError('Operation not found');
  }

  if (String(operation.createdBy) !== String(userId)) {
    throw new ForbiddenError('Only the author can delete this operation');
  }

  const descendantIds = await collectDescendantIds(operation._id);
  const { deletedCount } = await Operation.deleteMany({
    _id: { $in: [operation._id, ...descendantIds] },
  });

  // The post-save hook does not fire for deletes, so bump the parent
  // discussion explicitly.
  await Discussion.touch(operation.discussionId);

  return { deletedCount, deletedDescendants: descendantIds.length };
}

export default {
  calculateResult,
  createOperation,
  deleteOperation,
  getOperationById,
  listOperations,
};

export { buildDefaultTitle, calculateResult, OPERATION_SYMBOLS };

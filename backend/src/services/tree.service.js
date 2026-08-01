import { Discussion, Operation } from '../models/index.js';
import { NotFoundError } from '../utils/errors.utils.js';

/**
 * Builds the nested representation of a discussion tree.
 *
 * The whole tree is read in one query and assembled in memory. The alternative
 * — recursing with a query per node — costs O(nodes) round trips to render a
 * single page.
 */

/**
 * Flattens one document into the wire shape, matching `TreeOperation` in
 * `frontend/src/types/operation.d.ts`.
 */
function toNode(document) {
  return {
    id: String(document._id),
    discussionId: String(document.discussionId),
    parentId: document.parentId ? String(document.parentId) : null,
    title: document.title,
    operationType: document.operationType,
    value: document.value,
    beforeValue: document.beforeValue,
    afterValue: document.afterValue,
    depth: document.depth,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    user: document.user ? { id: String(document.user._id), name: document.user.name } : undefined,
    children: [],
  };
}

/**
 * Recursively attaches children to a node.
 *
 * Depth is capped by `MAX_TREE_DEPTH` at write time, so recursion cannot blow
 * the stack on data this API produced.
 *
 * @param {object} node
 * @param {Map<string, object[]>} childrenByParent
 */
function attachChildren(node, childrenByParent) {
  const children = childrenByParent.get(node.id) ?? [];

  node.children = children.map((child) => attachChildren(child, childrenByParent));

  return node;
}

/**
 * @param {object[]} documents Every operation in one discussion.
 * @returns {object[]} Roots, each with a fully nested `children` array.
 */
function buildTree(documents) {
  const nodes = documents.map(toNode);
  const childrenByParent = new Map();
  const roots = [];

  for (const node of nodes) {
    if (node.parentId === null) {
      roots.push(node);
      continue;
    }

    const siblings = childrenByParent.get(node.parentId);

    if (siblings) {
      siblings.push(node);
    } else {
      childrenByParent.set(node.parentId, [node]);
    }
  }

  // A node whose parent was deleted out from under it would never be reached
  // from a root. Deletes cascade, so this should stay empty — promote any
  // stragglers rather than silently dropping them from the response.
  const reachable = new Set();

  const tree = roots.map((root) => attachChildren(root, childrenByParent));

  const markReachable = (node) => {
    reachable.add(node.id);
    node.children.forEach(markReachable);
  };

  tree.forEach(markReachable);

  for (const node of nodes) {
    if (!reachable.has(node.id)) {
      tree.push(attachChildren(node, childrenByParent));
    }
  }

  return tree;
}

/**
 * @param {string} discussionId
 * @throws {NotFoundError}
 */
async function getDiscussionTree(discussionId) {
  const discussion = await Discussion.findById(discussionId);

  if (!discussion) {
    throw new NotFoundError('Discussion not found');
  }

  const documents = await Operation.find({ discussionId })
    .sort({ depth: 1, createdAt: 1 })
    .populate({ path: 'user', select: 'name' });

  const operations = buildTree(documents);

  return {
    id: String(discussion._id),
    title: discussion.title,
    startingValue: discussion.startingValue,
    createdAt: discussion.createdAt,
    updatedAt: discussion.updatedAt,
    totalOperations: documents.length,
    maxDepth: documents.reduce((max, document) => Math.max(max, document.depth), 0),
    operations,
  };
}

export default { buildTree, getDiscussionTree };
export { buildTree };

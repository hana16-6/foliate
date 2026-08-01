import { HTTP_STATUS } from '../config/constants.js';
import discussionService from '../services/discussion.service.js';
import treeService from '../services/tree.service.js';
import { sendPaginated, sendSuccess } from '../utils/response.utils.js';

/** GET /api/discussions */
async function list(req, res) {
  const { data, total, page, pageSize } = await discussionService.listDiscussions(req.query);

  return sendPaginated(res, { data, total, page, pageSize });
}

/** GET /api/discussions/:discussionId */
async function getById(req, res) {
  const discussion = await discussionService.getDiscussionById(req.params.discussionId);

  return sendSuccess(res, { data: discussion });
}

/** GET /api/discussions/:discussionId/tree */
async function getTree(req, res) {
  const tree = await treeService.getDiscussionTree(req.params.discussionId);

  return sendSuccess(res, { data: tree });
}

/** POST /api/discussions */
async function create(req, res) {
  const { title, startingValue } = req.body;

  const discussion = await discussionService.createDiscussion({
    title,
    startingValue,
    userId: req.user.id,
  });

  return sendSuccess(res, {
    data: discussion,
    message: 'Discussion created',
    statusCode: HTTP_STATUS.CREATED,
  });
}

/** DELETE /api/discussions/:discussionId */
async function remove(req, res) {
  const result = await discussionService.deleteDiscussion({
    discussionId: req.params.discussionId,
    userId: req.user.id,
  });

  return sendSuccess(res, { data: result, message: 'Discussion deleted' });
}

export default { create, getById, getTree, list, remove };

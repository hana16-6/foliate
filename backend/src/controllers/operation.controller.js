import { HTTP_STATUS } from '../config/constants.js';
import operationService from '../services/operation.service.js';
import { sendPaginated, sendSuccess } from '../utils/response.utils.js';

/** GET /api/operations */
async function list(req, res) {
  const { data, total, page, pageSize } = await operationService.listOperations(req.query);

  return sendPaginated(res, { data, total, page, pageSize });
}

/** GET /api/operations/:operationId */
async function getById(req, res) {
  const operation = await operationService.getOperationById(req.params.operationId);

  return sendSuccess(res, { data: operation });
}

/** POST /api/operations */
async function create(req, res) {
  const { discussionId, parentId, operationType, value, title } = req.body;

  const operation = await operationService.createOperation({
    discussionId,
    parentId,
    operationType,
    value,
    title,
    userId: req.user.id,
  });

  return sendSuccess(res, {
    data: operation,
    message: 'Operation created',
    statusCode: HTTP_STATUS.CREATED,
  });
}

/** DELETE /api/operations/:operationId */
async function remove(req, res) {
  const result = await operationService.deleteOperation({
    operationId: req.params.operationId,
    userId: req.user.id,
  });

  return sendSuccess(res, { data: result, message: 'Operation deleted' });
}

export default { create, getById, list, remove };

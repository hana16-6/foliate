import { apiClient } from './client';

interface OperationFilterParams extends BaseFilterParams {
  discussionId?: string;
  /** Operations authored by one user, across every discussion. */
  userId?: string;
  operationType?: OperationType;
  /** The literal string 'null' selects root operations. */
  parentId?: string;
}

const operationApi = {
  list(filters: OperationFilterParams = {}) {
    return apiClient.get<PaginatedResponse<Operation>>('/operations', {
      page: filters.page,
      pageSize: filters.pageSize,
      discussionId: filters.discussionId,
      userId: filters.userId,
      operationType: filters.operationType,
      parentId: filters.parentId,
    });
  },

  async getById(operationId: string): Promise<Operation> {
    const response = await apiClient.get<ApiResponse<Operation>>(`/operations/${operationId}`);

    return response.data;
  },

  async create(payload: CreateOperationPayload): Promise<Operation> {
    const response = await apiClient.post<ApiResponse<Operation>>('/operations', payload);

    return response.data;
  },

  remove(operationId: string) {
    return apiClient.delete<ApiResponse<{ deletedCount: number; deletedDescendants: number }>>(
      `/operations/${operationId}`
    );
  },
};

export default operationApi;
export type { OperationFilterParams };

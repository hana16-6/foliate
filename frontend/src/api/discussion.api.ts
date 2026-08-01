import { apiClient } from './client';

const discussionApi = {
  list(filters: DiscussionFilterParams = {}) {
    return apiClient.get<PaginatedResponse<Discussion>>('/discussions', {
      page: filters.page,
      pageSize: filters.pageSize,
      title: filters.title,
      userId: filters.userId,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
    });
  },

  async getById(discussionId: string): Promise<DiscussionDetail> {
    const response = await apiClient.get<ApiResponse<DiscussionDetail>>(
      `/discussions/${discussionId}`
    );

    return response.data;
  },

  async getTree(discussionId: string): Promise<DiscussionTreeResponse> {
    const response = await apiClient.get<ApiResponse<DiscussionTreeResponse>>(
      `/discussions/${discussionId}/tree`
    );

    return response.data;
  },

  async create(payload: CreateDiscussionPayload): Promise<Discussion> {
    const response = await apiClient.post<ApiResponse<Discussion>>('/discussions', payload);

    return response.data;
  },

  remove(discussionId: string) {
    return apiClient.delete<ApiResponse<{ deletedOperations: number }>>(
      `/discussions/${discussionId}`
    );
  },
};

export default discussionApi;

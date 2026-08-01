import { apiClient } from './client';

const userApi = {
  async updateProfile(name: string): Promise<AuthenticatedUser> {
    const response = await apiClient.patch<ApiResponse<AuthenticatedUser>>('/users/me', { name });

    return response.data;
  },

  /** Uploads a new profile picture. The server replaces and deletes the old file. */
  async uploadAvatar(file: File): Promise<AuthenticatedUser> {
    const formData = new FormData();
    formData.append('avatar', file);

    const response = await apiClient.post<ApiResponse<AuthenticatedUser>>(
      '/users/me/avatar',
      formData
    );

    return response.data;
  },

  async removeAvatar(): Promise<AuthenticatedUser> {
    const response = await apiClient.delete<ApiResponse<AuthenticatedUser>>('/users/me/avatar');

    return response.data;
  },
};

export default userApi;

import { apiClient, tokenStorage } from './client';

const authApi = {
  async login(payload: LoginRequestPayload): Promise<AuthResponse> {
    const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', payload, {
      auth: false,
    });

    tokenStorage.save(response.data);

    return response.data;
  },

  async register(payload: RegisterRequestPayload): Promise<AuthResponse> {
    const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', payload, {
      auth: false,
    });

    tokenStorage.save(response.data);

    return response.data;
  },

  async me(): Promise<AuthenticatedUser> {
    const response = await apiClient.get<ApiResponse<AuthenticatedUser>>('/auth/me');

    return response.data;
  },

  logout() {
    // Tokens are stateless, so signing out is purely a client-side discard.
    tokenStorage.clear();
  },
};

export default authApi;

interface AuthenticatedUser extends BaseEntity {
  name: string;
  email: string;
  /** Server-relative path such as `/uploads/avatars/<uuid>.png`, or null. */
  avatarUrl?: string | null;
  /** Populated by `GET /api/auth/me` only — absent on login/register. */
  operations?: DiscussionOperation[];
  discussions?: DiscussionOperation[];
}

interface LoginFormFields {
  email: string;
  password: string;
}

interface LoginRequestPayload {
  email: string;
  password: string;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
}

interface RegisterRequestPayload {
  name: string;
  email: string;
  password: string;
}

interface RegisterFormFields {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

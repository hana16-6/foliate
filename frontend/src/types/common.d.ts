type Maybe<T> = T | undefined;

interface BaseEntity {
  /** MongoDB ObjectId, serialised by the API as a 24-character hex string. */
  id: string;
  createdAt: string;
  updatedAt: string;
}

interface BaseFilterParams {
  page?: number;
  pageSize?: number;
}

/** `{ success, message?, data }` — the envelope every endpoint returns. */
interface ApiResponse<T> {
  success: true;
  message?: string;
  data: T;
}

interface ApiFieldError {
  field?: string;
  message: string;
}

interface ApiErrorBody {
  success: false;
  message: string;
  errors: ApiFieldError[];
}

interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/** List endpoints add a `meta` sibling alongside `data`. */
interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}

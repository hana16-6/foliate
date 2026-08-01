interface DiscussionOperation {
  id: string;
}

interface DiscussionAuthor {
  id: string;
  name: string;
}

/**
 * Shape returned by `GET /api/discussions`. The list populates operation ids
 * only — cards just need the count.
 */
interface Discussion {
  id: string;
  title: string;
  startingValue: number;
  createdAt: string;
  updatedAt: string;
  operations: DiscussionOperation[];
  createdBy?: DiscussionAuthor;
}

/**
 * Shape returned by `GET /api/discussions/:id`, which populates the full
 * operations array ordered parents-first.
 */
interface DiscussionDetail extends Omit<Discussion, 'operations'> {
  operations: Operation[];
}

interface DiscussionFormFields {
  title: string;
  initialValue: number;
}

interface CreateDiscussionPayload {
  title: string;
  startingValue: number;
}

type DiscussionSortField = 'updatedAt' | 'createdAt' | 'title' | 'startingValue';

interface DiscussionFilterParams extends BaseFilterParams {
  title?: string;
  /** Restrict to discussions created by one user. */
  userId?: string;
  sortBy?: DiscussionSortField;
  sortOrder?: 'asc' | 'desc';
}

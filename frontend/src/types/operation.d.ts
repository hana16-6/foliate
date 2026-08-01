type OperationType = 'add' | 'subtract' | 'multiply' | 'divide';

interface OperationFormFields {
  value: number;
  title?: string;
}

interface OperationUser {
  id?: string;
  name: string;
}

interface Operation {
  id: string;
  discussionId?: string;
  /** `null` marks a root operation, which reads the discussion's startingValue. */
  parentId: string | null;
  title?: string;
  operationType: OperationType;
  value: number;
  beforeValue: number;
  afterValue: number;
  depth?: number;
  createdAt?: string;
  updatedAt: string;
  user?: OperationUser;
}

interface TreeOperation {
  id: string;
  parentId: string | null;
  title?: string;
  beforeValue: number;
  value: number;
  afterValue: number;
  operationType: OperationType;
  depth?: number;
  updatedAt: string;
  user?: OperationUser;
  children: TreeOperation[];
}

interface CreateOperationPayload {
  discussionId: string;
  parentId: string | null;
  operationType: OperationType;
  value: number;
  title?: string;
}

/** Shape of `GET /api/discussions/:id/tree`. */
interface DiscussionTreeResponse {
  id: string;
  title: string;
  startingValue: number;
  createdAt: string;
  updatedAt: string;
  totalOperations: number;
  maxDepth: number;
  operations: TreeOperation[];
}

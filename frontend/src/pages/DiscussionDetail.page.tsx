import discussionApi from '@/api/discussion.api';
import operationApi from '@/api/operation.api';
import { SITEMAP } from '@/apps/config';
import DiscussionTree from '@/components/DiscussionTree';
import OperationModal from '@/components/OperationModal';
import TreeVisualization from '@/components/TreeVisualization';
import Container from '@/components/common/Container';
import Loader from '@/components/common/Loader';
import useApiMessage from '@/hooks/useApiMessage';
import { buildOperationTree } from '@/utils/tree.utils';
import { Button, Card, Empty, Result, Segmented, Space, Typography } from 'antd';
import { ArrowLeft, Calculator, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

export default function DiscussionDetailPage() {
  const { discussionId } = useParams();

  const [discussion, setDiscussion] = useState<Maybe<DiscussionDetail>>(undefined);
  const [operations, setOperations] = useState<Operation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewMode, setViewMode] = useState<'timeline' | 'tree'>('timeline');
  const [selectedParentId, setSelectedParentId] = useState<string | null>(null);

  const { displayError, displaySuccess } = useApiMessage();

  const fetchDiscussion = useCallback(async () => {
    if (!discussionId) {
      return;
    }

    setIsLoading(true);

    try {
      // The detail endpoint returns the discussion and its full operation list
      // in one round trip.
      const detail = await discussionApi.getById(discussionId);

      setDiscussion(detail);
      setOperations(detail.operations ?? []);
      setLoadFailed(false);
    } catch (error) {
      displayError(error, 'Unable to load this discussion');
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discussionId]);

  useEffect(() => {
    fetchDiscussion();
  }, [fetchDiscussion]);

  const operationTree = useMemo(() => buildOperationTree(operations), [operations]);

  const startingValue = discussion?.startingValue ?? 0;

  // "Current" is the result of the most recently created operation; a tree has
  // no single running total.
  const latestValue = operations.length > 0 ? operations[operations.length - 1].afterValue : startingValue;

  const handleAddRootOperation = () => {
    setSelectedParentId(null);
    setIsModalOpen(true);
  };

  const handleAddChildOperation = (parentId: string) => {
    setSelectedParentId(parentId);
    setIsModalOpen(true);
  };

  const handleOperationSubmit = async (type: OperationType, value: number, title?: string) => {
    if (!discussionId) {
      return;
    }

    setIsSubmitting(true);

    try {
      const created = await operationApi.create({
        discussionId,
        parentId: selectedParentId,
        operationType: type,
        value,
        title: title?.trim() || undefined,
      });

      // The server computes beforeValue/afterValue/depth, so append what it
      // returned rather than recomputing locally.
      setOperations((previous) => [...previous, created]);
      setIsModalOpen(false);
      setSelectedParentId(null);
      displaySuccess('Operation added');
    } catch (error) {
      displayError(error, 'Unable to add the operation');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteOperation = async (operationId: string) => {
    try {
      const response = await operationApi.remove(operationId);

      displaySuccess(
        response.data.deletedDescendants > 0
          ? `Deleted the operation and ${response.data.deletedDescendants} descendant(s)`
          : 'Operation deleted'
      );

      // A delete cascades through the subtree, so re-read instead of pruning
      // the local array by hand.
      fetchDiscussion();
    } catch (error) {
      displayError(error, 'Unable to delete the operation');
    }
  };

  const getModalCurrentValue = () => {
    if (selectedParentId === null) {
      return startingValue;
    }

    return operations.find((op) => op.id === selectedParentId)?.afterValue ?? startingValue;
  };

  if (isLoading) {
    return <Loader />;
  }

  if (loadFailed || !discussion) {
    return (
      <Container className="py-8">
        <Result
          status="404"
          title="Discussion unavailable"
          subTitle="It may have been deleted, or the link is wrong."
          extra={
            <Link to={SITEMAP.homepage.path}>
              <Button type="primary">Back to discussions</Button>
            </Link>
          }
        />
      </Container>
    );
  }

  return (
    <div className="min-h-screen">
      <OperationModal
        open={isModalOpen}
        currentValue={getModalCurrentValue()}
        isSubmitting={isSubmitting}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedParentId(null);
        }}
        onSubmit={handleOperationSubmit}
      />
      <Container className="py-8 mx-10">
        <Link to={SITEMAP.homepage.path}>
          <Button type="text" icon={<ArrowLeft size={16} />} className="mb-4">
            Back to discussions
          </Button>
        </Link>

        <div className="flex items-start justify-between gap-4">
          <div>
            <Typography.Title level={2} style={{ marginBottom: 6 }}>
              {discussion.title}
            </Typography.Title>
            <Space size="small" className="text-gray-500">
              <Calculator size={16} />
              <Typography.Text type="secondary">
                Initial: {startingValue.toFixed(2)}
              </Typography.Text>
              <Typography.Text type="secondary">•</Typography.Text>
              <Typography.Text type="secondary">Latest: {latestValue.toFixed(2)}</Typography.Text>
              <Typography.Text type="secondary">•</Typography.Text>
              <Typography.Text type="secondary">{operations.length} operations</Typography.Text>
            </Space>
          </div>
          <Space>
            <Button type="primary" icon={<Plus size={16} />} onClick={handleAddRootOperation}>
              Add Root Operation
            </Button>
          </Space>
        </div>

        <div className="mt-6">
          <Card className="discussion-panel" styles={{ body: { padding: 24 } }}>
            <div className="flex justify-center mb-4">
              <Segmented
                options={['Timeline View', 'Tree View']}
                value={viewMode === 'timeline' ? 'Timeline View' : 'Tree View'}
                onChange={(value) => setViewMode(value === 'Timeline View' ? 'timeline' : 'tree')}
              />
            </div>

            {operations.length === 0 && (
              <Empty
                description={
                  <Space direction="vertical" size="small">
                    <Typography.Title level={4}>No operations yet</Typography.Title>
                    <Typography.Text type="secondary">
                      Add a root operation to start branching from {startingValue.toFixed(2)}.
                    </Typography.Text>
                  </Space>
                }
              >
                <Button type="primary" icon={<Plus size={16} />} onClick={handleAddRootOperation}>
                  Add Root Operation
                </Button>
              </Empty>
            )}

            {operations.length > 0 &&
              (viewMode === 'timeline' ? (
                <DiscussionTree
                  operations={operationTree}
                  onAddChild={handleAddChildOperation}
                  onDelete={handleDeleteOperation}
                />
              ) : (
                <TreeVisualization
                  operations={operations}
                  onAddChild={handleAddChildOperation}
                  onDelete={handleDeleteOperation}
                />
              ))}
          </Card>
        </div>
      </Container>
    </div>
  );
}

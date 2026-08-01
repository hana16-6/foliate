import discussionApi from '@/api/discussion.api';
import CreateDiscussionModal from '@/components/CreateDiscussionModal';
import DiscussionCard from '@/components/DiscussionCard';
import Container from '@/components/common/Container';
import SearchInput from '@/components/common/SearchInput';
import useApiMessage from '@/hooks/useApiMessage';
import { Button, Card, Col, Empty, Pagination, Row, Skeleton, Space, Typography } from 'antd';
import { MessageSquare, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

const PAGE_SIZE = 9;
const SEARCH_DEBOUNCE_MS = 350;

export default function HomePage() {
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchValue, setSearchValue] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const { displayError, displaySuccess } = useApiMessage();

  // Searching is done by the API, so hold off until the user stops typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(searchValue.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchValue]);

  const fetchDiscussions = useCallback(async () => {
    setIsLoading(true);

    try {
      const response = await discussionApi.list({
        page,
        pageSize: PAGE_SIZE,
        // The API rejects a 1-2 character search term; treat it as no filter.
        title: appliedSearch.length >= 3 ? appliedSearch : undefined,
        sortBy: 'updatedAt',
        sortOrder: 'desc',
      });

      setDiscussions(response.data);
      setTotal(response.meta.total);
    } catch (error) {
      displayError(error, 'Unable to load discussions');
      setDiscussions([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
    // displayError comes from antd's App context and is stable enough to omit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, appliedSearch]);

  useEffect(() => {
    fetchDiscussions();
  }, [fetchDiscussions]);

  const onCreateDiscussion = () => {
    // Re-read rather than prepending, so ordering and paging stay authoritative.
    setPage(1);
    fetchDiscussions();
  };

  const onDeleteDiscussion = async (discussion: Discussion) => {
    try {
      await discussionApi.remove(discussion.id);
      displaySuccess('Discussion deleted');

      // Stepping back a page avoids landing on an empty last page.
      if (discussions.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        fetchDiscussions();
      }
    } catch (error) {
      displayError(error, 'Unable to delete the discussion');
    }
  };

  const hasSearch = appliedSearch.length >= 3;

  return (
    <div className="min-h-screen">
      <Container className="py-8 mx-10">
        <div className="md:flex items-center justify-between mb-8">
          <div className="mb-3 md:mb-3">
            <Space align="center">
              <MessageSquare className="h-10 w-10 text-aurora" />
              <Typography.Title level={1} style={{ margin: 0 }}>
                Discussion Trees
              </Typography.Title>
            </Space>

            <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
              Create and explore mathematical operation discussions
            </Typography.Text>
          </div>

          <Space>
            <Button
              size="large"
              type="primary"
              onClick={() => setIsDialogOpen(true)}
              icon={<Plus className="h-5 w-5" />}
            >
              New Discussion
            </Button>
          </Space>
        </div>

        <Card>
          <div className="mb-6">
            <SearchInput
              value={searchValue}
              onChange={setSearchValue}
              placeholder="Search discussions (at least 3 characters)..."
            />
          </div>
          {isLoading && <Skeleton active />}

          {!isLoading && total === 0 && !hasSearch && (
            <div className="text-center py-16">
              <Empty
                image={<MessageSquare className="h-16 w-16 mx-auto" style={{ color: '#d9d9d9' }} />}
                description={
                  <Space direction="vertical" size="small">
                    <Typography.Title level={3}>No discussions yet</Typography.Title>
                    <Typography.Text type="secondary">
                      Create your first discussion to start exploring mathematical operations
                    </Typography.Text>
                  </Space>
                }
              >
                <Button
                  size="large"
                  type="primary"
                  onClick={() => setIsDialogOpen(true)}
                  icon={<Plus className="h-5 w-5" />}
                >
                  Create First Discussion
                </Button>
              </Empty>
            </div>
          )}

          {!isLoading && discussions.length === 0 && hasSearch && (
            <div className="text-center py-12">
              <Empty
                description={
                  <Space direction="vertical" size="small">
                    <Typography.Title level={4}>No results</Typography.Title>
                    <Typography.Text type="secondary">Try a different search term.</Typography.Text>
                  </Space>
                }
              />
            </div>
          )}

          {!isLoading && discussions.length > 0 && (
            <>
              <Row gutter={[16, 16]} justify="center">
                {discussions.map((discussion) => (
                  <Col xs={24} md={12} lg={8} key={discussion.id}>
                    <DiscussionCard discussion={discussion} onDelete={onDeleteDiscussion} />
                  </Col>
                ))}
              </Row>

              {total > PAGE_SIZE && (
                <div className="flex justify-center mt-8">
                  <Pagination
                    current={page}
                    pageSize={PAGE_SIZE}
                    total={total}
                    showSizeChanger={false}
                    onChange={setPage}
                  />
                </div>
              )}
            </>
          )}
        </Card>
      </Container>

      <CreateDiscussionModal
        isOpen={isDialogOpen}
        setIsOpen={setIsDialogOpen}
        onCreateDiscussion={onCreateDiscussion}
      />
    </div>
  );
}

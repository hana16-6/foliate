import discussionApi from '@/api/discussion.api';
import operationApi from '@/api/operation.api';
import userApi from '@/api/user.api';
import Container from '@/components/common/Container';
import Loader from '@/components/common/Loader';
import AuthContext from '@/context/auth.context';
import useApiMessage from '@/hooks/useApiMessage';
import ENV from '@/utils/env.utils';
import { resolveAssetURL } from '@/utils/url.utils';
import { Avatar, Button, Card, Col, Empty, Popconfirm, Row, Space, Typography, Upload } from 'antd';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { Calendar, Camera, GitBranch, Home, Layers, MessageSquare, Trash2 } from 'lucide-react';
import { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

dayjs.extend(relativeTime);

// One page is enough for a personal timeline; the API caps pageSize at 100.
const MAX_DISCUSSIONS = 100;

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/gif';

export default function PortfolioPage() {
  const { user, setUser } = useContext(AuthContext);
  const { displayError, displaySuccess } = useApiMessage();
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [authoredCount, setAuthoredCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      return;
    }

    const fetchPortfolio = async () => {
      setIsLoading(true);

      try {
        // The authored count is read from the API rather than from the cached
        // auth user, whose populated arrays go stale as soon as anything is
        // added. pageSize 1 keeps it to a count query plus one document.
        const [discussionsResponse, authoredResponse] = await Promise.all([
          discussionApi.list({
            userId: user.id,
            pageSize: MAX_DISCUSSIONS,
            sortBy: 'updatedAt',
            sortOrder: 'desc',
          }),
          operationApi.list({ userId: user.id, pageSize: 1 }),
        ]);

        setDiscussions(discussionsResponse.data);
        setAuthoredCount(authoredResponse.meta.total);
      } catch (error) {
        displayError(error, 'Unable to load your portfolio');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPortfolio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const stats = useMemo(() => {
    const totalOperations = discussions.reduce(
      (sum, discussion) => sum + discussion.operations.length,
      0
    );

    return [
      {
        label: 'Total Discussions',
        value: discussions.length,
        icon: <MessageSquare size={16} className="text-aurora" />,
      },
      {
        label: 'Operations in Them',
        value: totalOperations,
        icon: <GitBranch size={16} className="text-aurora" />,
      },
      {
        // Every operation this user authored, including ones inside other
        // people's discussions.
        label: 'Operations You Added',
        value: authoredCount,
        icon: <Layers size={16} className="text-aurora" />,
      },
    ];
  }, [discussions, authoredCount]);

  /**
   * antd's Upload is used purely as a file picker: `beforeUpload` returns
   * false so it never issues its own request, and we post through the shared
   * API client instead (which attaches the auth header and refresh handling).
   */
  const handleAvatarSelected = async (file: File) => {
    if (file.size > MAX_AVATAR_BYTES) {
      displayError(new Error('The image must be 2 MB or smaller'));
      return false;
    }

    setIsUploadingAvatar(true);

    try {
      setUser(await userApi.uploadAvatar(file));
      displaySuccess('Profile picture updated');
    } catch (error) {
      displayError(error, 'Unable to upload the picture');
    } finally {
      setIsUploadingAvatar(false);
    }

    return false;
  };

  const handleAvatarRemoved = async () => {
    setIsUploadingAvatar(true);

    try {
      setUser(await userApi.removeAvatar());
      displaySuccess('Profile picture removed');
    } catch (error) {
      displayError(error, 'Unable to remove the picture');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  if (!user) {
    return null;
  }

  const avatarSource = resolveAssetURL(user.avatarUrl, ENV.SERVER_URL);

  return (
    <div className="min-h-screen">
      <Container className="py-8 mx-10">
        <Card className="mb-6">
          <Space size="large" align="start">
            <Avatar size={72} src={avatarSource}>
              {user.name.charAt(0).toUpperCase()}
            </Avatar>
            <div>
              <Typography.Title level={5} style={{ marginBottom: 0 }}>
                {user.name}
              </Typography.Title>
              <Typography.Text type="secondary" className="block">
                {user.email}
              </Typography.Text>
              <Space size="small" className="text-gray-500 mt-1">
                <Calendar size={14} />
                <Typography.Text type="secondary">
                  Member since {dayjs(user.createdAt).format('MMM YYYY')}
                </Typography.Text>
              </Space>

              <Space size="small" className="mt-3">
                <Upload
                  accept={ACCEPTED_IMAGE_TYPES}
                  showUploadList={false}
                  maxCount={1}
                  beforeUpload={handleAvatarSelected}
                >
                  <Button className="ml-2" icon={<Camera size={16} />} loading={isUploadingAvatar}>
                    {user.avatarUrl ? 'Change photo' : 'Upload photo'}
                  </Button>
                </Upload>

                {user.avatarUrl && (
                  <Popconfirm
                    title="Remove your profile picture?"
                    okText="Remove"
                    okButtonProps={{ danger: true }}
                    onConfirm={handleAvatarRemoved}
                  >
                    <Button danger type="text" icon={<Trash2 size={16} />} />
                  </Popconfirm>
                )}
              </Space>

              <Typography.Text type="secondary" className="block mt-2 text-xs">
                JPEG, PNG, WebP or GIF, up to 2 MB.
              </Typography.Text>
            </div>
          </Space>
        </Card>

        <Row gutter={[16, 16]} className="mb-6">
          {stats.map((stat) => (
            <Col xs={24} md={8} key={stat.label}>
              <Card>
                <Space size="small" align="center">
                  {stat.icon}
                  <Typography.Text type="secondary">{stat.label}</Typography.Text>
                </Space>
                <Typography.Title level={4} style={{ marginTop: 8 }}>
                  {isLoading ? '—' : stat.value}
                </Typography.Title>
              </Card>
            </Col>
          ))}
        </Row>

        <Card>
          <Space size="small" align="center" className="mb-4">
            <Home size={16} />
            <Typography.Text strong>Discussion Timeline</Typography.Text>
          </Space>

          {isLoading && <Loader />}

          {!isLoading && discussions.length === 0 && (
            <Empty description="You have not created any discussions yet." />
          )}

          {!isLoading && discussions.length > 0 && (
            <Row gutter={[16, 16]}>
              {discussions.map((discussion) => (
                <Col xs={24} key={discussion.id}>
                  <div className="flex items-start gap-4">
                    <Typography.Text type="secondary" style={{ minWidth: 96 }}>
                      {dayjs(discussion.createdAt).format('MMM D, YYYY')}
                    </Typography.Text>
                    <Link to={`/discussions/${discussion.id}`} className="flex-1">
                      <Card className="hover:border-aurora! transition-all duration-300">
                        <div className="flex items-center justify-between">
                          <div>
                            <Typography.Text strong>{discussion.title}</Typography.Text>
                            <div className="flex items-center gap-2 mt-1">
                              <MessageSquare size={14} className="text-aurora" />
                              <Typography.Text className="!font-mono">
                                {discussion.startingValue.toFixed(2)}
                              </Typography.Text>
                              <Typography.Text type="secondary">
                                Updated {dayjs(discussion.updatedAt).fromNow()}
                              </Typography.Text>
                            </div>
                          </div>
                          <div className="text-right">
                            <Typography.Text type="secondary" className="block">
                              Operations
                            </Typography.Text>
                            <Typography.Text strong className="text-aurora">
                              {discussion.operations.length}
                            </Typography.Text>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  </div>
                </Col>
              ))}
            </Row>
          )}
        </Card>
      </Container>
    </div>
  );
}

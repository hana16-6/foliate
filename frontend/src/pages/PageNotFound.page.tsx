import { SITEMAP } from '@/apps/config';
import pageNotFoundImage from '@/assets/images/background/404.svg';
import { Button, Result, Space, Typography } from 'antd';
import { Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PageNotFoundImage = () => (
  <div className="flex items-center justify-center">
    <img
      src={pageNotFoundImage}
      alt="Page not found illustration"
      style={{ width: 320, maxWidth: '100%' }}
    />
  </div>
);

export default function PageNotFoundPage() {
  const navigate = useNavigate();

  return (
    <Result
      icon={<PageNotFoundImage />}
      title="Page Not Found"
      subTitle={
        <Typography.Text type="secondary">
          The page you are looking for does not exist or has been moved.
        </Typography.Text>
      }
      extra={
        <Space>
          <Button
            type="primary"
            icon={<Home size={16} />}
            onClick={() => navigate(SITEMAP.homepage.path)}
          >
            Back to Home
          </Button>
        </Space>
      }
    />
  );
}

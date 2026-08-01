import authApi from '@/api/auth.api';
import { COMPANY_NAME, FAVICON, SITEMAP } from '@/apps/config';
import AuthContext from '@/context/auth.context';
import useApiMessage from '@/hooks/useApiMessage';
import { Button, Card, Form, Input, Space, Typography } from 'antd';
import { Eye, EyeOff, Mail, MessageSquare } from 'lucide-react';
import { useContext, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

interface LoginFormValues {
  email: string;
  password: string;
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { setUser } = useContext(AuthContext);
  const { displayError, displaySuccess } = useApiMessage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const onFinish = async (values: LoginFormValues) => {
    setIsSubmitting(true);

    try {
      const auth = await authApi.login({ email: values.email, password: values.password });

      setUser(auth.user);
      displaySuccess(`Welcome back, ${auth.user.name}`);
      navigate(searchParams.get('nextUrl') ?? SITEMAP.homepage.path, { replace: true });
    } catch (error) {
      displayError(error, 'Unable to sign in');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Space align="center" size="small" className="mb-6">
          <div className="flex items-center justify-center gap-2">
            <img src={FAVICON} alt="Discussion Trees" style={{ width: 60, height: 60 }} />
            <Typography.Title level={4} style={{ margin: 0 }}>
              {COMPANY_NAME}
            </Typography.Title>
          </div>
        </Space>

        <Card>
          <Typography.Title level={4} style={{ marginBottom: 6 }}>
            Welcome back
          </Typography.Title>
          <Typography.Text type="secondary">Sign in to your account to continue</Typography.Text>

          <Form layout="vertical" onFinish={onFinish} className="mt-6">
            <Form.Item<LoginFormValues>
              label="Email"
              name="email"
              rules={[{ required: true, type: 'email' }]}
            >
              <Input
                prefix={<Mail size={16} className="text-aurora" />}
                placeholder="you@example.com"
              />
            </Form.Item>

            <Form.Item<LoginFormValues>
              label="Password"
              name="password"
              rules={[{ required: true }]}
            >
              <Input
                type={showPassword ? 'text' : 'password'}
                prefix={<MessageSquare size={16} className="text-aurora" />}
                placeholder="••••••••"
                suffix={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-aurora"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
              />
            </Form.Item>

            <Button type="primary" htmlType="submit" block size="large" loading={isSubmitting}>
              Sign In
            </Button>
          </Form>

          <div className="text-center mt-4">
            <Typography.Text type="secondary">
              Don't have an account?{' '}
              <Link to="/register" className="text-aurora">
                Sign up
              </Link>
            </Typography.Text>
          </div>
        </Card>
      </div>
    </div>
  );
}

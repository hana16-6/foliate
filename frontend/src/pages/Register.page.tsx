import authApi from '@/api/auth.api';
import { COMPANY_NAME, FAVICON, MIN_PASSWORD_LENGTH, SITEMAP } from '@/apps/config';
import AuthContext from '@/context/auth.context';
import useApiMessage from '@/hooks/useApiMessage';
import { Button, Card, Form, Input, Space, Typography } from 'antd';
import { Eye, EyeOff, Mail, MessageSquare, User } from 'lucide-react';
import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

interface RegisterFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { setUser } = useContext(AuthContext);
  const { displayError, displaySuccess } = useApiMessage();
  const navigate = useNavigate();

  const onFinish = async (values: RegisterFormValues) => {
    setIsSubmitting(true);

    try {
      const auth = await authApi.register({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      setUser(auth.user);
      displaySuccess('Account created');
      navigate(SITEMAP.homepage.path, { replace: true });
    } catch (error) {
      displayError(error, 'Unable to create the account');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Space align="center" size="small" className="mb-6">
          <img src={FAVICON} alt="Discussion Trees" style={{ width: 60, height: 60 }} />
          <Typography.Title level={4} style={{ margin: 0 }}>
            {COMPANY_NAME}
          </Typography.Title>
        </Space>

        <Card>
          <Typography.Title level={4} style={{ marginBottom: 6 }}>
            Create an account
          </Typography.Title>
          <Typography.Text type="secondary">
            Start exploring mathematical discussions
          </Typography.Text>

          <Form layout="vertical" onFinish={onFinish} className="mt-6">
            <Form.Item<RegisterFormValues> label="Name" name="name" rules={[{ required: true }]}>
              <Input prefix={<User size={16} className="text-aurora" />} placeholder="John Doe" />
            </Form.Item>

            <Form.Item<RegisterFormValues>
              label="Email"
              name="email"
              rules={[{ required: true, type: 'email' }]}
            >
              <Input
                prefix={<Mail size={16} className="text-aurora" />}
                placeholder="you@example.com"
              />
            </Form.Item>

            <Form.Item<RegisterFormValues>
              label="Password"
              name="password"
              rules={[
                { required: true },
                {
                  min: MIN_PASSWORD_LENGTH,
                  message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
                },
              ]}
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

            <Form.Item<RegisterFormValues>
              label="Confirm Password"
              name="confirmPassword"
              dependencies={['password']}
              rules={[
                { required: true },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('Passwords do not match'));
                  },
                }),
              ]}
            >
              <Input
                type={showConfirmPassword ? 'text' : 'password'}
                prefix={<MessageSquare size={16} className="text-aurora" />}
                placeholder="••••••••"
                suffix={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="text-aurora"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
              />
            </Form.Item>

            <Button type="primary" htmlType="submit" block size="large" loading={isSubmitting}>
              Create Account
            </Button>
          </Form>

          <div className="text-center mt-4">
            <Typography.Text type="secondary">
              Already have an account?{' '}
              <Link to="/login" className="text-aurora">
                Sign in
              </Link>
            </Typography.Text>
          </div>
        </Card>
      </div>
    </div>
  );
}

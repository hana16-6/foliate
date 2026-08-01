import { SITEMAP } from '@/apps/config';
import AuthContext from '@/context/auth.context';
import ThemeContext from '@/context/theme.context';
import ENV from '@/utils/env.utils';
import { resolveAssetURL } from '@/utils/url.utils';
import { Avatar, Button, Layout, Menu, Space, Switch, Typography, theme } from 'antd';
import { Home, LogOut, Moon, Sun, User } from 'lucide-react';
import { useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const { Header } = Layout;

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = theme.useToken();
  const { user, logout } = useContext(AuthContext);
  const { theme: themeMode, setTheme } = useContext(ThemeContext);
  const isDarkMode = themeMode === 'dark';

  const menuItems = [
    {
      key: SITEMAP.homepage.path,
      icon: <Home size={18} />,
      label: 'Home',
      onClick: () => navigate(SITEMAP.homepage.path),
    },
  ];

  return (
    <Header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: token.colorBgContainer,
        borderBottom: `1px solid ${token.colorBorderSecondary}`,
        padding: '0 24px',
      }}
    >
      <Menu
        mode="horizontal"
        selectedKeys={[location.pathname]}
        items={menuItems}
        style={{
          flex: 1,
          minWidth: 0,
          border: 'none',
        }}
      />

      <Space size="middle" align="center">
        <Space size="small" align="center">
          <Sun size={14} color={token.colorWarning} />
          <Switch
            checked={isDarkMode}
            onChange={(checked) => setTheme(checked ? 'dark' : 'light')}
            aria-label="Toggle theme"
          />
          <Moon size={14} />
        </Space>
        <Space style={{ cursor: 'pointer' }} onClick={() => navigate(SITEMAP.portfolio.path)}>
          <Avatar
            src={resolveAssetURL(user?.avatarUrl, ENV.SERVER_URL)}
            icon={<User size={16} />}
          />
          <Typography.Text strong>{user?.name}</Typography.Text>
        </Space>

        <Button type="text" danger icon={<LogOut size={18} />} onClick={logout}>
          Logout
        </Button>
      </Space>
    </Header>
  );
}

export default Navbar;

import FAVICON from '@/assets/images/icons/favicon.png';
import { theme, type ThemeConfig } from 'antd';
import { Home, LogIn, MessageSquare, SearchX, ShieldAlert, UserPlus } from 'lucide-react';
import packageInfo from '../../package.json';

const COMPANY_NAME = 'Discussion Trees';

const companySlug = COMPANY_NAME.toLowerCase().replaceAll(' ', '-');

const LOCAL_STORAGE_KEYS = {
  refreshToken: `${companySlug}-${packageInfo.version}-refresh-token`,
  accessToken: `${companySlug}-${packageInfo.version}-access-token`,
  user: `${companySlug}-${packageInfo.version}-user`,
  theme: `${companySlug}-${packageInfo.version}-theme`,
};

// Theme
const MAIN_FONT = `DINNextLTArabic, sans-serif`;
const MAIN_COLOR = '#F26A8D';
const DEFAULT_THEME = 'dark';

const LIGHT_ANT_THEME: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary: MAIN_COLOR,
    colorLink: MAIN_COLOR,
    fontFamily: MAIN_FONT,
  },
  components: {
    Typography: {
      fontFamily: MAIN_FONT,
    },
    Table: {
      headerColor: '#546e7a',
      colorText: '#546e7a',
    },
  },
};

const DARK_ANT_THEME: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: MAIN_COLOR,
    colorLink: MAIN_COLOR,
    fontFamily: MAIN_FONT,
  },
  components: {
    Typography: {
      fontFamily: MAIN_FONT,
    },
  },
};

// Routes
const ROUTE_CREATE_SLUG = 'create';
const ROUTE_DETAILS_SLUG = 'info';

const SITEMAP: SiteMap = {
  homepage: {
    path: '/',
    icon: Home,
    label: 'homepage',
  },
  register: {
    path: '/register',
    icon: UserPlus,
    label: 'register',
  },
  login: {
    path: '/login',
    icon: LogIn,
    label: 'login',
  },
  discussions: {
    path: '/discussions',
    icon: MessageSquare,
    label: 'discussions',
  },
  unauthorized: {
    path: '/unauthorized',
    icon: ShieldAlert,
    label: 'unauthorized',
  },
  pageNotFound: {
    path: '/404',
    icon: SearchX,
    label: 'page-not-found',
  },
  portfolio: {
    path: '/portfolio',
    icon: UserPlus, // Using UserPlus as a placeholder, maybe User would be better if available, but sticking to existing imports for now or adding User
    label: 'portfolio',
  },
  switchUser: {
    path: '/switch-user',
    icon: UserPlus,
    label: 'switch-user',
  },
};

const MIN_PASSWORD_LENGTH = 6;

export {
  COMPANY_NAME,
  DARK_ANT_THEME,
  DEFAULT_THEME,
  FAVICON,
  LIGHT_ANT_THEME,
  LOCAL_STORAGE_KEYS,
  MAIN_COLOR,
  MAIN_FONT,
  MIN_PASSWORD_LENGTH,
  ROUTE_CREATE_SLUG,
  ROUTE_DETAILS_SLUG,
  SITEMAP,
};

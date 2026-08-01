import { DEFAULT_THEME } from '@/apps/config';
import { createContext } from 'react';

export type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME as ThemeMode,
  setTheme: () => {},
  toggleTheme: () => {},
});

ThemeContext.displayName = 'Theme Context';

export default ThemeContext;

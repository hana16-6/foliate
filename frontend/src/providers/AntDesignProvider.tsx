import { DARK_ANT_THEME, DEFAULT_THEME, LIGHT_ANT_THEME, LOCAL_STORAGE_KEYS } from '@/apps/config';
import ThemeContext, { type ThemeMode } from '@/context/theme.context';
import { App as AntDesignApp, ConfigProvider, theme as antdTheme } from 'antd';
import { type PropsWithChildren, useLayoutEffect, useMemo, useState } from 'react';

/**
 * Paints the document body with the active theme.
 *
 * antd only styles its own components, so without this the page behind them
 * keeps the browser default — which is why the unwrapped Login and Register
 * pages showed a dark card on a white background. Must live inside
 * ConfigProvider for `useToken` to see the current algorithm.
 */
function ThemedBody(props: Readonly<PropsWithChildren>) {
  const { token } = antdTheme.useToken();

  // Layout effect rather than a plain effect so the colour is in place before
  // the browser paints, avoiding a flash of the wrong theme.
  useLayoutEffect(() => {
    document.body.style.backgroundColor = token.colorBgLayout;
    document.body.style.color = token.colorText;
  }, [token.colorBgLayout, token.colorText]);

  return props.children;
}

const getInitialTheme = (): ThemeMode => {
  const storedTheme = globalThis.localStorage?.getItem(LOCAL_STORAGE_KEYS.theme);
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme;
  }
  return DEFAULT_THEME as ThemeMode;
};

function AntDesignProvider(props: Readonly<PropsWithChildren>) {
  const { children } = props;
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialTheme);

  const setTheme = (mode: ThemeMode) => {
    setThemeMode(mode);
    globalThis.localStorage?.setItem(LOCAL_STORAGE_KEYS.theme, mode);
  };

  const toggleTheme = () => setTheme(themeMode === 'dark' ? 'light' : 'dark');

  const contextValue = useMemo(
    () => ({ theme: themeMode, setTheme, toggleTheme }),
    [themeMode],
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      <ConfigProvider theme={themeMode === 'dark' ? DARK_ANT_THEME : LIGHT_ANT_THEME}>
        <ThemedBody>
          <AntDesignApp>{children}</AntDesignApp>
        </ThemedBody>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
}

export default AntDesignProvider;

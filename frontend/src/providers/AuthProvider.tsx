import authApi from '@/api/auth.api';
import { tokenStorage } from '@/api/client';
import { LOCAL_STORAGE_KEYS, SITEMAP } from '@/apps/config';
import Loader from '@/components/common/Loader';
import AuthContext from '@/context/auth.context';
import { type PropsWithChildren, useCallback, useEffect, useMemo, useState } from 'react';

const getUserInfoFromLocalStorage = () => {
  try {
    const userInfo = localStorage.getItem(LOCAL_STORAGE_KEYS.user);

    if (userInfo) {
      return JSON.parse(userInfo) as AuthenticatedUser;
    }

    return undefined;
  } catch (error) {
    console.error('Failed to parse user info from localStorage:', error);
    return undefined;
  }
};

function AuthProvider(props: Readonly<PropsWithChildren>) {
  // Seeded from localStorage so a page refresh does not flash the login screen
  // while /auth/me is in flight.
  const [user, setUserState] = useState<Maybe<AuthenticatedUser>>(getUserInfoFromLocalStorage);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * Mirrors every user change into localStorage, so a profile edit (name,
   * avatar) survives a page refresh instead of reverting to the cached copy
   * written at login.
   */
  const setUser = useCallback((nextUser: Maybe<AuthenticatedUser>) => {
    setUserState(nextUser);

    if (nextUser) {
      localStorage.setItem(LOCAL_STORAGE_KEYS.user, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEYS.user);
    }
  }, []);

  useEffect(() => {
    const publicPaths = [SITEMAP.login.path, SITEMAP.register.path, SITEMAP.pageNotFound.path];

    if (publicPaths.includes(globalThis.location.pathname) || !tokenStorage.getAccess()) {
      setIsLoading(false);
      return;
    }

    fetchUserInfo();
  }, []);

  const fetchUserInfo = async () => {
    setIsLoading(true);

    try {
      setUser(await authApi.me());
    } catch (error) {
      // Expired refresh token or a deleted account: drop the session and let
      // the route guard redirect to /login.
      console.error('Failed to restore the session:', error);
      tokenStorage.clear();
      setUser(undefined);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    authApi.logout();
    setUserState(undefined);
  };

  const value = useMemo(() => ({ user, setUser, logout }), [user, setUser]);

  return (
    <AuthContext.Provider value={value}>
      {isLoading ? <Loader /> : props.children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;

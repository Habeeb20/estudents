// import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
// import { authApi, profileApi } from '../api/services.js';
// import { refreshAccessToken, setAccessToken, setAuthFailureHandler } from '../api/client.js';

// const AuthContext = createContext(null);

// export function AuthProvider({ children }) {
//   const [user, setUser] = useState(null);
//   const [onboarding, setOnboarding] = useState(null);
//   const [loading, setLoading] = useState(true);

//   const applyProfile = useCallback((payload) => {
//     setUser(payload.user);
//     setOnboarding(payload.onboarding);
//   }, []);

//   const refreshProfile = useCallback(async () => {
//     const payload = await profileApi.get();
//     applyProfile(payload);
//     return payload;
//   }, [applyProfile]);

//   const clear = useCallback(() => {
//     setAccessToken(null);
//     setUser(null);
//     setOnboarding(null);
//   }, []);

//   useEffect(() => {
//     setAuthFailureHandler(clear);
//     (async () => {
//       try {
//         await refreshAccessToken();
//         await refreshProfile();
//       } catch {
//         clear();
//       } finally {
//         setLoading(false);
//       }
//     })();
//   }, [clear, refreshProfile]);

//   const login = useCallback(
//     async (credentials) => {
//       const result = await authApi.login(credentials);
//       setAccessToken(result.accessToken);
//       await refreshProfile();
//     },
//     [refreshProfile],
//   );

//   const register = useCallback(
//     async (body) => {
//       const result = await authApi.register(body);
//       setAccessToken(result.accessToken);
//       await refreshProfile();
//     },
//     [refreshProfile],
//   );

//   const logout = useCallback(async () => {
//     try {
//       await authApi.logout();
//     } finally {
//       clear();
//     }
//   }, [clear]);

//   const value = useMemo(
//     () => ({ user, onboarding, loading, login, register, logout, refreshProfile, applyProfile }),
//     [user, onboarding, loading, login, register, logout, refreshProfile, applyProfile],
//   );

//   return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
// }

// export const useAuth = () => {
//   const ctx = useContext(AuthContext);
//   if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
//   return ctx;
// };




import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, profileApi } from '../api/services.js';
import { refreshAccessToken, setAccessToken, setAuthFailureHandler } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [onboarding, setOnboarding] = useState(null);
  const [agent, setAgent] = useState(null);
  const [loading, setLoading] = useState(true);

  const applyProfile = useCallback((payload) => {
    setUser(payload.user);
    setOnboarding(payload.onboarding);
    setAgent(payload.agent ?? null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const payload = await profileApi.get();
    applyProfile(payload);
    return payload;
  }, [applyProfile]);

  const clear = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setOnboarding(null);
    setAgent(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(clear);
    (async () => {
      try {
        await refreshAccessToken();
        await refreshProfile();
      } catch {
        clear();
      } finally {
        setLoading(false);
      }
    })();
  }, [clear, refreshProfile]);

  // login/register resolve with the signed-in user so callers can route by role
  const login = useCallback(
    async (credentials) => {
      const result = await authApi.login(credentials);
      setAccessToken(result.accessToken);
      return (await refreshProfile()).user;
    },
    [refreshProfile],
  );

  // Registering does NOT sign in: the student must verify their email with a one-time code first.
  const register = useCallback((body) => authApi.register(body), []);

  const verifyEmail = useCallback(
    async (body) => {
      const result = await authApi.verifyEmail(body);
      setAccessToken(result.accessToken);
      return (await refreshProfile()).user;
    },
    [refreshProfile],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clear();
    }
  }, [clear]);

  const value = useMemo(
    () => ({
      user, onboarding, agent, loading,
      isAdmin: user?.role === 'admin',
      isAgent: agent?.status === 'approved',
      login, register, verifyEmail, logout, refreshProfile, applyProfile,
    }),
    [user, onboarding, agent, loading, login, register, verifyEmail, logout, refreshProfile, applyProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

/**
 * ============================================================================
 * @project     Banana Rush Enterprise Puzzle Application
 * @unit        CIS046-3 Software For Enterprise (Assignment 1)
 * @author      Sachin Khatri
 * @file        client/src/context/AuthContext.jsx
 *
 * @description React authentication context managing virtual identity state,
 *              session revalidation (/auth/me), login, registration, and
 *              logout (clearing both client state and HTTP-Only cookie).
 *
 * @references
 * 1. React Context & Hooks Documentation:
 *    Meta Open Source, "React Reference: createContext & useCallback",
 *    https://react.dev/reference/react/createContext
 * 2. Password & Session Security Standards:
 *    OWASP Foundation, "Password Storage Cheat Sheet" & "Session Management
 *    Cheat Sheet", https://cheatsheetseries.owasp.org/
 * 3. JSON Web Token & HTTP-Only Cookies:
 *    IETF RFC 7519 (JWT) & MDN Web Docs HTTP Cookies
 * 4. Generative AI Acknowledgement:
 *    Async logout cookie-clearing flow and documentation header assisted by AI.
 * ============================================================================
 */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../api/services.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Client-side persistence rehydration: lazy useState initializer reads
  // `banana_user` once on mount (guarded against malformed JSON)
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('banana_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  // Hydrate persisted JWT string from localStorage (`banana_token`) on mount
  const [token, setToken] = useState(() => localStorage.getItem('banana_token') || null);
  // Session verification flag: stays `true` until mount-time `/auth/me` check completes
  const [loading, setLoading] = useState(true);

  // Memoized logout handler: asks server to clear HTTP-Only cookie, then wipes
  // React state and localStorage persistence in `finally` regardless of network outcome
  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Always clear local session state even if the network logout request fails
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem('banana_token');
      localStorage.removeItem('banana_user');
    }
  }, []);

  // Validate session on mount and whenever `token` changes by verifying against `/auth/me`
  useEffect(() => {
    async function checkAuth() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const response = await authService.getMe();
        if (response.success && response.data?.user) {
          setUser(response.data.user);
          // Refresh cached user snapshot in localStorage with authoritative server data
          localStorage.setItem('banana_user', JSON.stringify(response.data.user));
        } else {
          logout();
        }
      } catch (err) {
        console.warn('Session verification failed:', err.message);
        logout();
      } finally {
        setLoading(false);
      }
    }
    checkAuth();
  }, [token, logout]);

  // Authenticate via REST `/auth/login` and persist user + JWT to state and localStorage
  const login = useCallback(async (identifier, password) => {
    const res = await authService.login(identifier, password);
    if (res.success && res.data) {
      const { user: loggedInUser, token: authToken } = res.data;
      setUser(loggedInUser);
      setToken(authToken);
      localStorage.setItem('banana_token', authToken);
      localStorage.setItem('banana_user', JSON.stringify(loggedInUser));
      return loggedInUser;
    }
    throw new Error(res.message || 'Login failed');
  }, []);

  // Register account via REST `/auth/register` and persist returned session to localStorage
  const register = useCallback(async (username, email, password, avatar) => {
    const res = await authService.register(username, email, password, avatar);
    if (res.success && res.data) {
      const { user: registeredUser, token: authToken } = res.data;
      setUser(registeredUser);
      setToken(authToken);
      localStorage.setItem('banana_token', authToken);
      localStorage.setItem('banana_user', JSON.stringify(registeredUser));
      return registeredUser;
    }
    throw new Error(res.message || 'Registration failed');
  }, []);

  // Functional state update synchronizing latest game metrics into `banana_user` persistence
  const updateLocalMetrics = useCallback((metrics) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, metrics };
      localStorage.setItem('banana_user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const value = {
    user,
    token,
    // Derived auth flag requiring both hydrated user profile and token
    isAuthenticated: Boolean(user && token),
    loading,
    login,
    register,
    logout,
    updateLocalMetrics,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

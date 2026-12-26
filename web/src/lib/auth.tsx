// Shared auth state: calls /api/auth/me on mount, exposes the current user
// plus login / register / logout / refresh. Wrap the app in <AuthProvider>.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, type User } from "@/lib/api";

type AuthState = {
  user: User | null;
  /** True until the initial me() probe has resolved. */
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, name: string) => Promise<User>;
  logout: () => Promise<void>;
  /** Re-probe the current user (e.g. after an external change). */
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      setUser(await api.auth.me());
    } catch {
      // 401 (not signed in) or network error -> treat as signed-out for the UI.
      setUser(null);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const u = await api.auth.me();
        if (active) setUser(u);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const u = await api.auth.login({ email, password });
    setUser(u);
    return u;
  };

  const register = async (email: string, password: string, name: string) => {
    // the form does not get here without the terms box ticked
    const u = await api.auth.register({ email, password, name, acceptedTerms: true });
    setUser(u);
    return u;
  };

  const logout = async () => {
    try {
      await api.auth.logout();
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within <AuthProvider>");
  }
  return ctx;
}

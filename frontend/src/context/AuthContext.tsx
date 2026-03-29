import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import api, { loadStoredToken, setAuthToken } from "../api/client";

export type User = {
  id: string;
  name: string;
  email: string;
  age: number;
  gender: string;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    age: number;
    gender: string;
  }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get<User>("/auth/me");
      setUser(data);
    } catch {
      setUser(null);
      setAuthToken(null);
    }
  }, []);

  useEffect(() => {
    loadStoredToken();
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<{ access_token: string }>("/auth/login-json", {
      email,
      password,
    });
    setAuthToken(data.access_token);
    await refreshUser();
  }, [refreshUser]);

  const register = useCallback(
    async (body: {
      name: string;
      email: string;
      password: string;
      age: number;
      gender: string;
    }) => {
      await api.post("/auth/register", body);
      await login(body.email, body.password);
    },
    [login]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    api.post("/auth/logout").catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, loading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}

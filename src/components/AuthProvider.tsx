"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export interface AuthUser {
  id: string;
  email: string;
  nome: string;
  idade: number;
  endereco: string;
  cidade: string;
  papel: "USUARIO" | "ADMIN";
  chavePixPadrao: string | null;
  faltasSemestre: number;
  penalizado: boolean;
  ativoLgpd: boolean;
  mediaGeral?: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  dbUnconfigured: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  dbUnconfigured: false,
  refreshUser: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbUnconfigured, setDbUnconfigured] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/usuarios/me", { cache: "no-store" });
      if (res.status === 503) {
        const data = await res.json().catch(() => null);
        if (data?.code === "DB_UNCONFIGURED") {
          setDbUnconfigured(true);
        }
        setUser(null);
        return;
      }

      setDbUnconfigured(false);
      if (res.ok) {
        const data = await res.json();
        setUser(data.usuario ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider value={{ user, loading, dbUnconfigured, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

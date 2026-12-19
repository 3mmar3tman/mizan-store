"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  getCurrentUser,
  logoutUser,
  type AdminUser,
} from "@/services/auth.service";

type AuthContextValue = {
  user: AdminUser | null;
  loading: boolean;
  setUser: (user: AdminUser | null) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const requestVersionRef = useRef(0);

  const setUser = useCallback((nextUser: AdminUser | null) => {
    // A login or logout is newer than any session check still in flight.
    requestVersionRef.current += 1;
    setUserState(nextUser);
    setLoading(false);
  }, []);

  useEffect(() => {
    const requestVersion = ++requestVersionRef.current;

    getCurrentUser()
      .then((currentUser) => {
        if (requestVersion === requestVersionRef.current) {
          setUserState(currentUser);
        }
      })
      .catch(() => {
        if (requestVersion === requestVersionRef.current) {
          setUserState(null);
        }
      })
      .finally(() => {
        if (requestVersion === requestVersionRef.current) {
          setLoading(false);
        }
      });

    return () => {
      requestVersionRef.current += 1;
    };
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
  }, [setUser]);

  const value = useMemo(
    () => ({ user, loading, setUser, logout }),
    [user, loading, setUser, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}

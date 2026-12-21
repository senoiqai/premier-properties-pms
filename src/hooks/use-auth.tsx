"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, IS_MOCK_MODE } from "@/lib/api-client";
import { authService } from "@/services/api";
import { MOCK_USERS } from "@/services/mock/data";
import type { AuthUser, UserRole } from "@/types/entities";

const SESSION_CACHE_KEY = "pp_auth_user_v1";

function readCachedUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: AuthUser | null): void {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      window.sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem(SESSION_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isMockAuth: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  /** Dev/QA helper to preview role-based UI in mock mode */
  switchPreviewRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() =>
    IS_MOCK_MODE ? MOCK_USERS[0] : null
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => !IS_MOCK_MODE);

  useEffect(() => {
    if (IS_MOCK_MODE) return;

    // Hydrate optimistically from sessionStorage for instant UI navigation,
    // while /auth/session authoritatively validates the HttpOnly cookie in the background.
    const cached = readCachedUser();
    if (cached) {
      setUser(cached);
      setIsLoading(false);
    }

    let active = true;
    apiRequest<{ user: AuthUser }>("/auth/session")
      .then((res) => {
        if (!active) return;
        if (res?.user) {
          setUser(res.user);
          writeCachedUser(res.user);
        } else {
          setUser(null);
          writeCachedUser(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        writeCachedUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await authService.signIn(email, password);
    setUser(result.user);
    if (!IS_MOCK_MODE) {
      writeCachedUser(result.user);
    }
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    if (!IS_MOCK_MODE) {
      writeCachedUser(null);
      apiRequest("/auth/sign-out", { method: "POST" }).catch(() => undefined);
    }
  }, []);

  const switchPreviewRole = useCallback((role: UserRole) => {
    const nextUser = MOCK_USERS.find((u) => u.role === role);
    if (nextUser) {
      setUser({ ...nextUser });
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        isMockAuth: IS_MOCK_MODE,
        signIn,
        signOut,
        switchPreviewRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { IS_MOCK_MODE } from "@/lib/api-client";
import { authService } from "@/services/api";
import { MOCK_USERS } from "@/services/mock/data";
import type { AuthUser, UserRole } from "@/types/entities";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isMockAuth: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  /** Dev/QA helper to preview role-based UI in mock mode */
  switchPreviewRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Default to signed-in Director in mock preview mode so routes are immediately inspectable,
  // while Login page allows full sign-in / sign-out testing.
  const [user, setUser] = useState<AuthUser | null>(() =>
    IS_MOCK_MODE ? MOCK_USERS[0] : null
  );

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await authService.signIn(email, password);
    setUser(result.user);
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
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

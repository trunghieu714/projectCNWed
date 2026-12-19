"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { User, TokenResponse, LoginCredentials, RegisterCredentials } from "../types/auth";
import { authService } from "../services/apiClient";
import { call, getToken, SESSION_EXPIRED_EVENT } from "../services/api";

interface AuthContextType {
  user: User | null;
  tokenData: TokenResponse | null;
  isAuthenticated: boolean;
  isCoach: boolean;
  isAdmin: boolean;
  /** Bí danh của tokenData cho các trang mới (session.user_id) */
  session: TokenResponse | null;
  isStudent: boolean;
  userRole: string;
  isLoading: boolean;
  authPrompt: { message?: string } | null;
  openAuth: (message?: string) => void;
  closeAuth: () => void;
  login: (credentials: LoginCredentials) => Promise<User>;
  verifyPhone: (phone: string, code: string) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tokenData, setTokenData] = useState<TokenResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authPrompt, setAuthPrompt] = useState<{ message?: string } | null>(null);
  const openAuth = useCallback((message?: string) => setAuthPrompt({ message }), []);
  const closeAuth = useCallback(() => setAuthPrompt(null), []);

  const resetUser = useCallback(() => {
    setUser(null);
    setTokenData(null);
    setAuthPrompt(null);
    setIsLoading(false);
    try {
      for (const key of Object.keys(sessionStorage)) {
        if (key.startsWith("public-feed-v1:") || key === "feed_cache") sessionStorage.removeItem(key);
      }
    } catch {}
  }, []);

  const loadUserFromStorage = useCallback(async () => {
    const token = getToken();
    if (!token) return resetUser();
    setIsLoading(true);
    try {
      const profile = await authService.getMe();
      if (token !== getToken()) return;
      setUser(profile);
      setTokenData({
        access_token: token, token_type: "bearer", user_id: profile.id,
        username: profile.username, role: profile.role, phonenumber: profile.phonenumber,
      });
      setIsLoading(false);
    } catch {
      if (token === getToken()) resetUser();
    }
  }, [resetUser]);

  useEffect(() => {
    loadUserFromStorage();
    const onStorage = (event: StorageEvent) => {
      if (event.key === "access_token" || event.key === null) loadUserFromStorage();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) loadUserFromStorage();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener(SESSION_EXPIRED_EVENT, resetUser);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener(SESSION_EXPIRED_EVENT, resetUser);
    };
  }, [loadUserFromStorage, resetUser]);

  const finishLogin = async (session: TokenResponse): Promise<User> => {
    const profile = await authService.getMe();
    if (session.access_token !== getToken()) throw new Error("Phiên đăng nhập đã thay đổi.");
    setUser(profile);
    setTokenData(session);
    setIsLoading(false);
    return profile;
  };

  const login = async (credentials: LoginCredentials) => finishLogin(await authService.login(credentials));
  const register = async (credentials: RegisterCredentials) => finishLogin(await authService.register(credentials));

  const verifyPhone = async (phone: string, code: string) => {
    const data = await call<{ token: string; id: number; username: string; role: string }>(
      "check_verify_code", { phonenumber: phone, verify_code: code }, { auth: false },
    );
    const session: TokenResponse = {
      access_token: data.token, token_type: "bearer", user_id: data.id,
      username: data.username, role: data.role, phonenumber: phone,
    };
    localStorage.setItem("access_token", data.token);
    localStorage.setItem("user_data", JSON.stringify(session));
    await finishLogin(session);
  };

  const logout = () => {
    // Hủy phiên trên server (token cũ hết hiệu lực) rồi mới xóa ở trình duyệt
    call("logout").catch(() => {});
    authService.logout();
    resetUser();
  };

  const rawRole = (user?.role || tokenData?.role || "").toString().toLowerCase();
  const isCoach = rawRole === "coach" || rawRole === "admin";
  const isStudent = rawRole === "student";
  const isAdmin = rawRole === "admin";

  const isAuthenticated = !!(user && tokenData);

  return (
    <AuthContext.Provider
      value={{
        user,
        tokenData,
        isAuthenticated,
        isCoach,
        isAdmin,
        session: tokenData,
        isStudent,
        userRole: rawRole,
        isLoading,
        authPrompt,
        openAuth,
        closeAuth,
        login,
        register,
        verifyPhone,
        logout,
        refreshUser: loadUserFromStorage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

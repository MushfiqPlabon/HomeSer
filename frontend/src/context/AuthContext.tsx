import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useDispatch } from "react-redux";
import type { AppDispatch } from "../store";
import {
  api,
  setOnUnauthorized,
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
} from "../store/api";
import type { User, UserRole } from "../types/api";
import { clearTokens, getTokens, setTokens } from "../utils/authStorage";
import { getErrorMessage } from "../utils/format";
import { useToast } from "./ToastContext";

interface LoginCredentials {
  username: string;
  password: string;
}

interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
  role?: "customer" | "provider";
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  isProvider: boolean;
  hasRole: (role: UserRole) => boolean;
  login: (
    credentials: LoginCredentials,
  ) => Promise<{ success: boolean; user?: User }>;
  register: (
    payload: RegisterPayload,
  ) => Promise<{ success: boolean; user?: User }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useDispatch<AppDispatch>();
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [loginMutation] = useLoginMutation();
  const [registerMutation] = useRegisterMutation();
  const [logoutMutation] = useLogoutMutation();

  const clearSession = useCallback(() => {
    clearTokens();
    setUser(null);
    dispatch(api.util.resetApiState());
  }, [dispatch]);

  const refreshUser = useCallback(async () => {
    const tokens = getTokens();
    if (!tokens.access && !tokens.refresh) {
      setUser(null);
      return;
    }
    try {
      const profile = await dispatch(
        api.endpoints.getProfile.initiate(undefined, { forceRefetch: true }),
      ).unwrap();
      setUser(profile.user);
    } catch {
      clearSession();
    }
  }, [dispatch, clearSession]);

  useEffect(() => {
    setOnUnauthorized(clearSession);
    return () => setOnUnauthorized(null);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await refreshUser();
      if (active) setIsLoading(false);
    };
    void init();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      try {
        const res = await loginMutation(credentials).unwrap();
        setTokens({ access: res.access, refresh: res.refresh });
        setUser(res.user);
        dispatch(api.util.invalidateTags(["Cart", "Profile", "Order"]));
        showToast(
          `Welcome back, ${res.user.first_name || res.user.username}!`,
          "success",
        );
        return { success: true, user: res.user };
      } catch (err) {
        showToast(
          getErrorMessage(err, "Invalid email/username or password."),
          "error",
        );
        return { success: false };
      }
    },
    [loginMutation, dispatch, showToast],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      try {
        const res = await registerMutation(payload).unwrap();
        setTokens({ access: res.access, refresh: res.refresh });
        setUser(res.user);
        showToast("Account created! Welcome to HomeSer.", "success");
        return { success: true, user: res.user };
      } catch (err) {
        showToast(getErrorMessage(err, "Registration failed."), "error");
        return { success: false };
      }
    },
    [registerMutation, showToast],
  );

  const logout = useCallback(async () => {
    const { refresh } = getTokens();
    if (refresh) {
      try {
        await logoutMutation({ refresh }).unwrap();
      } catch {
        // Always clear local session even if blacklist fails
      }
    }
    clearSession();
    showToast("You have been logged out.", "info");
  }, [logoutMutation, clearSession, showToast]);

  const hasRole = useCallback((role: UserRole) => user?.role === role, [user]);

  const value: AuthContextValue = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    isAdmin: user?.role === "admin",
    isProvider: user?.role === "provider" || user?.role === "admin",
    hasRole,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

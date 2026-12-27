import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useAuth as useAuthSession } from "@workspace/replit-auth-web";
import { stopDemo } from "@/demo/backend";
import { markLoginStarted } from "@/lib/storage";

type AuthValue = ReturnType<typeof useAuthSession>;

const AuthContext = createContext<AuthValue | null>(null);

/** Loads the session once for the whole app, so moving between tabs never waits on it again. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, isLoading, isAuthenticated, login: startLogin, logout } = useAuthSession();

  const login = useCallback(() => {
    // Forget the demo without re-rendering, right before leaving for the login page.
    stopDemo();
    markLoginStarted();
    startLogin();
  }, [startLogin]);

  const value = useMemo(
    () => ({ user, isLoading, isAuthenticated, login, logout }),
    [user, isLoading, isAuthenticated, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

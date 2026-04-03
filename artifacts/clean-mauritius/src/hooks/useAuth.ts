import { useState, useCallback } from "react";

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: {
    id: string;
    username: string;
    displayName: string;
    profileImageUrl: string | null;
  } | null;
}

const STORAGE_KEY = "cm_auth_state";

function loadAuthState(): AuthState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {}
  return { isAuthenticated: false, isLoading: false, user: null };
}

function saveAuthState(state: AuthState): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function useAuth() {
  const [state, setState] = useState<AuthState>(loadAuthState);

  const login = useCallback(() => {
    const newState: AuthState = {
      isAuthenticated: true,
      isLoading: false,
      user: {
        id: "user-" + Date.now(),
        username: "island_cleaner",
        displayName: "Island Cleaner",
        profileImageUrl: null,
      },
    };
    setState(newState);
    saveAuthState(newState);
  }, []);

  const logout = useCallback(() => {
    const newState: AuthState = {
      isAuthenticated: false,
      isLoading: false,
      user: null,
    };
    setState(newState);
    sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    isAuthenticated: state.isAuthenticated,
    isLoading: state.isLoading,
    user: state.user,
    login,
    logout,
  };
}

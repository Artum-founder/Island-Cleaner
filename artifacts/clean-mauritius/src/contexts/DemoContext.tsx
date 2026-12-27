import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { PlaceId } from "@/demo/data";
import { demoPlace, isDemoActive, startDemo, stopDemo } from "@/demo/backend";

interface DemoContextValue {
  isDemoMode: boolean;
  /** The demo location, or null outside the demo. */
  place: PlaceId | null;
  /** Starts the demo in a place, or moves a running demo there. */
  enterDemoMode: (place: PlaceId) => void;
  exitDemoMode: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

/** Clears the stored demo without re-rendering, right before leaving for the login page. */
export const clearStoredDemo = stopDemo;

export function DemoProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [place, setPlace] = useState<PlaceId | null>(() => (isDemoActive() ? demoPlace() : null));

  // Demo and real answers share query keys, so the cache is dropped on every switch.
  const enterDemoMode = useCallback((next: PlaceId) => {
    startDemo(next);
    queryClient.clear();
    setPlace(next);
  }, [queryClient]);

  const exitDemoMode = useCallback(() => {
    stopDemo();
    queryClient.clear();
    setPlace(null);
  }, [queryClient]);

  return (
    <DemoContext.Provider value={{ isDemoMode: place !== null, place, enterDemoMode, exitDemoMode }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside DemoProvider");
  return ctx;
}

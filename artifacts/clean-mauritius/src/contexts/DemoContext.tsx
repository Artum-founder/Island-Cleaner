import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

const STORAGE_KEY = "cm_demo_state_v2";

export interface DemoAchievement {
  id: number;
  key: string;
  name: string;
  description: string;
  iconEmoji: string;
  earnedAt: string;
}

export interface DemoSpot {
  id: string;
  latitude: number;
  longitude: number;
  severity: "low" | "medium" | "high";
  status: "active" | "in_progress" | "cleaned";
  imageBeforeUrl: string | null;
  title: string;
  description: string;
  xpReward: number;
  confirmCount: number;
  reportedBy: string;
  createdAt: string;
  isDemo: true;
}

export interface DemoCleanup {
  id: string;
  spotId: string;
  imageAfterUrl: string | null;
  xpAwarded: number;
  createdAt: string;
}

export interface DemoUser {
  displayName: string;
  username: string;
  profileImageUrl: string | null;
  xp: number;
  level: number;
  totalCleanups: number;
  totalReports: number;
  streakDays: number;
  teamName: string | null;
  teamId: number | null;
  homeLat: number | null;
  homeLng: number | null;
  achievements: DemoAchievement[];
  spots: DemoSpot[];
  cleanups: DemoCleanup[];
  xpLog: { amount: number; reason: string; at: string }[];
  createdAt: string;
}

interface DemoContextValue {
  isDemoMode: boolean;
  demoUser: DemoUser | null;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  addDemoXP: (amount: number, reason: string) => void;
  addDemoReport: (spot: Omit<DemoSpot, "id" | "createdAt" | "isDemo">) => DemoSpot;
  addDemoCleanup: (spotId: string, imageAfterUrl: string | null, xpAwarded: number) => void;
  unlockDemoAchievement: (key: string) => void;
  setDemoHomeLat: (lat: number, lng: number) => void;
}

function levelFromXp(xp: number): number {
  return Math.floor(1 + Math.sqrt(xp / 100));
}

const INITIAL_DEMO_STATE: DemoUser = {
  displayName: "Demo Explorer",
  username: "demo_explorer",
  profileImageUrl: null,
  xp: 250,
  level: 2,
  totalCleanups: 1,
  totalReports: 2,
  streakDays: 3,
  teamName: null,
  teamId: null,
  homeLat: null,
  homeLng: null,
  achievements: [
    {
      id: 1,
      key: "first_report",
      name: "First Responder",
      description: "Report your first trash spot",
      iconEmoji: "",
      earnedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 2,
      key: "first_cleanup",
      name: "Clean Start",
      description: "Complete your first cleanup",
      iconEmoji: "",
      earnedAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  spots: [
    {
      id: "demo-spot-1",
      latitude: -8.6905,
      longitude: 115.1687,
      severity: "medium",
      status: "active",
      imageBeforeUrl: null,
      title: "Plastic near the beach path",
      description: "Example: plastic bottles scattered along a footpath in Seminyak, Bali.",
      xpReward: 150,
      confirmCount: 2,
      reportedBy: "demo_explorer",
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      isDemo: true,
    },
    {
      id: "demo-spot-2",
      latitude: -8.8094,
      longitude: 115.1667,
      severity: "low",
      status: "cleaned",
      imageBeforeUrl: null,
      title: "Litter on the roadside",
      description: "Example: food wrappers on a grass verge in Jimbaran, Bali. Already cleaned.",
      xpReward: 50,
      confirmCount: 3,
      reportedBy: "demo_explorer",
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      isDemo: true,
    },
    {
      id: "demo-spot-3",
      latitude: -19.9939,
      longitude: 57.5913,
      severity: "high",
      status: "active",
      imageBeforeUrl: null,
      title: "Plastic washed up on the beach",
      description: "Example: single-use plastic near the public beach access in Pereybere, Mauritius.",
      xpReward: 300,
      confirmCount: 5,
      reportedBy: "demo_explorer",
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      isDemo: true,
    },
    {
      id: "demo-spot-4",
      latitude: 35.3387,
      longitude: 25.1442,
      severity: "medium",
      status: "active",
      imageBeforeUrl: null,
      title: "Floating litter in the harbour",
      description: "Example: bags and bottles by the waterfront in Heraklion, Crete.",
      xpReward: 150,
      confirmCount: 3,
      reportedBy: "demo_explorer",
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      isDemo: true,
    },
    {
      id: "demo-spot-5",
      latitude: 28.0997,
      longitude: -15.4134,
      severity: "medium",
      status: "active",
      imageBeforeUrl: null,
      title: "Debris along the promenade",
      description: "Example: cans and packaging by the beach in Las Palmas, Gran Canaria.",
      xpReward: 150,
      confirmCount: 4,
      reportedBy: "demo_explorer",
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      isDemo: true,
    },
    {
      id: "demo-spot-6",
      latitude: 13.0733,
      longitude: -59.6003,
      severity: "low",
      status: "active",
      imageBeforeUrl: null,
      title: "Wrappers on the coastal path",
      description: "Example: snack wrappers and bottles on a walking trail in Barbados.",
      xpReward: 50,
      confirmCount: 2,
      reportedBy: "demo_explorer",
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      isDemo: true,
    },
  ],
  cleanups: [
    {
      id: "demo-cleanup-1",
      spotId: "demo-spot-2",
      imageAfterUrl: null,
      xpAwarded: 100,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  xpLog: [
    { amount: 25, reason: "Reporting trash", at: new Date(Date.now() - 86400000 * 2).toISOString() },
    { amount: 100, reason: "Achievement: First Responder", at: new Date(Date.now() - 86400000 * 2).toISOString() },
    { amount: 25, reason: "Reporting trash", at: new Date(Date.now() - 86400000 * 3).toISOString() },
    { amount: 100, reason: "Cleanup verified", at: new Date(Date.now() - 86400000).toISOString() },
  ],
  createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
};

const DEMO_ACHIEVEMENTS_LIBRARY = [
  { id: 1, key: "first_report", name: "First Responder", description: "Report your first trash spot", iconEmoji: "" },
  { id: 2, key: "first_cleanup", name: "Clean Start", description: "Complete your first cleanup", iconEmoji: "" },
  { id: 3, key: "five_cleanups", name: "Keep It Clean", description: "Complete 5 cleanups", iconEmoji: "" },
  { id: 4, key: "ten_reports", name: "Spotter Elite", description: "Report 10 trash spots", iconEmoji: "" },
  { id: 5, key: "twenty_cleanups", name: "City Guardian", description: "Complete 20 cleanups", iconEmoji: "" },
  { id: 6, key: "level_5", name: "Rising Guardian", description: "Reach level 5", iconEmoji: "" },
];

const DemoContext = createContext<DemoContextValue | null>(null);

function loadDemoState(): DemoUser | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoUser;
  } catch {
    return null;
  }
}

/** Clears the stored demo without re-rendering, right before leaving for the login page. */
export function clearStoredDemo(): void {
  try {
    sessionStorage.removeItem("cm_demo_active");
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

function saveDemoState(state: DemoUser): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem("cm_demo_active") === "true";
    } catch {
      return false;
    }
  });
  const [demoUser, setDemoUser] = useState<DemoUser | null>(() => {
    if (sessionStorage.getItem("cm_demo_active") === "true") {
      return loadDemoState() ?? { ...INITIAL_DEMO_STATE };
    }
    return null;
  });

  const persist = useCallback((user: DemoUser) => {
    setDemoUser(user);
    saveDemoState(user);
  }, []);

  const enterDemoMode = useCallback(() => {
    const existing = loadDemoState();
    const state = existing ?? { ...INITIAL_DEMO_STATE };
    sessionStorage.setItem("cm_demo_active", "true");
    setIsDemoMode(true);
    persist(state);
  }, [persist]);

  const exitDemoMode = useCallback(() => {
    sessionStorage.removeItem("cm_demo_active");
    sessionStorage.removeItem(STORAGE_KEY);
    setIsDemoMode(false);
    setDemoUser(null);
  }, []);

  const addDemoXP = useCallback((amount: number, reason: string) => {
    setDemoUser((prev) => {
      if (!prev) return prev;
      const newXp = prev.xp + amount;
      const updated: DemoUser = {
        ...prev,
        xp: newXp,
        level: levelFromXp(newXp),
        xpLog: [{ amount, reason, at: new Date().toISOString() }, ...prev.xpLog],
      };
      saveDemoState(updated);
      return updated;
    });
  }, []);

  const addDemoReport = useCallback((spotData: Omit<DemoSpot, "id" | "createdAt" | "isDemo">): DemoSpot => {
    const spot: DemoSpot = {
      ...spotData,
      id: `demo-spot-${Date.now()}`,
      createdAt: new Date().toISOString(),
      isDemo: true,
    };
    setDemoUser((prev) => {
      if (!prev) return prev;
      const updated: DemoUser = {
        ...prev,
        spots: [spot, ...prev.spots],
        totalReports: prev.totalReports + 1,
      };
      saveDemoState(updated);
      return updated;
    });
    return spot;
  }, []);

  const addDemoCleanup = useCallback((spotId: string, imageAfterUrl: string | null, xpAwarded: number) => {
    const cleanup: DemoCleanup = {
      id: `demo-cleanup-${Date.now()}`,
      spotId,
      imageAfterUrl,
      xpAwarded,
      createdAt: new Date().toISOString(),
    };
    setDemoUser((prev) => {
      if (!prev) return prev;
      const updated: DemoUser = {
        ...prev,
        cleanups: [cleanup, ...prev.cleanups],
        totalCleanups: prev.totalCleanups + 1,
        spots: prev.spots.map((s) => s.id === spotId ? { ...s, status: "in_progress" as const } : s),
      };
      saveDemoState(updated);
      return updated;
    });
  }, []);

  const unlockDemoAchievement = useCallback((key: string) => {
    setDemoUser((prev) => {
      if (!prev) return prev;
      if (prev.achievements.some((a) => a.key === key)) return prev;
      const def = DEMO_ACHIEVEMENTS_LIBRARY.find((a) => a.key === key);
      if (!def) return prev;
      const ach: DemoAchievement = { ...def, earnedAt: new Date().toISOString() };
      const updated: DemoUser = { ...prev, achievements: [...prev.achievements, ach] };
      saveDemoState(updated);
      return updated;
    });
  }, []);

  const setDemoHomeLat = useCallback((lat: number, lng: number) => {
    setDemoUser((prev) => {
      if (!prev) return prev;
      const updated: DemoUser = { ...prev, homeLat: lat, homeLng: lng };
      saveDemoState(updated);
      return updated;
    });
  }, []);

  return (
    <DemoContext.Provider value={{
      isDemoMode,
      demoUser,
      enterDemoMode,
      exitDemoMode,
      addDemoXP,
      addDemoReport,
      addDemoCleanup,
      unlockDemoAchievement,
      setDemoHomeLat,
    }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside DemoProvider");
  return ctx;
}

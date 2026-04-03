import { useState, useEffect, useCallback } from "react";
import { toast } from "@/hooks/use-toast";

// Mock trash spots across Mauritius
const MOCK_SPOTS = [
  {
    id: 1,
    latitude: -20.155,
    longitude: 57.492,
    severity: "medium" as const,
    status: "active" as const,
    imageBeforeUrl: null,
    title: "Plastic waste at Mon Choisy Beach",
    description: "Scattered plastic bottles and bags along the shoreline near the parking area.",
    xpReward: 150,
    confirmCount: 4,
    reportedBy: "eco_warrior",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 2,
    latitude: -20.0131,
    longitude: 57.5844,
    severity: "high" as const,
    status: "active" as const,
    imageBeforeUrl: null,
    title: "Grand Baie Marina - Floating debris",
    description: "Large amount of plastic and fishing nets floating near the marina docks.",
    xpReward: 300,
    confirmCount: 7,
    reportedBy: "ocean_guard",
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
  {
    id: 3,
    latitude: -20.2667,
    longitude: 57.3667,
    severity: "medium" as const,
    status: "active" as const,
    imageBeforeUrl: null,
    title: "Flic en Flac public beach litter",
    description: "Food packaging and drink cans scattered near the main entrance.",
    xpReward: 150,
    confirmCount: 5,
    reportedBy: "beach_patrol",
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 4,
    latitude: -20.4523,
    longitude: 57.3289,
    severity: "low" as const,
    status: "cleaned" as const,
    imageBeforeUrl: null,
    title: "Le Morne viewpoint - cleaned",
    description: "Tourist litter at the hiking trail junction. Already cleaned by local volunteers!",
    xpReward: 50,
    confirmCount: 3,
    reportedBy: "mountain_team",
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 5,
    latitude: -20.1617,
    longitude: 57.4997,
    severity: "high" as const,
    status: "active" as const,
    imageBeforeUrl: null,
    title: "Trou aux Biches - Urgent cleanup needed",
    description: "Large pile of mixed waste washed up after recent storm. Needs immediate attention.",
    xpReward: 350,
    confirmCount: 9,
    reportedBy: "storm_response",
    createdAt: new Date(Date.now() - 86400000 * 0.5).toISOString(),
  },
  {
    id: 6,
    latitude: -20.2862,
    longitude: 57.5711,
    severity: "low" as const,
    status: "active" as const,
    imageBeforeUrl: null,
    title: "Port Louis Waterfront - Minor litter",
    description: "Some food wrappers near the benches. Quick cleanup opportunity.",
    xpReward: 50,
    confirmCount: 2,
    reportedBy: "city_cleaner",
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
];

// Mock user profile
const MOCK_PROFILE = {
  id: "user-1",
  username: "island_cleaner",
  displayName: "Island Cleaner",
  profileImageUrl: null,
  xp: 450,
  level: 3,
  totalCleanups: 5,
  totalReports: 8,
  streakDays: 7,
  teamName: "Green Warriors",
  teamId: 1,
  homeLat: -20.16,
  homeLng: 57.5,
  achievements: [
    { id: 1, key: "first_report", name: "First Responder", description: "Report your first trash spot", iconEmoji: "📸" },
    { id: 2, key: "first_cleanup", name: "Clean Start", description: "Complete your first cleanup", iconEmoji: "🧹" },
    { id: 3, key: "five_cleanups", name: "Keep It Clean", description: "Complete 5 cleanups", iconEmoji: "♻️" },
  ],
  createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
};

// Mock leaderboard
const MOCK_LEADERBOARD = [
  { rank: 1, userId: "user-100", username: "eco_champion", displayName: "Eco Champion", xp: 2500, level: 8, totalCleanups: 45, profileImageUrl: null, teamName: "Green Warriors" },
  { rank: 2, userId: "user-101", username: "ocean_guardian", displayName: "Ocean Guardian", xp: 2100, level: 7, totalCleanups: 38, profileImageUrl: null, teamName: "Ocean Protectors" },
  { rank: 3, userId: "user-1", username: "island_cleaner", displayName: "Island Cleaner", xp: 450, level: 3, totalCleanups: 5, profileImageUrl: null, teamName: "Green Warriors" },
  { rank: 4, userId: "user-102", username: "beach_lover", displayName: "Beach Lover", xp: 380, level: 3, totalCleanups: 4, profileImageUrl: null, teamName: null },
  { rank: 5, userId: "user-103", username: "green_warrior", displayName: "Green Warrior", xp: 290, level: 2, totalCleanups: 3, profileImageUrl: null, teamName: "Beach Cleaners" },
];

// Mock teams
const MOCK_TEAMS = [
  { id: 1, name: "Green Warriors", memberCount: 12, totalXp: 4500, rank: 1, description: "Protecting the island one cleanup at a time." },
  { id: 2, name: "Ocean Protectors", memberCount: 8, totalXp: 3200, rank: 2, description: "Keeping our oceans clean and healthy." },
  { id: 3, name: "Beach Cleaners", memberCount: 15, totalXp: 2800, rank: 3, description: "Making Mauritius beaches pristine." },
];

export function useListTrashSpots() {
  const [data, setData] = useState(MOCK_SPOTS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  return {
    data,
    isLoading,
    refetch: () => setData([...MOCK_SPOTS]),
  };
}

export function useGetMyProfile(options?: { query?: { enabled?: boolean } }) {
  const [data] = useState(MOCK_PROFILE);
  const enabled = options?.query?.enabled ?? true;
  
  return {
    data: enabled ? data : undefined,
    isLoading: false,
  };
}

export function useGetMyAchievements() {
  return {
    data: MOCK_PROFILE.achievements,
    isLoading: false,
  };
}

export function useUpdateMyProfile() {
  const [isPending, setIsPending] = useState(false);
  
  const mutate = useCallback(async (data: { data: Record<string, unknown> }) => {
    setIsPending(true);
    await new Promise(r => setTimeout(r, 500));
    setIsPending(false);
    toast({ title: "Profile updated!" });
  }, []);

  return { mutate, isPending };
}

export function useGetLeaderboard(params?: { type?: string; limit?: number; teamId?: number }) {
  const [data] = useState(MOCK_LEADERBOARD);
  return { data, isLoading: false };
}

export function useListTeams() {
  const [data] = useState(MOCK_TEAMS);
  return { data, isLoading: false };
}

export function useCreateTeam(options?: { mutation?: { onSuccess?: () => void } }) {
  const [isPending, setIsPending] = useState(false);
  
  const mutate = useCallback(async (data: { data: { name: string; description?: string } }) => {
    setIsPending(true);
    await new Promise(r => setTimeout(r, 500));
    setIsPending(false);
    options?.mutation?.onSuccess?.();
  }, [options]);

  return { mutate, isPending };
}

export function useJoinTeam(options?: { mutation?: { onSuccess?: () => void } }) {
  const [isPending, setIsPending] = useState(false);
  
  const mutate = useCallback(async (data: { teamId: number }) => {
    setIsPending(true);
    await new Promise(r => setTimeout(r, 500));
    setIsPending(false);
    options?.mutation?.onSuccess?.();
  }, [options]);

  return { mutate, isPending };
}

export function useGetTrashSpot(spotId: string | number) {
  const spot = MOCK_SPOTS.find(s => String(s.id) === String(spotId));
  return { data: spot, isLoading: false };
}

export function useDeleteTrashSpot() {
  const [isPending, setIsPending] = useState(false);
  
  const mutateAsync = useCallback(async (data: { spotId: number }) => {
    setIsPending(true);
    await new Promise(r => setTimeout(r, 500));
    setIsPending(false);
    toast({ title: "Spot deleted" });
  }, []);

  return { mutateAsync, isPending };
}

export function useReportTrashSpot(options?: { mutation?: { onSuccess?: () => void; onError?: (err: Error) => void } }) {
  const [isPending, setIsPending] = useState(false);
  
  const mutate = useCallback(async (data: { data: Record<string, unknown> }) => {
    setIsPending(true);
    await new Promise(r => setTimeout(r, 800));
    setIsPending(false);
    options?.mutation?.onSuccess?.();
  }, [options]);

  return { mutate, isPending };
}

export function useSubmitCleanup(options?: { mutation?: { onSuccess?: (res: { xpAwarded?: number }) => void; onError?: (err: Error) => void } }) {
  const [isPending, setIsPending] = useState(false);
  
  const mutate = useCallback(async (data: { data: { spotId: number; imageObjectPath: string } }) => {
    setIsPending(true);
    await new Promise(r => setTimeout(r, 800));
    setIsPending(false);
    options?.mutation?.onSuccess?.({ xpAwarded: 150 });
  }, [options]);

  return { mutate, isPending };
}

// Mock upload hook
export function useUpload(options?: { onSuccess?: (res: { objectPath: string }) => void; onError?: () => void }) {
  const [isUploading, setIsUploading] = useState(false);
  
  const uploadFile = useCallback(async (file: File) => {
    setIsUploading(true);
    await new Promise(r => setTimeout(r, 1000));
    setIsUploading(false);
    options?.onSuccess?.({ objectPath: `/uploads/${file.name}` });
  }, [options]);

  return { uploadFile, isUploading };
}

// Query key helpers for react-query invalidation
export const getListTrashSpotsQueryKey = () => ["trash-spots"];
export const getGetMyProfileQueryKey = () => ["my-profile"];
export const getGetTrashSpotQueryKey = (id: number) => ["trash-spot", id];
export const getListTeamsQueryKey = () => ["teams"];

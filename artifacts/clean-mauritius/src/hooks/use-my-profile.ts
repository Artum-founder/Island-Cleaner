import { useGetMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useDemo } from "@/contexts/DemoContext";

/** The signed-in person's profile, or the example one in the demo. */
export function useMyProfile() {
  const { isAuthenticated } = useAuth();
  const { isDemoMode } = useDemo();
  return useGetMyProfile({
    query: { enabled: isAuthenticated || isDemoMode, queryKey: getGetMyProfileQueryKey() },
  });
}

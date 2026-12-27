import { useState, useCallback, useEffect } from "react";

export type GeoStatus = "idle" | "requesting" | "granted" | "denied" | "unavailable";

export interface GeoState {
  status: GeoStatus;
  location: { lat: number; lng: number } | null;
  accuracy: number | null;
  error: string | null;
}

export function useGeolocation(autoRequest = false) {
  const [state, setState] = useState<GeoState>({
    status: "idle",
    location: null,
    accuracy: null,
    error: null,
  });

  const request = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setState({
        status: "unavailable",
        location: null,
        accuracy: null,
        error: "Geolocation is not supported by your browser.",
      });
      return;
    }

    setState((s) => ({ ...s, status: "requesting", error: null }));

    const locate = (precise: boolean) => navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({
          status: "granted",
          location: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          accuracy: pos.coords.accuracy,
          error: null,
        });
      },
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        // A precise fix can time out indoors; a rough one is better than none.
        if (!denied && precise) {
          locate(false);
          return;
        }
        setState((s) => ({
          ...s,
          status: denied ? "denied" : "unavailable",
          error: denied ? "Your phone is blocking location." : "Could not find you. Try again, or paste your location.",
        }));
      },
      { enableHighAccuracy: precise, timeout: 12000, maximumAge: 60_000 },
    );
    locate(true);
  }, []);

  useEffect(() => {
    if (autoRequest) request();
  }, [autoRequest, request]);

  return { ...state, request };
}

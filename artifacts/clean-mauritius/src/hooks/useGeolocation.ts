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

    navigator.geolocation.getCurrentPosition(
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
        setState((s) => ({
          ...s,
          status: "denied",
          error: denied
            ? "Location access was denied. You can tap the map to place your pin manually."
            : "Could not get your location. Tap the map to place your pin manually.",
        }));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60_000 },
    );
  }, []);

  useEffect(() => {
    if (autoRequest) request();
  }, [autoRequest, request]);

  return { ...state, request };
}

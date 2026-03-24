import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  ZoomControl,
  useMapEvents,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useListTrashSpots, useGetMyProfile } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useDemo } from "@/contexts/DemoContext";
import { Link } from "wouter";
import { PlusCircle, Filter, FlaskConical, LocateFixed, MapPin, X, ChevronRight, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SpotDetailSheet } from "@/components/SpotDetailSheet";

// ── Platform detection ─────────────────────────────────────────────────────
function detectPlatform(): "ios" | "android" | "desktop" {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

// ── Location permission denied bottom sheet ────────────────────────────────
function LocationDeniedSheet({ onRetry, onDismiss }: { onRetry: () => void; onDismiss: () => void }) {
  const platform = detectPlatform();

  // iOS Safari: the most reliable method is the in-browser "aA" menu.
  // Going to System Settings works but Safari caches the old denial and
  // requires a hard-close + reopen of the tab. The "aA" menu is immediate.
  const config: { title: string; note?: string; steps: string[]; cta: string; action: () => void } =
    platform === "ios"
      ? {
          title: "Allow Location on iPhone",
          note: 'iOS tip: use the "aA" menu — it\'s faster than System Settings.',
          steps: [
            'Tap the "aA" (or "AA") icon in the Safari address bar',
            'Tap "Website Settings"',
            'Set Location to "Allow"',
            "Come back here and tap Reload below",
          ],
          cta: "Reload Page",
          action: () => window.location.reload(),
        }
      : platform === "android"
      ? {
          title: "Allow Location on Android",
          steps: [
            "Tap the lock 🔒 or info ℹ icon in the address bar",
            "Tap Permissions → Location",
            'Choose "Allow" or "Allow while using the app"',
            'Tap "Try Again" below',
          ],
          cta: "Try Again",
          action: onRetry,
        }
      : {
          title: "Allow Location in Your Browser",
          steps: [
            "Click the lock icon 🔒 in the address bar",
            "Open Site Settings or Permissions",
            'Set Location to "Allow"',
            'Click "Try Again" below',
          ],
          cta: "Try Again",
          action: onRetry,
        };

  return (
    <div className="absolute bottom-0 left-0 right-0 z-[500] animate-slide-up">
      <div className="bg-card border-t border-border rounded-t-2xl shadow-2xl px-5 pt-5"
           style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}>
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
              <MapPin size={18} className="text-orange-500" />
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">{config.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Location access was blocked</p>
            </div>
          </div>
          <button onClick={onDismiss} className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0 ml-2 mt-0.5">
            <X size={14} />
          </button>
        </div>

        {/* iOS tip callout */}
        {config.note && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 mb-3 text-xs text-blue-700 font-medium">
            💡 {config.note}
          </div>
        )}

        {/* Steps */}
        <ol className="space-y-2 mb-4">
          {config.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm">
              <span className="shrink-0 w-5 h-5 rounded-full bg-primary/15 text-primary font-bold text-xs flex items-center justify-center mt-0.5">
                {i + 1}
              </span>
              <span className="text-foreground/80 leading-snug">{step}</span>
            </li>
          ))}
        </ol>

        <Button onClick={config.action} className="w-full mb-3">
          {config.cta}
        </Button>

        {/* iOS secondary: also offer Try Again in case aA method didn't need reload */}
        {platform === "ios" && (
          <button
            onClick={onRetry}
            className="w-full text-center text-xs text-muted-foreground py-1 hover:text-foreground transition-colors"
          >
            Already enabled? Try without reloading
          </button>
        )}
      </div>
    </div>
  );
}

// ── Map tile invalidator — fixes blank/partial tiles after Framer opacity fade ─
function MapInvalidator() {
  const map = useMap();
  useEffect(() => {
    // Small delay so the parent motion.div opacity animation has finished
    const t = setTimeout(() => map.invalidateSize(), 350);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

delete (L.Icon.Default.prototype as any)._getIconUrl;

const MAURITIUS_CENTER: [number, number] = [-20.25, 57.55];

const getMarkerIcon = (severity: string, status: string, isDemo = false) => {
  let color = "#f59e0b";
  let size = 22;

  if (status === "cleaned") {
    color = isDemo ? "#a3e635" : "#10b981";
    size = 18;
  } else if (severity === "high") {
    color = isDemo ? "#fb923c" : "#ef4444";
    size = 28;
  } else if (severity === "medium") {
    color = isDemo ? "#fbbf24" : "#f59e0b";
    size = 22;
  } else if (severity === "low") {
    color = isDemo ? "#86efac" : "#22c55e";
    size = 18;
  }

  const html = `
    <div style="
      background-color: ${color};
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      border: 3px ${isDemo ? "dashed" : "solid"} white;
      box-shadow: 0 3px 10px rgba(0,0,0,0.35);
      transform: translate(-50%, -50%);
      ${isDemo ? "opacity: 0.85;" : ""}
    "></div>
  `;

  return L.divIcon({
    className: "custom-leaflet-marker bg-transparent border-0",
    html,
    iconSize: [0, 0],
  });
};

const myLocationIcon = L.divIcon({
  className: "bg-transparent border-0",
  html: `<div style="
    width: 18px; height: 18px; border-radius: 50%;
    background: #3b82f6; border: 3px solid white;
    box-shadow: 0 0 0 4px rgba(59,130,246,0.3), 0 3px 10px rgba(0,0,0,0.3);
    transform: translate(-50%, -50%);
  "></div>`,
  iconSize: [0, 0],
});

function FlyToLocation({ lat, lng, trigger }: { lat: number; lng: number; trigger: number }) {
  const map = useMap();
  const prevTrigger = useRef(-1);
  useEffect(() => {
    if (trigger > 0 && trigger !== prevTrigger.current) {
      prevTrigger.current = trigger;
      map.flyTo([lat, lng], 15, { animate: true, duration: 1.2 });
    }
  }, [trigger, lat, lng, map]);
  return null;
}

function InitialCenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (!done.current) {
      done.current = true;
      map.setView([lat, lng], 13, { animate: false });
    }
  }, [lat, lng, map]);
  return null;
}

function BoundsTracker({ onChange }: { onChange: (b: any) => void }) {
  useMapEvents({
    moveend(e) { const b = e.target.getBounds(); onChange({ minLat: b.getSouth(), maxLat: b.getNorth(), minLng: b.getWest(), maxLng: b.getEast() }); },
    zoomend(e) { const b = e.target.getBounds(); onChange({ minLat: b.getSouth(), maxLat: b.getNorth(), minLng: b.getWest(), maxLng: b.getEast() }); },
  });
  return null;
}

type StatusFilter = "all" | "active" | "cleaned";

export default function MapPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { isDemoMode, demoUser } = useDemo();
  const [filter, setFilter] = useState<StatusFilter>("active");
  const [showFilter, setShowFilter] = useState(false);

  const [selectedSpot, setSelectedSpot] = useState<any | null>(null);

  const [gpsLocation, setGpsLocation] = useState<[number, number] | null>(null);
  // 'unknown' = not yet queried, 'prompt' = will ask, 'granted' = allowed, 'denied' = blocked
  const [gpsPermission, setGpsPermission] = useState<"unknown" | "prompt" | "granted" | "denied">("unknown");
  const [showDeniedSheet, setShowDeniedSheet] = useState(false);
  const [flyTrigger, setFlyTrigger] = useState(0);
  const permStatusRef = useRef<PermissionStatus | null>(null);

  const { data: profile } = useGetMyProfile({
    query: { enabled: isAuthenticated && !authLoading && !isDemoMode }
  } as any);

  const { data: realSpots, isLoading, refetch: refetchSpots } = useListTrashSpots();

  const homeLat = isDemoMode ? (demoUser?.homeLat ?? null) : (profile?.homeLat ?? null);
  const homeLng = isDemoMode ? (demoUser?.homeLng ?? null) : (profile?.homeLng ?? null);

  const allSpots = [
    ...(realSpots ?? []),
    ...(isDemoMode ? (demoUser?.spots ?? []) : []),
  ];

  const visibleSpots = allSpots.filter((s) => {
    if (filter === "active") return s.status !== "cleaned";
    if (filter === "cleaned") return s.status === "cleaned";
    return true;
  });

  const activeCount = allSpots.filter((s) => s.status !== "cleaned").length;

  // Request GPS position and handle the result
  const requestGps = useCallback((flyAfter = false) => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLocation([pos.coords.latitude, pos.coords.longitude]);
        setGpsPermission("granted");
        setShowDeniedSheet(false);
        if (flyAfter) setFlyTrigger((t) => t + 1);
      },
      (err) => {
        if (err.code === 1 /* PERMISSION_DENIED */) {
          setGpsPermission("denied");
          setShowDeniedSheet(true);
        }
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }, []);

  // On mount: query permission state first, then act accordingly
  useEffect(() => {
    if (!navigator.geolocation) return;

    // Permissions API: supported on Android Chrome; on iOS it may be absent or return 'prompt' always
    if ("permissions" in navigator) {
      navigator.permissions.query({ name: "geolocation" as PermissionName }).then((status) => {
        permStatusRef.current = status;
        setGpsPermission(status.state as "prompt" | "granted" | "denied");

        if (status.state === "granted") {
          requestGps(false);
        } else if (status.state === "prompt") {
          // Will ask — auto-trigger the browser prompt
          requestGps(false);
        }
        // If denied — don't auto-request (it would silently fail); wait for user to tap the button

        // Listen for changes (e.g. user enables in settings while app is open)
        status.onchange = () => {
          setGpsPermission(status.state as "prompt" | "granted" | "denied");
          if (status.state === "granted") {
            requestGps(false);
            setShowDeniedSheet(false);
          }
        };
      }).catch(() => {
        // Permissions API not supported — just try requesting
        requestGps(false);
      });
    } else {
      // No Permissions API (some older iOS Safari) — just request directly
      requestGps(false);
    }

    return () => {
      if (permStatusRef.current) permStatusRef.current.onchange = null;
    };
  }, [requestGps]);

  const handleLocateMe = useCallback(() => {
    if (gpsPermission === "denied") {
      setShowDeniedSheet(true);
      return;
    }
    if (gpsLocation) {
      setFlyTrigger((t) => t + 1);
      return;
    }
    requestGps(true);
  }, [gpsPermission, gpsLocation, requestGps]);

  const handleRetry = useCallback(() => {
    requestGps(true);
  }, [requestGps]);

  const mapCenter = gpsLocation ?? (homeLat && homeLng ? [homeLat, homeLng] as [number, number] : MAURITIUS_CENTER);

  return (
    <div className="relative w-full h-full bg-slate-100 flex flex-col">
      {/* Floating Header */}
      <div className="absolute top-4 left-4 right-4 z-[400] pointer-events-none">
        <div className={`backdrop-blur-md p-3 md:p-4 rounded-2xl shadow-lg border flex items-center justify-between pointer-events-auto gap-3 transition-colors duration-300 ${
          filter === "cleaned"
            ? "bg-emerald-50/95 border-emerald-200/70"
            : "bg-card/90 border-white/50"
        }`}>
          <div>
            <h2 className={`font-bold text-base md:text-lg leading-tight flex items-center gap-2 ${filter === "cleaned" ? "text-emerald-800" : ""}`}>
              {filter === "cleaned" ? (
                <><CheckCheck size={18} className="text-emerald-600" /> Cleaned Spots</>
              ) : filter === "active" ? (
                "Active Zones"
              ) : (
                "All Spots"
              )}
              {isDemoMode && (
                <span className="text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <FlaskConical size={10} /> Demo
                </span>
              )}
            </h2>
            <p className={`text-xs md:text-sm ${filter === "cleaned" ? "text-emerald-700/70" : "text-muted-foreground"}`}>
              {isLoading ? "Loading spots…" : filter === "cleaned"
                ? `${allSpots.filter(s => s.status === "cleaned").length} verified clean`
                : `${activeCount} spot${activeCount !== 1 ? "s" : ""} need cleaning`
              }
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Cleaned Map toggle */}
            <button
              onClick={() => setFilter(f => f === "cleaned" ? "active" : "cleaned")}
              title={filter === "cleaned" ? "Show active spots" : "Show cleaned spots map"}
              className={`h-9 px-3 rounded-full flex items-center gap-1.5 text-xs font-bold transition-colors ${
                filter === "cleaned"
                  ? "bg-emerald-600 text-white"
                  : "bg-muted/60 text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700"
              }`}
            >
              <CheckCheck size={14} />
              <span className="hidden sm:inline">{filter === "cleaned" ? "Cleaned" : "Cleaned"}</span>
            </button>

            <div className="relative">
              <button
                onClick={() => setShowFilter((v) => !v)}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  filter === "cleaned"
                    ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                    : "bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                <Filter size={16} />
              </button>
              {showFilter && (
                <div className="absolute right-0 top-11 bg-card border border-border rounded-xl shadow-xl p-2 w-44 z-10 space-y-1">
                  {(["all", "active", "cleaned"] as StatusFilter[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => { setFilter(f); setShowFilter(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                        filter === f ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                      }`}
                    >
                      {f === "all" ? "All Spots" : f === "active" ? "Needs Cleaning" : "Cleaned ✓"}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* GPS / My Location button */}
            <button
              onClick={handleLocateMe}
              title={
                gpsPermission === "denied"
                  ? "Location blocked — tap for help"
                  : gpsLocation
                  ? "Centre on my location"
                  : "Find my location"
              }
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                gpsPermission === "denied"
                  ? "bg-orange-50 text-orange-400 hover:bg-orange-100"
                  : gpsLocation
                  ? "bg-primary/15 text-primary hover:bg-primary/25"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted"
              }`}
            >
              <LocateFixed size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="absolute top-[88px] left-4 z-[400] pointer-events-none">
        <div className="bg-card/85 backdrop-blur-md px-3 py-2 rounded-xl shadow-md border border-white/40 flex items-center gap-3 text-xs font-semibold text-muted-foreground pointer-events-none flex-wrap">
          <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-full bg-red-500 border-2 border-white shadow" /> High</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-white shadow" /> Medium</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rounded-full bg-green-400 border-2 border-white shadow" /> Low</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rounded-full bg-emerald-500 border-2 border-white shadow" /> Done</span>
          {isDemoMode && <span className="flex items-center gap-1.5 text-amber-600"><span className="inline-block w-2 h-2 rounded-full border-2 border-dashed border-amber-500" /> Demo</span>}
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 w-full relative z-0">
        <MapContainer
          center={mapCenter}
          zoom={11}
          className="w-full h-full"
          zoomControl={false}
          minZoom={9}
          maxZoom={18}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />
          <ZoomControl position="bottomleft" />
          <BoundsTracker onChange={() => {}} />
          <MapInvalidator />

          {/* Fly to GPS when user clicks locate button */}
          {gpsLocation && (
            <FlyToLocation lat={gpsLocation[0]} lng={gpsLocation[1]} trigger={flyTrigger} />
          )}

          {/* Show blue dot at GPS location */}
          {gpsLocation && (
            <Marker position={gpsLocation} icon={myLocationIcon}>
              <Popup><div className="text-sm font-semibold text-blue-600">Your location</div></Popup>
            </Marker>
          )}

          {/* Set initial view to home or GPS if available */}
          {(homeLat && homeLng) && (
            <InitialCenter lat={homeLat} lng={homeLng} />
          )}

          {visibleSpots.map((spot) => {
            const isDemo = "isDemo" in spot && spot.isDemo === true;
            const spotId = String(spot.id);
            const isCleaned = spot.status === "cleaned";
            return (
              <Marker
                key={`${isDemo ? "demo" : "real"}-${spotId}`}
                position={[spot.latitude, spot.longitude]}
                icon={getMarkerIcon(spot.severity, spot.status, isDemo)}
              >
                <Popup maxWidth={260} className="clean-popup">
                  <div className="font-sans py-0.5">
                    {/* Title + XP */}
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <p className="font-bold text-sm leading-snug flex-1">{spot.title || "Reported Trash"}</p>
                      <span className="shrink-0 bg-primary/10 text-primary font-black text-xs px-2 py-1 rounded-lg whitespace-nowrap">
                        +{spot.xpReward ?? 150} XP
                      </span>
                    </div>

                    {/* Severity / status chip */}
                    <span className={`inline-block mb-2.5 text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${
                      isCleaned ? "bg-green-100 text-green-700"
                      : spot.severity === "high" ? "bg-red-100 text-red-700"
                      : spot.severity === "medium" ? "bg-orange-100 text-orange-700"
                      : "bg-green-50 text-green-600"
                    }`}>
                      {isCleaned ? "✓ Cleaned" : spot.severity}
                    </span>

                    {/* View Details button — opens full sheet */}
                    <button
                      onClick={() => setSelectedSpot(spot)}
                      className="w-full flex items-center justify-between bg-muted/70 hover:bg-muted rounded-xl px-3 py-2 text-sm font-semibold transition-colors"
                    >
                      <span>See Full Details</span>
                      <ChevronRight size={15} className="text-muted-foreground" />
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Report FAB — positioned above the fixed bottom nav with safe-area clearance */}
      <div className="absolute right-4 z-[400]" style={{ bottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}>
        <Link href="/report">
          <button className="group flex items-center justify-center w-16 h-16 bg-primary text-primary-foreground rounded-full shadow-[0_10px_25px_rgba(34,197,94,0.6)] hover:scale-105 active:scale-95 transition-all duration-300">
            <PlusCircle size={32} className="group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </Link>
      </div>

      {/* Spot detail sheet — slides up when a spot is selected */}
      {selectedSpot && (
        <SpotDetailSheet
          spot={selectedSpot}
          onClose={() => setSelectedSpot(null)}
          currentUserId={isAuthenticated && !isDemoMode ? (profile?.id ?? null) : null}
          onDelete={() => {
            setSelectedSpot(null);
            refetchSpots();
          }}
        />
      )}

      {/* Location denied bottom sheet */}
      {showDeniedSheet && !selectedSpot && (
        <LocationDeniedSheet
          onRetry={handleRetry}
          onDismiss={() => setShowDeniedSheet(false)}
        />
      )}
    </div>
  );
}

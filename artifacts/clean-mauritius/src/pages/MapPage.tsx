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
import { PlusCircle, Navigation, Filter, FlaskConical, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/Button";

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
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [showFilter, setShowFilter] = useState(false);

  const [gpsLocation, setGpsLocation] = useState<[number, number] | null>(null);
  const [gpsError, setGpsError] = useState(false);
  const [flyTrigger, setFlyTrigger] = useState(0);

  const { data: profile } = useGetMyProfile({
    query: { enabled: isAuthenticated && !authLoading && !isDemoMode }
  } as any);

  const { data: realSpots, isLoading } = useListTrashSpots();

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

  // Auto-request GPS on mount — triggers the browser permission prompt immediately
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLocation([pos.coords.latitude, pos.coords.longitude]);
        setGpsError(false);
      },
      () => setGpsError(true),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const handleLocateMe = useCallback(() => {
    if (gpsLocation) {
      setFlyTrigger((t) => t + 1);
      return;
    }
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLocation([pos.coords.latitude, pos.coords.longitude]);
        setGpsError(false);
        setFlyTrigger((t) => t + 1);
      },
      () => setGpsError(true),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [gpsLocation]);

  const mapCenter = gpsLocation ?? (homeLat && homeLng ? [homeLat, homeLng] as [number, number] : MAURITIUS_CENTER);

  return (
    <div className="relative w-full h-full bg-slate-100 flex flex-col">
      {/* Floating Header */}
      <div className="absolute top-4 left-4 right-4 z-[400] pointer-events-none">
        <div className="bg-card/90 backdrop-blur-md p-3 md:p-4 rounded-2xl shadow-lg border border-white/50 flex items-center justify-between pointer-events-auto gap-3">
          <div>
            <h2 className="font-bold text-base md:text-lg leading-tight flex items-center gap-2">
              Active Zones
              {isDemoMode && (
                <span className="text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <FlaskConical size={10} /> Demo
                </span>
              )}
            </h2>
            <p className="text-xs md:text-sm text-muted-foreground">
              {isLoading ? "Loading spots…" : `${activeCount} spot${activeCount !== 1 ? "s" : ""} need cleaning`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setShowFilter((v) => !v)}
                className="w-9 h-9 rounded-full bg-muted/60 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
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
              title="Find my location"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                gpsLocation
                  ? "bg-primary/15 text-primary hover:bg-primary/25"
                  : gpsError
                  ? "bg-red-50 text-red-400 hover:bg-red-100"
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
            return (
              <Marker
                key={`${isDemo ? "demo" : "real"}-${spotId}`}
                position={[spot.latitude, spot.longitude]}
                icon={getMarkerIcon(spot.severity, spot.status, isDemo)}
              >
                <Popup maxWidth={280} className="clean-popup">
                  <div className="font-sans">
                    {isDemo && (
                      <div className="flex items-center gap-1 text-amber-600 text-xs font-bold mb-2 bg-amber-50 px-2 py-1 rounded-md">
                        <FlaskConical size={11} /> Demo spot (session only)
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="font-bold text-base leading-tight">{spot.title || "Reported Trash"}</p>
                        <span
                          className={`inline-block mt-1 text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${
                            spot.status === "cleaned"
                              ? "bg-green-100 text-green-700"
                              : spot.severity === "high"
                              ? "bg-red-100 text-red-700"
                              : spot.severity === "medium"
                              ? "bg-orange-100 text-orange-700"
                              : "bg-green-50 text-green-600"
                          }`}
                        >
                          {spot.status === "cleaned" ? "✓ Cleaned" : spot.severity}
                        </span>
                      </div>
                      <div className="shrink-0 bg-primary/10 text-primary font-black text-sm px-2 py-1 rounded-xl whitespace-nowrap">
                        +{spot.xpReward ?? 150} XP
                      </div>
                    </div>

                    {spot.description && (
                      <p className="text-xs text-gray-500 mb-3 leading-relaxed">{spot.description}</p>
                    )}

                    {spot.status !== "cleaned" ? (
                      isDemo && "isDemo" in spot ? (
                        <div className="w-full py-1.5 bg-amber-50 text-amber-700 text-center font-bold text-xs rounded-xl border border-amber-200">
                          Demo spot — explore real spots to clean up!
                        </div>
                      ) : (
                        <Link href={`/cleanup/${spot.id}`}>
                          <Button className="w-full shadow-none" size="sm">
                            Clean This Up!
                          </Button>
                        </Link>
                      )
                    ) : (
                      <div className="w-full py-1.5 bg-green-50 text-green-700 text-center font-bold text-xs rounded-xl border border-green-200">
                        ✨ Already Cleaned — Great Work!
                      </div>
                    )}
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
    </div>
  );
}

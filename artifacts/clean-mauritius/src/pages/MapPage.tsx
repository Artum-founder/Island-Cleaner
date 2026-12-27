import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import {
  getListPendingCleanupsQueryKey, useListPartners, useListPendingCleanups, useListTrashSpots, type TrashSpot,
} from "@workspace/api-client-react";
import { Check, ChevronRight, ExternalLink, LocateFixed, Loader2, MapPin, ShieldCheck, X } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/Button";
import { SpotDetailSheet } from "@/components/SpotDetailSheet";
import { WORLD_VIEW } from "@/lib/geo";
import { areaIcon, spotIcon } from "@/lib/map-icons";
import { PLACES, type Area } from "@/demo/data";
import { PARTNER_TYPES, safeUrl, siteName } from "@/lib/partners";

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
            "Tap the lock or info icon in the address bar",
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
            "Click the lock icon in the address bar",
            "Open Site Settings or Permissions",
            'Set Location to "Allow"',
            'Click "Try Again" below',
          ],
          cta: "Try Again",
          action: onRetry,
        };

  return (
    <div className="absolute bottom-0 left-0 right-0 z-[500] animate-slide-up">
      <div className="bg-card border-t border-border rounded-t-2xl shadow-2xl px-5 py-5">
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
          <button onClick={onDismiss} aria-label="Close" className="w-11 h-11 rounded-full bg-muted flex items-center justify-center shrink-0 ml-2">
            <X size={14} />
          </button>
        </div>

        {/* iOS tip callout */}
        {config.note && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 mb-3 text-xs text-blue-700 font-medium">
            {config.note}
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
            className="w-full text-center text-sm text-muted-foreground min-h-11 hover:text-foreground transition-colors"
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

const partnerIcon = L.divIcon({
  className: "bg-transparent border-0",
  html: `<div style="
    width: 34px; height: 34px; border-radius: 12px; background: #0284c7; border: 3px solid white;
    box-shadow: 0 3px 10px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center;
  "><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M9.5 20v-5h5v5"/></svg></div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  popupAnchor: [0, -16],
});

type View = { center: [number, number]; zoom: number; bounds?: [number, number][] };

/** From this zoom level the area bubbles give way to the spots themselves. */
const CLOSE_ZOOM = 11;
const inArea = (s: TrashSpot, a: Area) => Math.abs(s.latitude - a.lat) < 0.08 && Math.abs(s.longitude - a.lng) < 0.08;

/** Frames every spot of an area below the top card. */
function flyToArea(map: L.Map, a: Area, spots: TrashSpot[]) {
  const points = spots.filter((s) => inArea(s, a)).map((s): [number, number] => [s.latitude, s.longitude]);
  map.flyToBounds(points.length ? points : [[a.lat, a.lng]], {
    paddingTopLeft: [50, 260], paddingBottomRight: [70, 80], maxZoom: 14, duration: 1,
  });
}

/** Zoomed out, the demo shows one bubble per clean-up area; zoomed in, the spots. */
function Areas({ areas, spots, focus, onZoom }: {
  areas: Area[]; spots: TrashSpot[]; focus: Area | null; onZoom: (close: boolean) => void;
}) {
  const map = useMap();
  const [close, setClose] = useState(() => map.getZoom() >= CLOSE_ZOOM);
  const update = () => {
    setClose(map.getZoom() >= CLOSE_ZOOM);
    onZoom(map.getZoom() >= CLOSE_ZOOM);
  };
  useMapEvents({ zoomend: update });
  useEffect(update, [map]);
  useEffect(() => {
    if (focus) flyToArea(map, focus, spots);
  }, [focus, map]);
  if (close) return null;
  return areas.map((a) => (
    <Marker key={a.name} position={[a.lat, a.lng]} title={a.name}
      icon={areaIcon(a.name, spots.filter((s) => s.status !== "cleaned" && inArea(s, a)).length)}
      eventHandlers={{ click: () => flyToArea(map, a, spots) }} />
  ));
}

/**
 * Settles the opening view once: home spot, then city, then GPS. The profile can arrive after the
 * map has mounted. Stops for good as soon as the person touches the map.
 */
function InitialView({ target }: { target: View | null }) {
  const map = useMap();
  const settled = useRef(false);

  useEffect(() => {
    const el = map.getContainer();
    const stop = () => { settled.current = true; };
    const events = ["pointerdown", "wheel", "keydown"] as const;
    events.forEach((e) => el.addEventListener(e, stop, { passive: true }));
    return () => events.forEach((e) => el.removeEventListener(e, stop));
  }, [map]);

  useEffect(() => {
    if (!target || settled.current) return;
    settled.current = true;
    if (target.bounds) map.fitBounds(target.bounds, { paddingTopLeft: [60, 250], paddingBottomRight: [60, 70], animate: false });
    else map.setView(target.center, target.zoom, { animate: false });
  }, [map, target]);
  return null;
}

function FlyToLocation({ location, trigger }: { location: [number, number]; trigger: number }) {
  const map = useMap();
  const last = useRef(0);
  useEffect(() => {
    if (trigger > last.current) {
      last.current = trigger;
      map.flyTo(location, 15, { duration: 1.2 });
    }
  }, [trigger, location, map]);
  return null;
}

type StatusFilter = "active" | "cleaned" | "all";
const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "active", label: "To clean" },
  { id: "cleaned", label: "Cleaned" },
  { id: "all", label: "All" },
];

export default function MapPage() {
  const { isLoading: authLoading } = useAuth();
  const { isDemoMode, place } = useDemo();
  const areas = place ? PLACES[place].areas : null;
  const [focus, setFocus] = useState<Area | null>(null);
  const [zoomedIn, setZoomedIn] = useState(false);
  const { data: profile, isLoading: profileLoading } = useMyProfile();
  const [filter, setFilter] = useState<StatusFilter>("active");
  const [selectedSpot, setSelectedSpot] = useState<TrashSpot | null>(null);

  const [gps, setGps] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  const [showDeniedSheet, setShowDeniedSheet] = useState(false);
  const [flyTrigger, setFlyTrigger] = useState(0);

  const { data: spots, isLoading, isError, refetch: refetchSpots } = useListTrashSpots();
  const { data: partners } = useListPartners();
  const { data: pending } = useListPendingCleanups();
  const toVerify = (pending ?? []).filter((c) => !c.hasVoted && c.userId !== profile?.id).length;

  const homeLat = profile?.homeLat;
  const homeLng = profile?.homeLng;
  const cityLat = profile?.cityLat;
  const cityLng = profile?.cityLng;
  const profileReady = !profileLoading && (isDemoMode || !authLoading);
  const hasPlace = (homeLat != null && homeLng != null) || (cityLat != null && cityLng != null);

  const target = useMemo<View | null>(() => {
    if (!profileReady) return null;
    // The demo opens on all its clean-up areas, unless a home or another city was chosen there.
    if (place && homeLat == null && cityLat === PLACES[place].lat) {
      const at = PLACES[place];
      return { center: [at.lat, at.lng], zoom: 10, bounds: at.areas.map((a): [number, number] => [a.lat, a.lng]) };
    }
    if (homeLat != null && homeLng != null) return { center: [homeLat, homeLng], zoom: 14 };
    if (cityLat != null && cityLng != null) return { center: [cityLat, cityLng], zoom: 12 };
    if (gps) return { center: gps, zoom: 14 };
    return null;
  }, [profileReady, homeLat, homeLng, cityLat, cityLng, gps, place]);
  const start = useRef<View>(target ?? WORLD_VIEW);

  const visibleSpots = (spots ?? []).filter((s) =>
    filter === "all" ? true : filter === "cleaned" ? s.status === "cleaned" : s.status !== "cleaned",
  );

  const requestGps = useCallback((asked: boolean) => {
    if (!navigator.geolocation) {
      if (asked) toast({ title: "This browser cannot share your location", variant: "destructive" });
      return;
    }
    if (asked) setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps([pos.coords.latitude, pos.coords.longitude]);
        setLocating(false);
        setShowDeniedSheet(false);
        if (asked) setFlyTrigger((t) => t + 1);
      },
      (err) => {
        setLocating(false);
        if (!asked) return;
        if (err.code === err.PERMISSION_DENIED) setShowDeniedSheet(true);
        else toast({ title: "Could not find you", description: "Try again in a moment.", variant: "destructive" });
      },
      { enableHighAccuracy: asked, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  // Ask for GPS on opening only when nothing else tells us where to start; otherwise use it if already allowed.
  useEffect(() => {
    if (!profileReady || isDemoMode) return;
    if (!hasPlace) {
      requestGps(false);
      return;
    }
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((status) => { if (status.state === "granted") requestGps(false); })
      .catch(() => {});
  }, [profileReady, hasPlace, isDemoMode, requestGps]);

  return (
    <div className="relative w-full h-full bg-sky-100">
      <div className="absolute top-3 inset-x-3 z-[400] md:max-w-md bg-card/95 backdrop-blur-md rounded-3xl shadow-lg p-2.5">
        <div className="flex items-center justify-between gap-2 pl-2">
          <div className="min-w-0">
            <h1 className="text-lg leading-tight truncate flex items-center gap-2">
              Cleanup map
            </h1>
            <p className="text-xs text-muted-foreground truncate" data-testid="text-spot-count">
              {isLoading ? "Loading spots" : isError ? (
                <button onClick={() => refetchSpots()} className="underline font-bold">Spots did not load. Try again</button>
              ) : `${visibleSpots.length} ${visibleSpots.length === 1 ? "spot" : "spots"} ${isDemoMode ? "in the demo" : "worldwide"}`}
            </p>
          </div>
          <Link href="/verify" data-testid="link-verify" className="shrink-0 min-h-11 px-3.5 rounded-2xl bg-secondary/12 text-sky-800 font-bold text-sm flex items-center gap-1.5">
            <ShieldCheck size={18} /> Verify
            {toVerify > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-sky-700 text-white text-xs flex items-center justify-center" aria-label={`${toVerify} waiting`}>{toVerify}</span>}
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-1 bg-muted rounded-2xl p-1 mt-2">
          {FILTERS.map((f) => (
            <button key={f.id} aria-pressed={filter === f.id} data-testid={`filter-${f.id}`} onClick={() => setFilter(f.id)}
              className={`min-h-11 rounded-xl text-sm font-bold ${filter === f.id ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
              {f.label}
            </button>
          ))}
        </div>
        {areas && (
          <div className="grid grid-cols-3 gap-1.5 pt-2">
            {areas.map((a) => (
              <button key={a.name} data-testid={`area-${a.name}`} onClick={() => setFocus({ ...a })}
                className="min-h-11 rounded-2xl bg-primary/10 text-green-900 leading-tight">
                <span className="block text-sm font-bold">{a.name}</span>
                <span className="block text-[11px]">{a.note}</span>
              </button>
            ))}
          </div>
        )}
        <ul className="flex items-center justify-between gap-2 px-2 pt-2 text-[11px] font-semibold text-muted-foreground">
          {[
            ["High", "bg-red-500 rounded-full"], ["Medium", "bg-amber-500 rounded-full"], ["Low", "bg-green-500 rounded-full"],
            ["Cleaned", "bg-emerald-600 rounded-full"], ["Partner", "bg-sky-600 rounded-[3px]"],
          ].map(([label, dot]) => (
            <li key={label} className="flex items-center gap-1"><span className={`w-2.5 h-2.5 ${dot}`} /> {label}</li>
          ))}
        </ul>
      </div>

      <div className="absolute inset-0 z-0">
        <MapContainer
          center={start.current.center}
          zoom={start.current.zoom}
          className="w-full h-full"
          zoomControl={false}
          minZoom={2}
          maxZoom={18}
          worldCopyJump
          maxBounds={[[-85, -720], [85, 720]]}
          maxBoundsViscosity={0.8}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          <ZoomControl position="bottomleft" />
          <MapInvalidator />
          <InitialView target={target} />

          {gps && (
            <>
              <FlyToLocation location={gps} trigger={flyTrigger} />
              <Marker position={gps} icon={myLocationIcon}>
                <Popup><div className="p-3.5 font-bold">You are here</div></Popup>
              </Marker>
            </>
          )}

          {(partners ?? []).map((p) => {
            if (p.latitude == null || p.longitude == null) return null;
            const url = safeUrl(p.website);
            return (
              <Marker key={`partner-${p.id}`} position={[p.latitude, p.longitude]} icon={partnerIcon} title={p.name} zIndexOffset={-100}>
                <Popup>
                  <div className="font-sans p-3.5">
                    <p className="text-xs font-bold text-sky-700 pr-7">{PARTNER_TYPES[p.type].label}</p>
                    <p className="font-display font-extrabold text-base leading-tight mt-0.5">{p.name}</p>
                    {p.address && <p className="text-xs text-muted-foreground mt-1">{p.address}</p>}
                    {url && (
                      <a href={url} target="_blank" rel="noreferrer noopener" className="map-link mt-3 min-h-11 rounded-xl bg-sky-700 font-bold flex items-center justify-center gap-2 px-3">
                        <span className="truncate">{siteName(p.website)}</span> <ExternalLink size={14} className="shrink-0" />
                      </a>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {areas && <Areas areas={areas} spots={spots ?? []} focus={focus} onZoom={setZoomedIn} />}

          {(!areas || zoomedIn) && visibleSpots.map((spot) => {
            const label = spot.status === "cleaned" ? "Cleaned" : spot.status === "in_progress" ? "Awaiting verification" : `${spot.severity} priority`;
            return (
              <Marker key={spot.id} position={[spot.latitude, spot.longitude]} icon={spotIcon(spot.severity, spot.status)} title={spot.title || "Reported trash"}>
                <Popup>
                  <div className="font-sans p-3.5">
                    <p className="font-display font-extrabold text-base leading-tight pr-7 break-words">{spot.title || "Reported trash"}</p>
                    <p className="text-xs text-muted-foreground first-letter:uppercase flex items-center gap-1" style={{ marginTop: 4 }}>
                      {spot.status === "cleaned" && <Check size={13} className="text-green-700" />}{label}
                      {spot.status === "active" && `, +${spot.xpReward ?? 150} XP`}
                    </p>
                    <button onClick={() => setSelectedSpot(spot)} data-testid={`button-details-${spot.id}`} className="mt-3 w-full min-h-11 flex items-center justify-between bg-muted rounded-xl px-3.5 text-sm font-bold">
                      See details <ChevronRight size={16} />
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      <button
        onClick={() => (gps ? setFlyTrigger((t) => t + 1) : requestGps(true))}
        aria-label={gps ? "Go to my location" : "Find my location"}
        data-testid="button-locate"
        className="absolute right-3 bottom-7 z-[400] w-13 h-13 rounded-full bg-card shadow-lg flex items-center justify-center text-sky-700"
      >
        {locating ? <Loader2 size={22} className="animate-spin" /> : <LocateFixed size={22} />}
      </button>

      {selectedSpot && (
        <SpotDetailSheet
          spot={selectedSpot}
          onClose={() => setSelectedSpot(null)}
          currentUserId={profile?.id ?? null}
          isAdmin={!!profile?.isAdmin}
          onDelete={() => { setSelectedSpot(null); refetchSpots(); }}
        />
      )}

      {showDeniedSheet && !selectedSpot && (
        <LocationDeniedSheet onRetry={() => requestGps(true)} onDismiss={() => setShowDeniedSheet(false)} />
      )}
    </div>
  );
}

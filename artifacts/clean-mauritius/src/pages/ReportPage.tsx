import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import {
  getGetMyProfileQueryKey, getListTrashSpotsQueryKey, getMyProfile, useReportTrashSpot,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useDemo } from "@/contexts/DemoContext";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useMyProfile } from "@/hooks/use-my-profile";
import { usePhotoUpload } from "@/hooks/use-photo-upload";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label } from "@/components/ui/Input";
import { PhotoField } from "@/components/PhotoField";
import { LocationPaste } from "@/components/LocationPaste";
import { detectPlatform, LOCATION_STEPS } from "@/lib/location-help";
import { PageBody, PageTitle } from "@/components/States";
import { toast } from "@/hooks/use-toast";
import { AlertTriangle, FlaskConical, Loader2, LocateFixed, MapPin, Megaphone, Navigation, } from "lucide-react";
import { WORLD_VIEW } from "@/lib/geo";
import { EXAMPLE_PHOTOS } from "@/demo/data";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap, ZoomControl } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const pinIcon = L.divIcon({
  className: "bg-transparent border-0",
  html: `<div style="
    width: 32px; height: 32px;
    background: #22c55e;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    border: 3px solid white;
    box-shadow: 0 4px 14px rgba(34,197,94,0.6);
  "></div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

function MapClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/** Opens on the person's city once it is known, then follows GPS fixes (never taps or drags). */
function ReportMapView({ city, gps }: { city: [number, number] | null; gps: [number, number] | null }) {
  const map = useMap();
  const touched = useRef(false);
  useMapEvents({
    dragstart: () => { touched.current = true; },
    click: () => { touched.current = true; },
  });
  useEffect(() => {
    if (city && !gps && !touched.current) map.setView(city, 12, { animate: false });
  }, [city, gps, map]);
  useEffect(() => {
    if (gps) map.setView(gps, 16, { animate: false });
  }, [gps, map]);
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 350);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

function DraggableMarker({
  lat, lng, onChange
}: { lat: number; lng: number; onChange: (lat: number, lng: number) => void }) {
  const markerRef = useRef<L.Marker>(null);
  return (
    <Marker
      position={[lat, lng]}
      icon={pinIcon}
      draggable
      ref={markerRef}
      eventHandlers={{
        dragend() {
          const m = markerRef.current;
          if (m) {
            const { lat: la, lng: ln } = m.getLatLng();
            onChange(la, ln);
          }
        },
      }}
    />
  );
}

type Severity = "low" | "medium" | "high";
const xpBySeverity: Record<Severity, number> = { low: 50, medium: 150, high: 300 };

export default function ReportPage() {
  const [, setRoute] = useLocation();
  const queryClient = useQueryClient();
  const { isDemoMode } = useDemo();
  const { data: profile } = useMyProfile();

  // The demo is set somewhere else in the world, so it does not ask where you are.
  const geo = useGeolocation(!isDemoMode);
  const [pin, setPin] = useState<[number, number] | null>(null);
  const [gpsView, setGpsView] = useState<[number, number] | null>(null);
  const pinnedByHand = useRef(false);
  const [pasteOpen, setPasteOpen] = useState<boolean | null>(null);

  const [imagePath, setImagePath] = useState("");
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<Severity>("medium");
  const { upload, isUploading } = usePhotoUpload();

  const cityLat = profile?.cityLat;
  const cityLng = profile?.cityLng;
  const [city, setCity] = useState<[number, number] | null>(null);
  useEffect(() => {
    if (cityLat != null && cityLng != null) setCity([cityLat, cityLng]);
  }, [cityLat, cityLng]);

  const gpsToPin = (lat: number, lng: number) => {
    pinnedByHand.current = false;
    setPin([lat, lng]);
    setGpsView([lat, lng]);
  };

  useEffect(() => {
    if (geo.location && !pinnedByHand.current) gpsToPin(geo.location.lat, geo.location.lng);
  }, [geo.location]);

  const { mutate: reportSpot, isPending } = useReportTrashSpot({
    mutation: {
      onSuccess: async () => {
        const before = profile?.xp;
        queryClient.invalidateQueries({ queryKey: getListTrashSpotsQueryKey() });
        setRoute("/map");
        // Only the first 5 reports in 24 hours earn XP, so read back what was really awarded.
        const fresh = await queryClient
          .fetchQuery({ queryKey: getGetMyProfileQueryKey(), queryFn: () => getMyProfile(), staleTime: 0 })
          .catch(() => null);
        const rewarded = !!fresh && before !== undefined && fresh.xp >= before + 25;
        toast({
          title: rewarded ? "Spot reported, +25 XP" : "Spot reported",
          description: rewarded
            ? "It is on the map for everyone to see."
            : "It is on the map. Only your first 5 reports in 24 hours earn XP.",
        });
      },
      onError: (err) => toast({ title: "Report not sent", description: err.message, variant: "destructive" }),
    },
  });

  const handleFile = async (file: File) => {
    setPreview(URL.createObjectURL(file));
    setImagePath("");
    const path = await upload(file);
    if (path) setImagePath(path);
    else setPreview("");
  };

  const handlePin = (lat: number, lng: number) => {
    pinnedByHand.current = true;
    const wrapped = L.latLng(lat, lng).wrap();
    setPin([wrapped.lat, wrapped.lng]);
  };

  // The paste box opens by itself when the phone gives no location, or only a rough area.
  const roughGps = geo.accuracy !== null && geo.accuracy > 100;
  const showPaste = pasteOpen ?? (roughGps || geo.status === "denied" || geo.status === "unavailable");

  const handlePasted = ({ latitude, longitude }: { latitude: number; longitude: number }) => {
    pinnedByHand.current = true;
    setPin([latitude, longitude]);
    setGpsView([latitude, longitude]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pin || !imagePath) return;
    reportSpot({
      data: {
        latitude: pin[0],
        longitude: pin[1],
        severity,
        imageObjectPath: imagePath,
        title: title.trim() || undefined,
        description: description.trim() || undefined,
      },
    });
  };

  const missing = [
    !imagePath && !isUploading && "a photo",
    !pin && "a pin on the map",
  ].filter(Boolean).join(" and ");
  const canSubmit = !missing && !isUploading;

  return (
    <PageBody>
      <PageTitle icon={Megaphone} title="Report trash">A photo, a pin, done. Someone nearby can clean it.</PageTitle>

        {isDemoMode && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-3 mb-5 text-sm">
            <FlaskConical size={18} className="shrink-0 mt-0.5" />
            <p>Demo: your report and photo stay in this browser.</p>
          </div>
        )}

        <Card className="p-5">
          <form onSubmit={handleSubmit} className="space-y-6">

            <div>
              <Label>Photo</Label>
              <PhotoField preview={preview} uploading={isUploading} hint="Show the whole area" onFile={handleFile} />
              {isDemoMode && (
                <Button type="button" variant="outline" className="w-full mt-2" data-testid="button-example-photo"
                  onClick={() => { setPreview(EXAMPLE_PHOTOS.litter); setImagePath(EXAMPLE_PHOTOS.litter); }}>
                  Use an example photo
                </Button>
              )}
            </div>

            {/* ── Severity ── */}
            <div className="space-y-3">
              <Label>How bad is it?</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["low", "medium", "high"] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    aria-pressed={severity === sev}
                    data-testid={`option-severity-${sev}`}
                    onClick={() => setSeverity(sev)}
                    className={`min-h-12 rounded-xl font-bold text-sm transition-colors border-2 ${
                      severity === sev
                        ? sev === "high"
                          ? "bg-destructive/10 border-destructive text-destructive"
                          : sev === "medium"
                          ? "bg-orange-100 border-orange-400 text-orange-700"
                          : "bg-primary/10 border-primary text-green-800"
                        : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {{ low: "A little", medium: "A lot", high: "Urgent" }[sev]}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Location + Mini Map ── */}
            <div className="space-y-3">
              <Label>Where is it?</Label>

              {!geo.location && geo.status !== "requesting" && geo.status !== "denied" && (
                <Button type="button" size="lg" className="w-full gap-2" onClick={geo.request} data-testid="button-use-location">
                  <LocateFixed size={20} /> Use my location
                </Button>
              )}

              {/* GPS status bar */}
              <div className={`rounded-xl px-4 py-3 flex items-center gap-3 text-sm font-medium border-2 transition-colors ${
                geo.status === "granted"
                  ? "bg-primary/5 border-primary/30 text-primary"
                  : geo.status === "requesting"
                  ? "bg-blue-50 border-blue-200 text-blue-700"
                  : geo.status === "denied" || geo.status === "unavailable"
                  ? "bg-amber-50 border-amber-200 text-amber-700"
                  : "bg-muted/50 border-border text-muted-foreground"
              }`}>
                {geo.status === "requesting" && (
                  <><Loader2 size={16} className="animate-spin shrink-0" /> Finding you</>
                )}
                {geo.status === "granted" && (
                  <><Navigation size={16} className="shrink-0" /> Drag the pin or tap the map to adjust</>
                )}
                {(geo.status === "denied" || geo.status === "unavailable") && (
                  <>
                    <AlertTriangle size={16} className="shrink-0" />
                    <span className="flex-1">{geo.error ?? "Tap the map to place your pin."}</span>
                    <button
                      type="button"
                      onClick={geo.request}
                      className="min-h-11 px-1 text-sm underline font-bold whitespace-nowrap"
                    >
                      Try Again
                    </button>
                  </>
                )}
                {geo.status === "idle" && (
                  <><LocateFixed size={16} className="shrink-0" /> Or tap the map to place the pin</>
                )}
              </div>

              {geo.status === "denied" && (
                <div className="rounded-2xl bg-amber-50 text-amber-900 p-4 text-sm" data-testid="location-help">
                  <p className="font-bold">The app cannot ask again. Turn location on like this:</p>
                  <ol className="list-decimal pl-5 mt-2 space-y-1">
                    {LOCATION_STEPS[detectPlatform()].map((step) => <li key={step}>{step}</li>)}
                  </ol>
                  <p className="mt-2">Or skip this and paste a maps link below.</p>
                </div>
              )}

              {roughGps && (
                <p className="text-sm font-medium text-amber-700">Your phone only knows the rough area. Move the pin or paste a maps link.</p>
              )}

              <LocationPaste open={showPaste} onToggle={() => setPasteOpen(!showPaste)} onFound={handlePasted}
                near={pin ? { latitude: pin[0], longitude: pin[1] } : city ? { latitude: city[0], longitude: city[1] } : null} />

              {/* Mini map */}
              <div className="rounded-2xl overflow-hidden border-2 border-border relative z-0" style={{ height: 260 }}>
                <MapContainer
                  center={city ?? WORLD_VIEW.center}
                  zoom={city ? 12 : WORLD_VIEW.zoom}
                  minZoom={2}
                  worldCopyJump
                  style={{ width: "100%", height: "100%" }}
                  zoomControl={false}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    maxZoom={19}
                  />
                  <ZoomControl position="topright" />
                  <MapClickHandler onPick={handlePin} />
                  <ReportMapView city={city} gps={gpsView} />
                  {pin && <DraggableMarker lat={pin[0]} lng={pin[1]} onChange={handlePin} />}
                </MapContainer>
              </div>

              <div className="text-sm text-muted-foreground flex items-center gap-1.5 px-1 min-h-11">
                <MapPin size={14} className={`shrink-0 ${pin ? "text-primary" : ""}`} />
                <span data-testid="text-pin" className="flex-1">{pin ? `Pin set at ${pin[0].toFixed(4)}, ${pin[1].toFixed(4)}` : "No pin yet. Tap the map to place it."}</span>
                {geo.location && (
                  <button type="button" className="min-h-11 text-green-700 underline font-bold" onClick={() => gpsToPin(geo.location!.lat, geo.location!.lng)}>
                    Use my location
                  </button>
                )}
              </div>
            </div>

            {/* ── Title ── */}
            <div className="space-y-3">
              <Label>Title (optional)</Label>
              <Input
                placeholder="Plastic bottles on the beach"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* ── Description ── */}
            <div className="space-y-3">
              <Label>Details (optional)</Label>
              <Textarea
                placeholder="Any specific tools needed? Is it hard to reach?"
                rows={3}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <Button type="submit" size="lg" className="w-full" data-testid="button-submit-report" isLoading={isPending || isUploading} disabled={!canSubmit}>
                {isUploading ? "Uploading photo" : "Send report"}
              </Button>
              <p className="text-sm text-muted-foreground text-center mt-3" aria-live="polite">
                {missing ? `Still needed: ${missing}.` : "Your first 5 reports in 24 hours earn 25 XP each."}
              </p>
            </div>
          </form>
        </Card>
    </PageBody>
  );
}

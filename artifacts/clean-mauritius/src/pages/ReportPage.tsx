import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useUpload } from "@workspace/object-storage-web";
import { useReportTrashSpot, getListTrashSpotsQueryKey, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useDemo } from "@/contexts/DemoContext";
import { useGeolocation } from "@/hooks/useGeolocation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label } from "@/components/ui/Input";
import { toast } from "@/hooks/use-toast";
import {
  Camera, MapPin, UploadCloud, AlertTriangle, FlaskConical,
  UserPlus, LocateFixed, Loader2, XCircle, Navigation
} from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import {
  MapContainer, TileLayer, Marker, useMapEvents, useMap, ZoomControl
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete (L.Icon.Default.prototype as any)._getIconUrl;

const MAURITIUS_CENTER: [number, number] = [-20.25, 57.55];

const pinIcon = L.divIcon({
  className: "bg-transparent border-0",
  html: `<div style="
    width: 32px; height: 32px;
    background: #22c55e;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg) translate(-4px, -4px);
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

function MapFlyTo({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (!done.current) {
      map.flyTo([lat, lng], 16, { animate: true, duration: 1.2 });
      done.current = true;
    }
  }, [lat, lng, map]);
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
  const { isDemoMode, addDemoReport, addDemoXP, unlockDemoAchievement, demoUser } = useDemo();
  const { login } = useAuth();

  const geo = useGeolocation(true);

  const [pinLat, setPinLat] = useState<number>(MAURITIUS_CENTER[0]);
  const [pinLng, setPinLng] = useState<number>(MAURITIUS_CENTER[1]);
  const [hasPinBeenSet, setHasPinBeenSet] = useState(false);

  const [imagePath, setImagePath] = useState("");
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<Severity>("medium");
  const [demoSubmitting, setDemoSubmitting] = useState(false);

  useEffect(() => {
    if (geo.status === "granted" && geo.location && !hasPinBeenSet) {
      setPinLat(geo.location.lat);
      setPinLng(geo.location.lng);
      setHasPinBeenSet(true);
    }
  }, [geo.status, geo.location, hasPinBeenSet]);

  const { uploadFile, isUploading } = useUpload({
    onSuccess: (res) => {
      setImagePath(res.objectPath);
      toast({ title: "Photo uploaded successfully!" });
    },
    onError: () => toast({ title: "Upload failed", variant: "destructive" }),
  });

  const { mutate: reportSpot, isPending } = useReportTrashSpot({
    mutation: {
      onSuccess: () => {
        toast({
          title: "🎉 Spot Reported!",
          description: "+25 XP Earned! Thanks for helping out.",
          className: "bg-primary text-primary-foreground border-none",
        });
        queryClient.invalidateQueries({ queryKey: getListTrashSpotsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        setRoute("/map");
      },
      onError: (err) => {
        toast({ title: "Error reporting spot", description: err.message, variant: "destructive" });
      },
    },
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreview(url);
      if (!isDemoMode) uploadFile(file);
    }
  };

  const handlePin = (lat: number, lng: number) => {
    setPinLat(lat);
    setPinLng(lng);
    setHasPinBeenSet(true);
  };

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDemoSubmitting(true);
    await new Promise((r) => setTimeout(r, 600));

    addDemoReport({
      latitude: pinLat,
      longitude: pinLng,
      severity,
      imageBeforeUrl: preview || null,
      title: title || "Demo trash spot",
      description: description || "",
      status: "active",
      xpReward: xpBySeverity[severity],
      confirmCount: 0,
      reportedBy: "demo_explorer",
    });

    addDemoXP(25, "Reporting trash");

    const totalReports = (demoUser?.totalReports ?? 0) + 1;
    if (totalReports >= 1) unlockDemoAchievement("first_report");
    if (totalReports >= 10) unlockDemoAchievement("ten_reports");

    toast({
      title: "🎉 Spot Reported! (Demo)",
      description: "+25 XP Earned! Saved to demo session only.",
      className: "bg-primary text-primary-foreground border-none",
    });

    setDemoSubmitting(false);
    setRoute("/map");
  };

  const handleRealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePath) return toast({ title: "Please upload a photo", variant: "destructive" });

    reportSpot({
      data: {
        latitude: pinLat,
        longitude: pinLng,
        severity,
        imageObjectPath: imagePath,
        title,
        description,
      },
    });
  };

  const handleSubmit = isDemoMode ? handleDemoSubmit : handleRealSubmit;
  const canSubmit = isDemoMode ? true : !!imagePath && !isUploading;

  const mapCenter: [number, number] = [pinLat, pinLng];

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
      <div className="max-w-2xl mx-auto p-4 md:p-8 w-full pb-8">
        <div className="mb-6 text-center md:text-left">
          <h1 className="text-3xl font-display font-bold text-foreground">Report Trash</h1>
          <p className="text-muted-foreground mt-2">Found a mess? Pin it for the community to clean.</p>
        </div>

        {isDemoMode && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl px-4 py-3 mb-6 text-sm">
            <FlaskConical size={18} className="shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-bold">Demo Mode — saved to your session only.</p>
              <p className="mt-0.5 text-amber-700">
                Photo upload is skipped.{" "}
                <button onClick={login} className="underline font-semibold">Create an account</button>{" "}
                to submit real reports.
              </p>
            </div>
          </div>
        )}

        <Card className="p-1">
          <form onSubmit={handleSubmit} className="p-5 md:p-6 space-y-6">

            {/* ── Photo ── */}
            <div className="space-y-3">
              <Label>
                Take a Photo{" "}
                {isDemoMode && <span className="text-amber-600 font-normal text-xs">(preview only in demo)</span>}
              </Label>
              <div className="relative w-full h-52 md:h-64 border-4 border-dashed border-border hover:border-primary/50 transition-colors rounded-3xl overflow-hidden bg-muted/30 flex flex-col items-center justify-center cursor-pointer group">
                {preview ? (
                  <>
                    <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                    {isUploading && !isDemoMode && (
                      <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white backdrop-blur-sm">
                        <UploadCloud className="w-10 h-10 animate-bounce mb-2" />
                        <span className="font-bold">Uploading...</span>
                      </div>
                    )}
                    <div className="absolute bottom-4 right-4 bg-black/60 p-2 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <Camera size={20} />
                    </div>
                  </>
                ) : (
                  <div className="text-center p-6 flex flex-col items-center text-muted-foreground">
                    <Camera className="w-12 h-12 mb-3 text-primary/50" />
                    <span className="font-bold text-lg">Tap to Open Camera</span>
                    <span className="text-sm mt-1">Take a clear picture of the area</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFile}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
              </div>
            </div>

            {/* ── Severity ── */}
            <div className="space-y-3">
              <Label>Severity Level</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["low", "medium", "high"] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverity(sev)}
                    className={`py-3 rounded-xl font-bold text-sm transition-all border-2 ${
                      severity === sev
                        ? sev === "high"
                          ? "bg-destructive/10 border-destructive text-destructive"
                          : sev === "medium"
                          ? "bg-orange-100 border-orange-400 text-orange-700"
                          : "bg-primary/10 border-primary text-primary"
                        : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {sev.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Location + Mini Map ── */}
            <div className="space-y-3">
              <Label>Pin Location</Label>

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
                  <><Loader2 size={16} className="animate-spin shrink-0" /> Requesting GPS…</>
                )}
                {geo.status === "granted" && (
                  <><Navigation size={16} className="shrink-0" /> GPS locked — drag the pin or tap the map to adjust</>
                )}
                {(geo.status === "denied" || geo.status === "unavailable") && (
                  <>
                    <AlertTriangle size={16} className="shrink-0" />
                    <span className="flex-1">{geo.error ?? "Location unavailable"}</span>
                    <button
                      type="button"
                      onClick={geo.request}
                      className="text-xs underline font-semibold whitespace-nowrap"
                    >
                      Try Again
                    </button>
                  </>
                )}
                {geo.status === "idle" && (
                  <>
                    <LocateFixed size={16} className="shrink-0" />
                    <span className="flex-1">Tap to detect your location</span>
                    <button
                      type="button"
                      onClick={geo.request}
                      className="text-xs underline font-semibold whitespace-nowrap"
                    >
                      Allow GPS
                    </button>
                  </>
                )}
              </div>

              {/* Mini map */}
              <div className="rounded-2xl overflow-hidden border-2 border-border shadow-md" style={{ height: 220 }}>
                <MapContainer
                  center={mapCenter}
                  zoom={hasPinBeenSet ? 16 : 11}
                  style={{ width: "100%", height: "100%" }}
                  zoomControl={false}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                  />
                  <ZoomControl position="topright" />
                  <MapClickHandler onPick={handlePin} />
                  {hasPinBeenSet && (
                    <MapFlyTo lat={pinLat} lng={pinLng} />
                  )}
                  <DraggableMarker lat={pinLat} lng={pinLng} onChange={handlePin} />
                </MapContainer>
              </div>

              <p className="text-xs text-muted-foreground flex items-center gap-1.5 px-1">
                <MapPin size={11} className="shrink-0 text-primary" />
                Pin: {pinLat.toFixed(5)}, {pinLng.toFixed(5)}
                {geo.status === "granted" && geo.location && (
                  <button
                    type="button"
                    className="ml-auto text-primary underline font-semibold"
                    onClick={() => {
                      setPinLat(geo.location!.lat);
                      setPinLng(geo.location!.lng);
                    }}
                  >
                    Reset to my location
                  </button>
                )}
              </p>
            </div>

            {/* ── Title ── */}
            <div className="space-y-3">
              <Label>Short Title (Optional)</Label>
              <Input
                placeholder="e.g. Plastic bottles on the beach"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* ── Description ── */}
            <div className="space-y-3">
              <Label>Details (Optional)</Label>
              <Textarea
                placeholder="Any specific tools needed? Is it hard to reach?"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full text-lg mt-2"
              isLoading={isPending || isUploading || demoSubmitting}
              disabled={!canSubmit}
            >
              Submit Report (+25 XP)
            </Button>

            {isDemoMode && (
              <button
                type="button"
                onClick={login}
                className="w-full flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors font-medium"
              >
                <UserPlus size={15} /> Register to submit real reports and save your progress
              </button>
            )}
          </form>
        </Card>
      </div>
    </div>
  );
}

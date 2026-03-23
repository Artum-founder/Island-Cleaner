import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useUpload } from "@workspace/object-storage-web";
import { useReportTrashSpot, getListTrashSpotsQueryKey, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useDemo } from "@/contexts/DemoContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label } from "@/components/ui/Input";
import { toast } from "@/hooks/use-toast";
import { Camera, MapPin, UploadCloud, AlertTriangle, FlaskConical, UserPlus } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";

type Severity = "low" | "medium" | "high";

const xpBySeverity: Record<Severity, number> = { low: 50, medium: 150, high: 300 };

export default function ReportPage() {
  const [, setRoute] = useLocation();
  const queryClient = useQueryClient();
  const { isDemoMode, addDemoReport, addDemoXP, unlockDemoAchievement, demoUser } = useDemo();
  const { login } = useAuth();

  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [imagePath, setImagePath] = useState("");
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<Severity>("medium");
  const [demoSubmitting, setDemoSubmitting] = useState(false);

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

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => toast({ title: "Location Error", description: "Please enable GPS to report spots.", variant: "destructive" }),
    );
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreview(url);
      if (!isDemoMode) {
        uploadFile(file);
      }
    }
  };

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location) return toast({ title: "Waiting for GPS...", variant: "destructive" });

    setDemoSubmitting(true);
    await new Promise((r) => setTimeout(r, 600));

    const spot = addDemoReport({
      latitude: location.lat,
      longitude: location.lng,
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
      description: "+25 XP Earned! This spot is saved to your demo session only.",
      className: "bg-primary text-primary-foreground border-none",
    });

    setDemoSubmitting(false);
    setRoute("/map");
  };

  const handleRealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!location) return toast({ title: "Waiting for GPS...", variant: "destructive" });
    if (!imagePath) return toast({ title: "Please upload a photo", variant: "destructive" });

    reportSpot({
      data: {
        latitude: location.lat,
        longitude: location.lng,
        severity,
        imageObjectPath: imagePath,
        title,
        description,
      },
    });
  };

  const isDemo = isDemoMode;
  const handleSubmit = isDemo ? handleDemoSubmit : handleRealSubmit;
  const canSubmit = isDemo ? !!location : !!location && !!imagePath && !isUploading;

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 w-full">
      <div className="mb-8 text-center md:text-left">
        <h1 className="text-3xl font-display font-bold text-foreground">Report Trash</h1>
        <p className="text-muted-foreground mt-2">Found a mess? Pin it for the community to clean.</p>
      </div>

      {isDemo && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl px-4 py-3 mb-6 text-sm">
          <FlaskConical size={18} className="shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-bold">Demo Mode — spot will be saved to your session only.</p>
            <p className="mt-0.5 text-amber-700">
              Photo upload is skipped. <button onClick={login} className="underline font-semibold">Create an account</button> to submit real reports.
            </p>
          </div>
        </div>
      )}

      <Card className="p-1">
        <form onSubmit={handleSubmit} className="p-5 md:p-6 space-y-6">
          {/* Photo */}
          <div className="space-y-3">
            <Label>Take a Photo {isDemo && <span className="text-amber-600 font-normal text-xs">(preview only in demo)</span>}</Label>
            <div className="relative w-full h-56 md:h-72 border-4 border-dashed border-border hover:border-primary/50 transition-colors rounded-3xl overflow-hidden bg-muted/30 flex flex-col items-center justify-center cursor-pointer group">
              {preview ? (
                <>
                  <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  {isUploading && !isDemo && (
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                        ? sev === "high" ? "bg-destructive/10 border-destructive text-destructive"
                          : sev === "medium" ? "bg-accent/10 border-accent text-accent-foreground"
                          : "bg-primary/10 border-primary text-primary"
                        : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {sev.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <Label>Location</Label>
              <div className="h-[68px] rounded-xl bg-muted/50 border-2 border-border flex items-center px-4 space-x-3">
                {location ? (
                  <>
                    <MapPin className="text-primary shrink-0" />
                    <span className="font-medium text-sm">GPS Acquired ({location.lat.toFixed(4)}, {location.lng.toFixed(4)})</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="text-accent animate-pulse shrink-0" />
                    <span className="font-medium text-sm text-muted-foreground">Locating satellite…</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Short Title (Optional)</Label>
            <Input
              placeholder="e.g. Plastic bottles on the beach"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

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
            className="w-full text-lg mt-6"
            isLoading={isPending || isUploading || demoSubmitting}
            disabled={!canSubmit}
          >
            Submit Report (+25 XP)
          </Button>

          {isDemo && (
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
  );
}

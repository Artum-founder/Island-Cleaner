import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useUpload } from "@workspace/object-storage-web";
import { useReportTrashSpot, getListTrashSpotsQueryKey, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label } from "@/components/ui/Input";
import { toast } from "@/hooks/use-toast";
import { Camera, MapPin, UploadCloud, AlertTriangle } from "lucide-react";
import { ReportTrashSpotBodySeverity } from "@/lib/api-client-react/src/generated/api.schemas";

export default function ReportPage() {
  const [, setRoute] = useLocation();
  const queryClient = useQueryClient();
  
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [imagePath, setImagePath] = useState("");
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<ReportTrashSpotBodySeverity>("medium");

  const { uploadFile, isUploading } = useUpload({
    onSuccess: (res) => {
      setImagePath(res.objectPath);
      toast({ title: "Photo uploaded successfully!" });
    },
    onError: () => toast({ title: "Upload failed", variant: "destructive" })
  });

  const { mutate: reportSpot, isPending } = useReportTrashSpot({
    mutation: {
      onSuccess: () => {
        toast({ 
          title: "🎉 Spot Reported!", 
          description: "+50 XP Earned! Thanks for helping out.",
          className: "bg-primary text-primary-foreground border-none"
        });
        queryClient.invalidateQueries({ queryKey: getListTrashSpotsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        setRoute("/map");
      },
      onError: (err) => {
        toast({ title: "Error reporting spot", description: err.message, variant: "destructive" });
      }
    }
  });

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => toast({ title: "Location Error", description: "Please enable GPS to report spots.", variant: "destructive" })
    );
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPreview(URL.createObjectURL(file));
      uploadFile(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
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
        description
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 w-full">
      <div className="mb-8 text-center md:text-left">
        <h1 className="text-3xl font-display font-bold text-foreground">Report Trash</h1>
        <p className="text-muted-foreground mt-2">Found a mess? Pin it for the community to clean.</p>
      </div>

      <Card className="p-1">
        <form onSubmit={handleSubmit} className="p-5 md:p-6 space-y-6">
          
          {/* Photo Upload Area */}
          <div className="space-y-3">
            <Label>Take a Photo</Label>
            <div className="relative w-full h-56 md:h-72 border-4 border-dashed border-border hover:border-primary/50 transition-colors rounded-3xl overflow-hidden bg-muted/30 flex flex-col items-center justify-center cursor-pointer group">
              {preview ? (
                <>
                  <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  {isUploading && (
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
                {(['low', 'medium', 'high'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverity(sev)}
                    className={`py-3 rounded-xl font-bold text-sm transition-all border-2 ${
                      severity === sev 
                        ? sev === 'high' ? 'bg-destructive/10 border-destructive text-destructive' :
                          sev === 'medium' ? 'bg-accent/10 border-accent text-accent-foreground' :
                          'bg-primary/10 border-primary text-primary'
                        : 'border-transparent bg-muted/50 text-muted-foreground hover:bg-muted'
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
                    <MapPin className="text-primary" />
                    <span className="font-medium text-sm">GPS Acquired ({location.lat.toFixed(4)}, {location.lng.toFixed(4)})</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="text-accent animate-pulse" />
                    <span className="font-medium text-sm text-muted-foreground">Locating satellite...</span>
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
              onChange={e => setTitle(e.target.value)} 
            />
          </div>

          <div className="space-y-3">
            <Label>Details (Optional)</Label>
            <Textarea 
              placeholder="Any specific tools needed? Is it hard to reach?" 
              rows={3}
              value={description} 
              onChange={e => setDescription(e.target.value)} 
            />
          </div>

          <Button 
            type="submit" 
            size="lg" 
            className="w-full text-lg mt-6" 
            isLoading={isPending || isUploading}
            disabled={!location || !imagePath || isUploading}
          >
            Submit Report (+50 XP)
          </Button>

        </form>
      </Card>
    </div>
  );
}

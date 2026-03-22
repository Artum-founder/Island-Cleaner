import React, { useState } from "react";
import { useLocation } from "wouter";
import { useGetTrashSpot, useSubmitCleanup, getListTrashSpotsQueryKey, getGetTrashSpotQueryKey, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useUpload } from "@workspace/object-storage-web";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { toast } from "@/hooks/use-toast";
import { Camera, Sparkles, UploadCloud, ChevronLeft, Loader2 } from "lucide-react";
import { getImageUrl } from "@/lib/utils";

export default function CleanupPage({ params }: { params: { spotId: string } }) {
  const spotId = parseInt(params.spotId);
  const [, setRoute] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: spot, isLoading: spotLoading } = useGetTrashSpot(spotId);
  const [imagePath, setImagePath] = useState("");
  const [preview, setPreview] = useState("");

  const { uploadFile, isUploading } = useUpload({
    onSuccess: (res) => {
      setImagePath(res.objectPath);
      toast({ title: "After photo ready!" });
    },
    onError: () => toast({ title: "Upload failed", variant: "destructive" })
  });

  const { mutate: submit, isPending } = useSubmitCleanup({
    mutation: {
      onSuccess: (res) => {
        toast({ 
          title: "🎉 Incredible Work!", 
          description: `You've made the island better! +${res.xpAwarded || 150} XP`,
          className: "bg-primary text-primary-foreground border-none"
        });
        queryClient.invalidateQueries({ queryKey: getListTrashSpotsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTrashSpotQueryKey(spotId) });
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        setRoute("/profile");
      },
      onError: (err) => {
        toast({ title: "Error submitting cleanup", description: err.message, variant: "destructive" });
      }
    }
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPreview(URL.createObjectURL(file));
      uploadFile(file);
    }
  };

  const handleSubmit = () => {
    if (!imagePath) return toast({ title: "Please upload an after photo", variant: "destructive" });
    submit({
      data: {
        spotId,
        imageObjectPath: imagePath
      }
    });
  };

  if (spotLoading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-primary w-10 h-10" /></div>;
  if (!spot) return <div className="p-8 text-center text-muted-foreground">Spot not found.</div>;

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 w-full">
      <button onClick={() => setRoute("/map")} className="flex items-center text-muted-foreground hover:text-foreground mb-6 font-bold transition-colors">
        <ChevronLeft size={20} className="mr-1" /> Back to Map
      </button>

      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-foreground">Clean This Spot</h1>
        <p className="text-muted-foreground mt-1">Submit your proof to claim {spot.xpReward || 150} XP!</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Before */}
        <Card className="p-4 flex flex-col">
          <div className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center">
            <AlertTriangleIcon className="w-4 h-4 mr-2" /> Before
          </div>
          <div className="flex-1 rounded-2xl overflow-hidden bg-muted">
            <img src={getImageUrl(spot.imageBeforeUrl)} className="w-full h-48 object-cover" alt="Before" />
          </div>
        </Card>

        {/* After */}
        <Card className="p-4 flex flex-col border-primary/50 shadow-[0_0_30px_rgba(34,197,94,0.1)]">
          <div className="text-sm font-bold text-primary uppercase tracking-wider mb-3 flex items-center">
            <Sparkles className="w-4 h-4 mr-2" /> After (Your Proof)
          </div>
          <div className="relative flex-1 h-48 border-4 border-dashed border-primary/30 hover:border-primary transition-colors rounded-2xl overflow-hidden bg-primary/5 flex flex-col items-center justify-center cursor-pointer group">
            {preview ? (
              <>
                <img src={preview} alt="After Preview" className="w-full h-full object-cover" />
                {isUploading && (
                  <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white backdrop-blur-sm">
                    <UploadCloud className="w-8 h-8 animate-bounce mb-2" />
                  </div>
                )}
              </>
            ) : (
              <div className="text-center p-4 flex flex-col items-center text-primary/80">
                <Camera className="w-10 h-10 mb-2" />
                <span className="font-bold">Snap "After" Photo</span>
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
        </Card>
      </div>

      <Button 
        size="lg" 
        className="w-full text-xl py-6" 
        isLoading={isPending || isUploading}
        disabled={!imagePath || isUploading}
        onClick={handleSubmit}
      >
        Submit Cleanup Proof (+{spot.xpReward || 150} XP)
      </Button>
    </div>
  );
}

const AlertTriangleIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round" className={className}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
)

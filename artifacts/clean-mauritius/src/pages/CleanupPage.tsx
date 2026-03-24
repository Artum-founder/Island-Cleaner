import React, { useState } from "react";
import { useLocation } from "wouter";
import { useGetTrashSpot, useSubmitCleanup, getListTrashSpotsQueryKey, getGetTrashSpotQueryKey, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useUpload } from "@workspace/object-storage-web";
import { useQueryClient } from "@tanstack/react-query";
import { useDemo } from "@/contexts/DemoContext";
import { useAuth } from "@workspace/replit-auth-web";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { toast } from "@/hooks/use-toast";
import { Camera, Sparkles, UploadCloud, ChevronLeft, Loader2, FlaskConical, UserPlus } from "lucide-react";
import { getImageUrl } from "@/lib/utils";
import { motion } from "framer-motion";
import { ShareModal } from "@/components/share/ShareModal";
import { CleanupShareCard } from "@/components/share/CleanupShareCard";

export default function CleanupPage({ params }: { params: { spotId: string } }) {
  const spotId = parseInt(params.spotId);
  const [, setRoute] = useLocation();
  const queryClient = useQueryClient();
  const { isDemoMode, addDemoCleanup, addDemoXP, unlockDemoAchievement, demoUser } = useDemo();
  const { login } = useAuth();

  const { data: spot, isLoading: spotLoading } = useGetTrashSpot(spotId);
  const [imagePath, setImagePath] = useState("");
  const [preview, setPreview] = useState("");
  const [demoSubmitting, setDemoSubmitting] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [shareXP, setShareXP] = useState(0);

  const { uploadFile, isUploading } = useUpload({
    onSuccess: (res) => {
      setImagePath(res.objectPath);
      toast({ title: "After photo ready!" });
    },
    onError: () => toast({ title: "Upload failed", variant: "destructive" }),
  });

  const { mutate: submit, isPending } = useSubmitCleanup({
    mutation: {
      onSuccess: (res) => {
        const xp = res.xpAwarded || spot?.xpReward || 150;
        setShareXP(xp);
        queryClient.invalidateQueries({ queryKey: getListTrashSpotsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTrashSpotQueryKey(spotId) });
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        setShowShare(true);
      },
      onError: (err) => {
        toast({ title: "Error submitting cleanup", description: err.message, variant: "destructive" });
      },
    },
  });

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

  const handleDemoSubmit = async () => {
    if (!preview) return toast({ title: "Please take an after photo", variant: "destructive" });

    setDemoSubmitting(true);
    await new Promise((r) => setTimeout(r, 700));

    const xp = spot?.xpReward || 150;
    addDemoCleanup(String(spotId), preview, xp);
    addDemoXP(xp, `Cleanup submitted (pending verification)`);

    const totalCleanups = (demoUser?.totalCleanups ?? 0) + 1;
    if (totalCleanups >= 1) unlockDemoAchievement("first_cleanup");
    if (totalCleanups >= 5) unlockDemoAchievement("five_cleanups");

    setDemoSubmitting(false);
    setShareXP(xp);
    setShowShare(true);
  };

  const handleRealSubmit = () => {
    if (!imagePath) return toast({ title: "Please upload an after photo", variant: "destructive" });
    submit({
      data: { spotId, imageObjectPath: imagePath },
    });
  };

  if (spotLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="animate-spin text-primary w-10 h-10" />
      </div>
    );
  }

  if (!spot) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Trash spot not found.</p>
      </div>
    );
  }

  const xpReward = spot.xpReward || 150;

  return (
    <>
    <div className="h-full overflow-y-auto overscroll-contain">
    <div className="max-w-2xl mx-auto p-4 md:p-8 w-full pb-8">
      <button onClick={() => setRoute("/map")} className="flex items-center text-muted-foreground hover:text-foreground mb-6 font-medium transition-colors">
        <ChevronLeft size={20} /> Back to Map
      </button>

      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-foreground">Clean This Up!</h1>
        <p className="text-muted-foreground mt-1">Snap an "after" photo to confirm the cleanup and earn XP.</p>
      </div>

      {isDemoMode && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl px-4 py-3 mb-6 text-sm">
          <FlaskConical size={18} className="shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-bold">Demo Mode — cleanup will be saved to your session only.</p>
            <p className="mt-0.5 text-amber-700">
              <button onClick={login} className="underline font-semibold">Create an account</button> to submit real cleanups and receive community verification.
            </p>
          </div>
        </div>
      )}

      {/* Spot Info */}
      <Card className="mb-6 overflow-hidden">
        <div className="relative h-48">
          <img src={getImageUrl(spot.imageBeforeUrl)} alt="Before" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-4 left-4 text-white">
            <p className="font-bold text-lg">{spot.title || "Trash Spot"}</p>
            <p className="text-sm text-white/80 flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full inline-block ${spot.severity === "high" ? "bg-red-400" : spot.severity === "medium" ? "bg-orange-400" : "bg-green-400"}`} />
              {spot.severity?.toUpperCase()} severity — {xpReward} XP reward
            </p>
          </div>
        </div>
        <div className="p-4 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {spot.description || "No description provided."}
          </div>
          <div className="shrink-0 ml-4 bg-primary/10 text-primary font-black text-lg px-3 py-1 rounded-xl border border-primary/20">
            +{isDemoMode ? xpReward : "?"} XP
          </div>
        </div>
      </Card>

      {/* After Photo */}
      <div className="mb-6">
        <p className="font-bold text-base mb-3">Take an "After" Photo</p>
        <div className="relative w-full h-56 border-4 border-dashed border-border hover:border-primary/50 transition-colors rounded-3xl overflow-hidden bg-muted/30 flex flex-col items-center justify-center cursor-pointer group">
          {preview ? (
            <>
              <img src={preview} alt="After" className="w-full h-full object-cover" />
              {isUploading && !isDemoMode && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white backdrop-blur-sm">
                  <UploadCloud className="w-8 h-8 animate-bounce mr-2" />
                  <span className="font-bold">Uploading...</span>
                </div>
              )}
              <div className="absolute bottom-4 right-4 bg-black/60 p-2 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera size={18} />
              </div>
            </>
          ) : (
            <div className="text-center p-6 flex flex-col items-center text-muted-foreground">
              <Camera className="w-12 h-12 mb-3 text-primary/50" />
              <span className="font-bold text-lg">Tap to Open Camera</span>
              <span className="text-sm mt-1">Show the cleaned area clearly</span>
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

      <motion.div whileTap={{ scale: 0.98 }}>
        <Button
          size="lg"
          className="w-full text-lg gap-2"
          isLoading={isPending || isUploading || demoSubmitting}
          disabled={isDemoMode ? !preview : (!imagePath || isUploading)}
          onClick={isDemoMode ? handleDemoSubmit : handleRealSubmit}
        >
          <Sparkles size={20} />
          {isDemoMode ? `I Cleaned It! (+${xpReward} XP Demo)` : "Submit Cleanup"}
        </Button>
      </motion.div>

      {isDemoMode && (
        <button
          onClick={login}
          className="mt-4 w-full flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors font-medium"
        >
          <UserPlus size={15} /> Register to submit real cleanups and earn permanent XP
        </button>
      )}

      {!isDemoMode && (
        <p className="text-xs text-muted-foreground text-center mt-4">
          Your cleanup will be verified by the community. XP is awarded once 3 people confirm it.
        </p>
      )}
    </div>
    </div>

    {/* Share modal — appears after successful submission */}
    {showShare && spot && (
      <ShareModal
        title="Share Your Cleanup 🎉"
        filename={`cleanup-${spot.title?.replace(/\s+/g, "-").toLowerCase() || spotId}`}
        onClose={() => { setShowShare(false); setRoute("/profile"); }}
      >
        <CleanupShareCard
          beforeUrl={getImageUrl(spot.imageBeforeUrl)}
          afterUrl={preview}
          title={spot.title || "Trash Spot"}
          location={`${spot.latitude?.toFixed(4)}, ${spot.longitude?.toFixed(4)}`}
          xp={shareXP}
          severity={spot.severity}
          verified={false}
        />
      </ShareModal>
    )}
    </>
  );
}

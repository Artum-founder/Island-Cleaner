import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  getGetTrashSpotQueryKey, getListPendingCleanupsQueryKey, getListTrashSpotsQueryKey, useGetTrashSpot, useSubmitCleanup,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useDemo } from "@/contexts/DemoContext";
import { useAuth } from "@/contexts/AuthContext";
import { usePhotoUpload } from "@/hooks/use-photo-upload";
import { Button, buttonClass } from "@/components/ui/Button";
import { Label } from "@/components/ui/Input";
import { PhotoField } from "@/components/PhotoField";
import { EmptyState, ErrorState, PageBody, SkeletonList } from "@/components/States";
import { toast } from "@/hooks/use-toast";
import { CheckCircle, ChevronLeft, FlaskConical, Hourglass, Navigation, UserPlus } from "lucide-react";
import { getImageUrl } from "@/lib/utils";
import { osmLink } from "@/lib/geo";
import { ShareModal } from "@/components/share/ShareModal";
import { CleanupShareCard } from "@/components/share/CleanupShareCard";

const SEVERITY = { low: "Low", medium: "Medium", high: "High" } as const;

export default function CleanupPage({ params }: { params: { spotId: string } }) {
  const spotId = parseInt(params.spotId);
  const [, setRoute] = useLocation();
  const queryClient = useQueryClient();
  const { isDemoMode, addDemoCleanup, addDemoXP, unlockDemoAchievement, demoUser } = useDemo();
  const { login } = useAuth();

  const { data: spot, isLoading, error, refetch } = useGetTrashSpot(spotId);
  const [imagePath, setImagePath] = useState("");
  const [preview, setPreview] = useState("");
  const [demoSubmitting, setDemoSubmitting] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const { upload, isUploading } = usePhotoUpload();

  const refreshSpot = () => {
    for (const queryKey of [getListTrashSpotsQueryKey(), getGetTrashSpotQueryKey(spotId), getListPendingCleanupsQueryKey()]) {
      queryClient.invalidateQueries({ queryKey });
    }
  };
  const { mutate: submit, isPending } = useSubmitCleanup({
    mutation: {
      onSuccess: () => {
        toast({ title: "Cleanup sent", description: "You get your XP once 3 people confirm it." });
        setShowShare(true);
        refreshSpot();
      },
      onError: (err) => {
        toast({ title: "Cleanup not sent", description: err.message, variant: "destructive" });
        refreshSpot();
      },
    },
  });

  const handleFile = async (file: File) => {
    setPreview(URL.createObjectURL(file));
    if (isDemoMode) return;
    setImagePath("");
    const path = await upload(file);
    if (path) setImagePath(path);
    else setPreview("");
  };

  const xpReward = spot?.xpReward ?? 150;

  const handleSubmit = async () => {
    if (!isDemoMode) {
      if (imagePath) submit({ data: { spotId, imageObjectPath: imagePath } });
      return;
    }
    setDemoSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 700));
    addDemoCleanup(String(spotId), preview, xpReward);
    addDemoXP(xpReward, "Demo cleanup");
    unlockDemoAchievement("first_cleanup");
    if ((demoUser?.totalCleanups ?? 0) + 1 >= 5) unlockDemoAchievement("five_cleanups");
    setDemoSubmitting(false);
    setShowShare(true);
  };

  const back = (
    <Link href="/map" data-testid="link-back" className="inline-flex items-center min-h-11 pr-3 -ml-1 text-muted-foreground font-bold mb-2">
      <ChevronLeft size={20} /> Map
    </Link>
  );

  if (isLoading) return <PageBody>{back}<SkeletonList rows={2} height="h-56" /></PageBody>;
  if (!spot) return <PageBody>{back}<ErrorState message={error?.message} onRetry={() => refetch()} /></PageBody>;
  if (spot.status !== "active" && !showShare) {
    const cleaned = spot.status === "cleaned";
    return (
      <PageBody>
        {back}
        <EmptyState
          icon={cleaned ? CheckCircle : Hourglass}
          title={cleaned ? "This spot is already clean" : "Someone got here first"}
          action={<Link href={cleaned ? "/map" : "/verify"} className={buttonClass()}>{cleaned ? "Find another spot" : "Help verify it"}</Link>}
        >
          {cleaned ? "The community has confirmed it." : "A cleanup here is waiting for 3 people to confirm it."}
        </EmptyState>
      </PageBody>
    );
  }

  return (
    <>
      <PageBody>
        {back}
        <h1 className="text-3xl font-display font-black mb-4">Clean this up</h1>

        {isDemoMode && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-3 mb-5 text-sm">
            <FlaskConical size={18} className="shrink-0 mt-0.5" />
            <p>You are in the demo. This cleanup stays on this phone only.</p>
          </div>
        )}

        <div className="bg-card rounded-3xl border border-border overflow-hidden mb-6">
          <img src={getImageUrl(spot.imageBeforeUrl)} alt="The spot before cleaning" className="w-full h-52 object-cover bg-muted" />
          <div className="p-4">
            <h2 className="text-xl font-display font-extrabold leading-tight break-words">{spot.title || "Reported trash"}</h2>
            <p className="text-sm text-muted-foreground mt-1">{SEVERITY[spot.severity]} priority</p>
            {spot.description && <p className="mt-2 leading-relaxed break-words">{spot.description}</p>}
            <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-border">
              <a href={osmLink(spot.latitude, spot.longitude)} target="_blank" rel="noreferrer" className="min-h-11 flex items-center gap-1.5 font-bold text-sm text-sky-700"><Navigation size={16} /> Find it</a>
              <span className="font-display font-black text-2xl text-green-700">+{xpReward} XP</span>
            </div>
          </div>
        </div>

        <Label>Photo after cleaning</Label>
        <PhotoField preview={preview} uploading={isUploading} hint="Same angle as the first photo" onFile={handleFile} />

        <Button
          size="lg"
          className="w-full mt-5"
          data-testid="button-submit-cleanup"
          isLoading={isPending || isUploading || demoSubmitting}
          disabled={isDemoMode ? !preview : !imagePath}
          onClick={handleSubmit}
        >
          {isUploading ? "Uploading photo" : "Send cleanup"}
        </Button>
        {isDemoMode ? (
          <Button variant="ghost" onClick={login} className="w-full mt-2 gap-2 text-sm px-2"><UserPlus size={17} /> Sign up to send real cleanups</Button>
        ) : (
          <p className="text-sm text-muted-foreground text-center mt-3">Three people need to confirm it before you get your XP. The first to clean a spot earns a bonus.</p>
        )}
      </PageBody>

    {/* Share modal — appears after successful submission */}
    {showShare && spot && (
      <ShareModal
        title="Share your cleanup"
        filename={`cleanup-${spot.title?.replace(/\s+/g, "-").toLowerCase() || spotId}`}
        onClose={() => { setShowShare(false); setRoute("/profile"); }}
      >
        <CleanupShareCard
          beforeUrl={getImageUrl(spot.imageBeforeUrl)}
          afterUrl={preview}
          title={spot.title || "Trash Spot"}
          location={`${spot.latitude.toFixed(4)}, ${spot.longitude.toFixed(4)}`}
          xp={xpReward}
          severity={spot.severity}
          verified={false}
        />
      </ShareModal>
    )}
    </>
  );
}

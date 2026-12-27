import { useState } from "react";
import { X, MapPin, CheckCircle, Clock, Users, Trash2, FlaskConical, ChevronRight, AlertTriangle, Loader2, Hourglass, Eye } from "lucide-react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetMyProfileQueryKey, getGetTrashSpotQueryKey, getListTrashSpotsQueryKey,
  useGetTrashSpot, useDeleteTrashSpot, useVoteOnSpot, type TrashSpot,
} from "@workspace/api-client-react";
import type { DemoSpot } from "@/contexts/DemoContext";
import { toast } from "@/hooks/use-toast";
import { osmLink } from "@/lib/geo";
import { buttonClass } from "@/components/ui/Button";
import { getImageUrl } from "@/lib/utils";

type RealSpot = TrashSpot;

type SelectedSpot = DemoSpot | RealSpot;

interface Props {
  spot: SelectedSpot;
  onClose: () => void;
  onDelete?: () => void;
  currentUserId?: string | null;
}

const SEVERITY_CONFIG = {
  high:   { label: "High Priority",   bg: "bg-red-100",    text: "text-red-700",    dot: "bg-red-500" },
  medium: { label: "Medium Priority", bg: "bg-orange-100", text: "text-orange-700", dot: "bg-orange-400" },
  low:    { label: "Low Priority",    bg: "bg-green-50",   text: "text-green-600",  dot: "bg-green-400" },
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function RealSpotContent({
  spotId,
  baseSpot,
  onClose,
  onDelete,
  currentUserId,
}: {
  spotId: number;
  baseSpot: RealSpot;
  onClose: () => void;
  onDelete?: () => void;
  currentUserId?: string | null;
}) {
  const { data: detail, isLoading } = useGetTrashSpot(spotId);
  const { mutateAsync: deleteSpot, isPending: isDeleting } = useDeleteTrashSpot();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const queryClient = useQueryClient();
  const { mutate: vote, isPending: isVoting, isSuccess: hasVoted } = useVoteOnSpot({
    mutation: {
      onSuccess: () => {
        toast({ title: "Thanks for confirming, +5 XP" });
        for (const queryKey of [getGetTrashSpotQueryKey(spotId), getListTrashSpotsQueryKey(), getGetMyProfileQueryKey()]) {
          queryClient.invalidateQueries({ queryKey });
        }
      },
      onError: (err) => toast({ title: "Vote not counted", description: err.message, variant: "destructive" }),
    },
  });

  const spot = detail ?? baseSpot;
  const sev = SEVERITY_CONFIG[spot.severity as keyof typeof SEVERITY_CONFIG] ?? SEVERITY_CONFIG.medium;
  const isCleaned = spot.status === "cleaned";
  const cleanups = detail?.cleanups ?? [];
  const isActive = spot.status === "active";

  const isOwner = currentUserId != null && String(currentUserId) === String(spot.reportedBy);

  const handleDelete = async () => {
    try {
      await deleteSpot({ spotId });
    } catch (err) {
      setConfirmDelete(false);
      toast({ title: "Report not deleted", description: (err as Error).message, variant: "destructive" });
      return;
    }
    toast({ title: "Report deleted" });
    queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
    onClose();
    onDelete?.();
  };

  return (
    <>
      {/* Image */}
      <div className="relative w-full h-52 bg-muted overflow-hidden flex-shrink-0">
        {isLoading ? (
          <div className="w-full h-full animate-pulse bg-muted" />
        ) : photoFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <Trash2 size={36} className="opacity-50" />
            <p className="text-sm font-semibold">Photo not available</p>
          </div>
        ) : (
          <img
            src={getImageUrl(spot.imageBeforeUrl)}
            alt={spot.title || "Reported trash"}
            className="w-full h-full object-cover"
            onError={() => setPhotoFailed(true)}
          />
        )}
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        {/* XP badge on image */}
        <div className="absolute bottom-3 left-3 bg-primary text-primary-foreground font-black text-sm px-3 py-1.5 rounded-xl shadow-lg">
          +{spot.xpReward} XP
        </div>
        {/* Status badge */}
        {isCleaned && (
          <div className="absolute bottom-3 right-3 bg-emerald-500 text-white font-bold text-xs px-2.5 py-1.5 rounded-xl flex items-center gap-1 shadow">
            <CheckCircle size={13} /> Cleaned
          </div>
        )}
        {/* Close button */}
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 w-11 h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white"
        >
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="px-5 pt-4 pb-2 flex-1 overflow-y-auto">
        {/* Severity + title */}
        <div className="flex items-start gap-3 mb-3">
          <span className={`inline-flex items-center gap-1.5 shrink-0 mt-0.5 text-xs font-bold px-2.5 py-1 rounded-full ${sev.bg} ${sev.text}`}>
            <span className={`w-2 h-2 rounded-full ${sev.dot}`} />
            {sev.label}
          </span>
        </div>
        <h2 className="text-lg font-bold leading-snug mb-2">{spot.title || "Reported Trash Spot"}</h2>

        {/* Meta row */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
          <span className="flex items-center gap-1"><Clock size={12} /> {timeAgo(spot.createdAt)}</span>
          <a href={osmLink(spot.latitude, spot.longitude)} target="_blank" rel="noreferrer" className="flex items-center gap-1 min-h-11 font-bold text-sky-700"><MapPin size={13} /> Open in OpenStreetMap</a>
        </div>

        {/* Description */}
        {spot.description && (
          <p className="text-sm text-foreground/75 leading-relaxed mb-4">
            {spot.description}
          </p>
        )}

        {/* Confirm count */}
        <div className="flex items-center gap-2 mb-4 bg-muted/50 rounded-xl px-3 py-2.5">
          <Users size={15} className="text-muted-foreground shrink-0" />
          <span className="text-sm font-semibold">
            {spot.confirmCount} {spot.confirmCount === 1 ? "person has" : "people have"} confirmed this spot
          </span>
        </div>
        {isActive && !isOwner && currentUserId && (
          <button
            onClick={() => vote({ spotId, data: { vote: "confirm" } })}
            disabled={isVoting || hasVoted}
            data-testid="button-confirm-spot"
            className={buttonClass("outline", "sm", "w-full gap-2 mb-4")}
          >
            {isVoting ? <Loader2 size={16} className="animate-spin" /> : <Eye size={16} />}
            {hasVoted ? "You confirmed this" : "I saw it too (+5 XP)"}
          </button>
        )}

        {/* Cleanup history */}
        {cleanups.length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Cleanup Attempts ({cleanups.length})
            </p>
            <div className="space-y-2">
              {cleanups.slice(0, 3).map((c) => (
                <div key={c.id} className="flex items-center gap-3 bg-muted/40 rounded-xl px-3 py-2.5">
                  {c.imageAfterUrl ? (
                    <img
                      src={getImageUrl(c.imageAfterUrl)}
                      alt="After cleanup"
                      className="w-10 h-10 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <Trash2 size={16} className="text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold leading-tight">{timeAgo(c.createdAt)}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.verified ? "Verified" : `${c.verificationCount} of 3 confirmations`}
                    </p>
                  </div>
                  {!!c.xpAwarded && <span className="text-xs font-bold text-green-700 shrink-0">+{c.xpAwarded} XP</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Delete — owner only */}
        {isOwner && isActive && (
          <div className="mb-3">
            {confirmDelete ? (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-red-700">
                  <AlertTriangle size={15} className="shrink-0" />
                  <p className="text-sm font-semibold">Delete this report for everyone?</p>
                </div>
                <p className="text-xs text-red-600/80">This cannot be undone. Any XP you earned for the report is taken back.</p>
                <div className="flex gap-2 mt-1">
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="flex-1 min-h-11 bg-red-600 text-white text-sm font-bold rounded-lg flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    {isDeleting ? "Deleting…" : "Yes, delete it"}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 min-h-11 bg-muted text-foreground text-sm font-bold rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="min-h-11 flex items-center gap-1.5 text-sm font-semibold text-destructive hover:text-red-700 transition-colors"
              >
                <Trash2 size={13} /> Delete my report
              </button>
            )}
          </div>
        )}
      </div>

      {/* CTA */}
      <div className="px-5 pb-5 pt-3 border-t border-border flex-shrink-0"
           >
        {isCleaned ? (
          <div className="w-full py-3 bg-emerald-50 text-emerald-700 text-center font-bold text-sm rounded-xl border border-emerald-200 flex items-center justify-center gap-2">
            <CheckCircle size={16} /> Already cleaned
          </div>
        ) : isActive ? (
          <Link href={`/cleanup/${spotId}`} onClick={onClose} data-testid="link-clean-spot" className={buttonClass("primary", "md", "w-full")}>
            Clean this up (+{spot.xpReward} XP)
          </Link>
        ) : (
          <Link href="/verify" onClick={onClose} className={buttonClass("secondary", "md", "w-full gap-2")}>
            <Hourglass size={18} /> Cleaned, waiting to be verified
          </Link>
        )}
      </div>
    </>
  );
}

function DemoSpotContent({ spot, onClose }: { spot: DemoSpot; onClose: () => void }) {
  const sev = SEVERITY_CONFIG[spot.severity as keyof typeof SEVERITY_CONFIG] ?? SEVERITY_CONFIG.medium;
  const isCleaned = spot.status === "cleaned";

  return (
    <>
      {/* Image placeholder with pattern */}
      <div className="relative w-full h-48 bg-amber-50 overflow-hidden flex-shrink-0 flex items-center justify-center">
        <div className="text-center text-amber-400">
          <Trash2 size={40} className="mx-auto mb-2 opacity-40" />
          <p className="text-xs font-semibold opacity-60">Example spot, no photo</p>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        <div className="absolute bottom-3 left-3 bg-primary text-primary-foreground font-black text-sm px-3 py-1.5 rounded-xl shadow-lg">
          +{spot.xpReward} XP
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 w-11 h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white"
        >
          <X size={16} />
        </button>
      </div>

      <div className="px-5 pt-4 flex-1 overflow-y-auto">
        {/* Demo badge */}
        <div className="flex items-center gap-1.5 text-amber-600 text-xs font-bold mb-3 bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-xl w-fit">
          <FlaskConical size={12} /> Example spot
        </div>

        <div className="flex items-center gap-2 mb-2">
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${sev.bg} ${sev.text}`}>
            <span className={`w-2 h-2 rounded-full ${sev.dot}`} />
            {sev.label}
          </span>
        </div>
        <h2 className="text-lg font-bold leading-snug mb-2">{spot.title}</h2>

        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
          <span className="flex items-center gap-1"><Clock size={12} /> {timeAgo(spot.createdAt)}</span>
          <span className="flex items-center gap-1"><MapPin size={12} /> {spot.latitude.toFixed(4)}, {spot.longitude.toFixed(4)}</span>
        </div>

        {spot.description && (
          <p className="text-sm text-foreground/75 leading-relaxed mb-4">{spot.description}</p>
        )}

        <div className="flex items-center gap-2 mb-4 bg-muted/50 rounded-xl px-3 py-2.5">
          <Users size={15} className="text-muted-foreground shrink-0" />
          <span className="text-sm font-semibold">
            {spot.confirmCount} {spot.confirmCount === 1 ? "person has" : "people have"} confirmed this spot
          </span>
        </div>
      </div>

      <div className="px-5 pb-5 pt-3 border-t border-border flex-shrink-0"
           >
        <div className="w-full py-3 bg-amber-50 text-amber-700 text-center font-bold text-sm rounded-xl border border-amber-200">
          This is an example, so there is nothing to clean
        </div>
        {!isCleaned && (
          <Link href="/report" onClick={onClose} className="w-full mt-1 min-h-11 flex items-center justify-center gap-1.5 text-sm font-semibold text-green-700">
            Try reporting a spot <ChevronRight size={15} />
          </Link>
        )}
      </div>
    </>
  );
}

export function SpotDetailSheet({ spot, onClose, onDelete, currentUserId }: Props) {
  const isDemo = "isDemo" in spot && spot.isDemo === true;

  return (
    <>
      {/* Backdrop */}
      <div
        className="absolute inset-0 z-[600] bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className="absolute bottom-0 left-0 right-0 z-[700] animate-slide-up bg-card rounded-t-2xl shadow-2xl flex flex-col overflow-hidden"
        style={{ maxHeight: "92%" }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        {isDemo ? (
          <DemoSpotContent spot={spot as DemoSpot} onClose={onClose} />
        ) : (
          <RealSpotContent
            spotId={(spot as RealSpot).id}
            baseSpot={spot as RealSpot}
            onClose={onClose}
            onDelete={onDelete}
            currentUserId={currentUserId}
          />
        )}
      </div>
    </>
  );
}

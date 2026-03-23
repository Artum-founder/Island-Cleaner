import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Loader2, CheckCircle, XCircle, ShieldCheck, ChevronRight } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { getImageUrl } from "@/lib/utils";
import { motion } from "framer-motion";

interface PendingCleanup {
  id: number;
  spotId: number;
  imageAfterUrl: string;
  imageBeforeUrl: string;
  verificationCount: number;
  verified: boolean;
  isFirstCleaner: boolean;
  userId: string;
  xpAwarded: number;
  createdAt: string;
  title: string;
  severity: string;
  latitude: number;
  longitude: number;
  xpReward: number;
  cleanerDisplayName: string | null;
  cleanerUsername: string | null;
  cleanerProfileImageUrl: string | null;
  hasVoted: boolean;
}

const VERIFICATION_THRESHOLD = 3;

async function fetchPendingCleanups(): Promise<PendingCleanup[]> {
  const res = await fetch("/api/cleanups/pending", { credentials: "include" });
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

async function voteOnCleanup(cleanupId: number, vote: "confirm" | "reject"): Promise<void> {
  const res = await fetch(`/api/cleanups/${cleanupId}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ vote }),
  });
  if (res.status === 409) throw new Error("Already voted");
  if (!res.ok) throw new Error("Vote failed");
}

export default function VerifyPage() {
  const queryClient = useQueryClient();
  const { data: cleanups, isLoading } = useQuery({
    queryKey: ["pending-cleanups"],
    queryFn: fetchPendingCleanups,
    refetchInterval: 30000,
  });

  const voteMutation = useMutation({
    mutationFn: ({ id, vote }: { id: number; vote: "confirm" | "reject" }) => voteOnCleanup(id, vote),
    onSuccess: (_, { vote }) => {
      toast({
        title: vote === "confirm" ? "✅ Cleanup confirmed! +10 XP" : "❌ Cleanup disputed",
        className: vote === "confirm" ? "bg-primary text-primary-foreground border-none" : undefined,
      });
      queryClient.invalidateQueries({ queryKey: ["pending-cleanups"] });
    },
    onError: (err: Error) => {
      toast({ title: err.message === "Already voted" ? "You've already voted on this" : "Vote failed", variant: "destructive" });
    },
  });

  const severityColor = (s: string) =>
    s === "high" ? "bg-red-100 text-red-700" : s === "medium" ? "bg-orange-100 text-orange-700" : "bg-green-100 text-green-700";

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
    <div className="max-w-4xl mx-auto p-4 md:p-8 w-full pb-8">
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-display font-black text-foreground flex items-center gap-3">
          <ShieldCheck className="text-primary w-8 h-8" /> Verify Cleanups
        </h1>
        <p className="text-muted-foreground mt-2 font-medium">
          Help the community verify real cleanups. Each confirmed cleanup earns you +10 XP.
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-16"><Loader2 className="animate-spin text-primary w-10 h-10" /></div>
      ) : !cleanups || cleanups.length === 0 ? (
        <Card className="p-12 text-center">
          <ShieldCheck className="w-16 h-16 text-primary/30 mx-auto mb-4" />
          <p className="font-bold text-lg text-foreground">All caught up!</p>
          <p className="text-muted-foreground mt-1">No cleanups are waiting for verification right now. Check back later.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {cleanups.map((cleanup, i) => (
            <motion.div
              key={cleanup.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <Card className={`overflow-hidden ${cleanup.hasVoted ? "opacity-60" : ""}`}>
                {/* Header */}
                <div className="p-4 border-b border-border flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={getImageUrl(cleanup.cleanerProfileImageUrl)}
                      className="w-9 h-9 rounded-full object-cover border-2 border-border shrink-0"
                      alt="Cleaner"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">
                        {cleanup.cleanerDisplayName || cleanup.cleanerUsername || "A community member"}
                      </p>
                      <p className="text-xs text-muted-foreground">cleaned this spot</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase ${severityColor(cleanup.severity)}`}>
                      {cleanup.severity}
                    </span>
                    {cleanup.isFirstCleaner && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 uppercase">
                        1st Cleaner
                      </span>
                    )}
                  </div>
                </div>

                {/* Photos */}
                <div className="grid grid-cols-2 gap-0">
                  <div className="relative">
                    <div className="absolute top-2 left-2 z-10 bg-black/60 text-white text-xs font-bold px-2 py-0.5 rounded-md">
                      BEFORE
                    </div>
                    <img
                      src={getImageUrl(cleanup.imageBeforeUrl)}
                      className="w-full h-40 md:h-56 object-cover"
                      alt="Before"
                    />
                  </div>
                  <div className="relative">
                    <div className="absolute top-2 left-2 z-10 bg-primary/80 text-white text-xs font-bold px-2 py-0.5 rounded-md">
                      AFTER
                    </div>
                    <img
                      src={getImageUrl(cleanup.imageAfterUrl)}
                      className="w-full h-40 md:h-56 object-cover"
                      alt="After"
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm text-foreground">{cleanup.title || "Trash spot"}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="h-2 w-24 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${(cleanup.verificationCount / VERIFICATION_THRESHOLD) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {cleanup.verificationCount}/{VERIFICATION_THRESHOLD} confirmations
                      </span>
                    </div>
                  </div>

                  {cleanup.hasVoted ? (
                    <span className="text-xs text-muted-foreground font-medium italic">Already voted</span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => voteMutation.mutate({ id: cleanup.id, vote: "reject" })}
                        disabled={voteMutation.isPending}
                        className="border-destructive/30 text-destructive hover:bg-destructive/5 gap-1"
                      >
                        <XCircle size={14} /> Dispute
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => voteMutation.mutate({ id: cleanup.id, vote: "confirm" })}
                        disabled={voteMutation.isPending}
                        className="gap-1"
                      >
                        <CheckCircle size={14} /> Confirm
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
    </div>
  );
}

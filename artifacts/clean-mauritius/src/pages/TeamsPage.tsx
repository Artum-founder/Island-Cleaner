import React, { useState } from "react";
import { useListTeams, useCreateTeam, useJoinTeam, useGetMyProfile, getListTeamsQueryKey, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { useDemo } from "@/contexts/DemoContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label } from "@/components/ui/Input";
import { toast } from "@/hooks/use-toast";
import { Loader2, Users, Plus } from "lucide-react";
import { getImageUrl } from "@/lib/utils";

function Avatar({ src, name, size = 40 }: { src?: string | null; name?: string | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  const initials = (name ?? "?").slice(0, 2).toUpperCase();
  if (broken || !src) {
    return (
      <div
        style={{ width: size, height: size, fontSize: size * 0.38 }}
        className="rounded-full bg-gradient-to-br from-primary to-green-400 flex items-center justify-center text-white font-black shrink-0 border-2 border-white shadow-sm"
      >
        {initials}
      </div>
    );
  }
  return (
    <img
      src={getImageUrl(src)}
      alt={name ?? "Avatar"}
      onError={() => setBroken(true)}
      style={{ width: size, height: size }}
      className="rounded-full object-cover border-2 border-white shadow-sm shrink-0"
    />
  );
}

export default function TeamsPage() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { isDemoMode, demoUser } = useDemo();
  const { data: profile } = useGetMyProfile({
    query: { enabled: isAuthenticated && !authLoading && !isDemoMode }
  } as any);
  const { data: teams, isLoading } = useListTeams();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const { mutate: join, isPending: isJoining } = useJoinTeam({
    mutation: {
      onSuccess: () => {
        toast({ title: "Welcome to the team!", className: "bg-primary text-primary-foreground border-none" });
        queryClient.invalidateQueries({ queryKey: getListTeamsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
      }
    }
  });

  const { mutate: create, isPending: isCreating } = useCreateTeam({
    mutation: {
      onSuccess: () => {
        toast({ title: "Team Created!", description: "Invite others to join." });
        queryClient.invalidateQueries({ queryKey: getListTeamsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        setShowCreate(false);
        setName("");
        setDescription("");
      }
    }
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;
    create({ data: { name, description } });
  };

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
    <div className="max-w-4xl mx-auto p-4 md:p-8 w-full pb-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-black text-foreground flex items-center">
            <Users className="text-secondary mr-3 w-8 h-8" /> Schools & Teams
          </h1>
          <p className="text-muted-foreground mt-2 font-medium">Join forces to multiply your impact.</p>
        </div>
        
        {!showCreate && (
          <Button onClick={() => setShowCreate(true)} className="md:w-auto w-full group">
            <Plus className="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform" /> Create Team
          </Button>
        )}
      </div>

      {/* Your profile strip */}
      {(profile || isDemoMode) && (
        <Card className="mb-6 p-4 bg-gradient-to-r from-secondary/5 to-transparent border-secondary/20">
          <div className="flex items-center gap-4">
            <Avatar
              src={isDemoMode ? null : (profile as any)?.profileImageUrl}
              name={isDemoMode ? demoUser.displayName : ((profile as any)?.displayName || (profile as any)?.username)}
              size={48}
            />
            <div className="flex-1 min-w-0">
              <p className="font-black text-foreground truncate">
                {isDemoMode ? demoUser.displayName : ((profile as any)?.displayName || (profile as any)?.username || "Eco Warrior")}
              </p>
              <p className="text-xs text-muted-foreground">
                {(isDemoMode ? null : (profile as any)?.teamName)
                  ? `Team: ${(profile as any).teamName}`
                  : "Not on a team yet"}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Your XP</p>
              <p className="font-black text-secondary text-lg">
                {isDemoMode ? demoUser.xp.toLocaleString() : ((profile as any)?.xp ?? 0).toLocaleString()}
              </p>
            </div>
          </div>
        </Card>
      )}

      {showCreate && (
        <Card className="mb-8 border-primary/30">
          <form onSubmit={handleCreate} className="space-y-4">
            <h2 className="text-xl font-bold mb-4">Start a New Team</h2>
            <div>
              <Label>Team Name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. North Coast Surfers" required />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What's your focus area?" rows={2} />
            </div>
            <div className="flex space-x-3 pt-2">
              <Button type="submit" isLoading={isCreating}>Create Team</Button>
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-primary w-8 h-8" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {teams?.map(team => (
            <Card key={team.id} className="flex flex-col p-6 hover:border-primary/30 transition-colors">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-display font-bold text-xl leading-tight">{team.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{team.memberCount} members</p>
                </div>
                <div className="bg-muted px-3 py-1 rounded-lg text-sm font-bold text-primary">
                  {team.totalXp.toLocaleString()} XP
                </div>
              </div>
              <p className="text-sm text-foreground/80 mb-6 flex-1">{team.description}</p>
              <Button 
                variant="secondary" 
                className="w-full"
                onClick={() => join({ teamId: team.id })}
                disabled={isJoining}
              >
                Join Team
              </Button>
            </Card>
          ))}
          {teams?.length === 0 && !showCreate && (
            <div className="col-span-full text-center p-12 text-muted-foreground font-medium bg-card/50 rounded-3xl border border-border">
              No teams exist yet. Be the first to create one!
            </div>
          )}
        </div>
      )}
    </div>
    </div>
  );
}

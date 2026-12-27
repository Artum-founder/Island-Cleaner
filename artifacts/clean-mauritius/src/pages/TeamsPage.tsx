import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetLeaderboardQueryKey, getGetMyProfileQueryKey, getListTeamsQueryKey,
  useCreateTeam, useJoinTeam, useLeaveTeam, useListTeams,
} from "@workspace/api-client-react";
import { CheckCircle, Plus, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Avatar } from "@/components/Avatar";
import { Sheet } from "@/components/Sheet";
import { EmptyState, ErrorState, PageBody, PageTitle, SignUpPrompt, SkeletonList } from "@/components/States";
import { useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { toast } from "@/hooks/use-toast";

const fail = (title: string) => (err: Error) => toast({ title, description: err.message, variant: "destructive" });

export default function TeamsPage() {
  const queryClient = useQueryClient();
  const { isDemoMode } = useDemo();
  const { data: profile } = useMyProfile();
  const { data: teams, isLoading, isError, error, refetch } = useListTeams();
  const [creating, setCreating] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const refresh = () => {
    for (const queryKey of [getListTeamsQueryKey(), getGetMyProfileQueryKey(), getGetLeaderboardQueryKey()]) {
      queryClient.invalidateQueries({ queryKey });
    }
  };
  const join = useJoinTeam({
    mutation: { onSuccess: () => { toast({ title: "Welcome to the team!" }); refresh(); }, onError: fail("Could not join") },
  });
  const leave = useLeaveTeam({
    mutation: { onSuccess: () => { toast({ title: "You left the team" }); setLeaving(false); refresh(); }, onError: fail("Could not leave") },
  });
  const create = useCreateTeam({
    mutation: {
      onSuccess: () => { toast({ title: "Team created", description: "Tell your friends to join it here." }); setCreating(false); setName(""); setDescription(""); refresh(); },
      onError: fail("Team not created"),
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) create.mutate({ data: { name: name.trim(), description: description.trim() || undefined } });
  };

  const myTeamId = profile?.teamId;

  return (
    <PageBody>
      <PageTitle icon={Users} title="Teams">Clean with friends, classmates or neighbours and add up your XP.</PageTitle>

      {isDemoMode ? (
        <div className="mb-6"><SignUpPrompt title="Join a team" next="/teams">Create an account to join one of these teams or start your own.</SignUpPrompt></div>
      ) : (
        <>
          {profile && (
            <Card className="mb-4 p-4 flex items-center gap-3 bg-gradient-to-r from-secondary/10 to-card border-secondary/20">
              <Avatar src={profile.profileImageUrl} name={profile.displayName || profile.username} size={48} />
              <div className="flex-1 min-w-0">
                <p className="font-black truncate">{profile.displayName || profile.username}</p>
                <p className="text-sm text-muted-foreground truncate">{profile.teamName ?? "Not on a team yet"}</p>
              </div>
              {myTeamId != null && <Button size="sm" variant="outline" data-testid="button-leave-team" onClick={() => setLeaving(true)}>Leave</Button>}
            </Card>
          )}
          <Button className="w-full gap-2 mb-6" onClick={() => setCreating(true)} data-testid="button-create-team"><Plus size={20} /> Start a team</Button>
        </>
      )}

      {isLoading ? <SkeletonList height="h-32" /> : isError ? <ErrorState message={error.message} onRetry={() => refetch()} /> : !teams?.length ? (
        <EmptyState icon={Users} title="No teams yet">Start the first one and invite people to join.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {teams.map((team) => (
            <li key={team.id} data-testid={`card-team-${team.id}`} className={`bg-card rounded-3xl p-4 border-2 ${team.id === myTeamId ? "border-primary" : "border-border"}`}>
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <h2 className="font-display font-extrabold text-lg leading-tight break-words">{team.name}</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {team.memberCount} {team.memberCount === 1 ? "member" : "members"}, {team.totalXp.toLocaleString()} XP
                  </p>
                </div>
                {team.id === myTeamId ? (
                  <span className="min-h-11 text-sm font-bold text-green-700 flex items-center gap-1.5 shrink-0"><CheckCircle size={17} /> Your team</span>
                ) : !isDemoMode && (
                  <Button size="sm" variant="secondary" className="shrink-0" disabled={join.isPending} data-testid={`button-join-${team.id}`} onClick={() => join.mutate({ teamId: team.id })}>Join</Button>
                )}
              </div>
              {team.description && <p className="text-sm mt-2 leading-relaxed break-words">{team.description}</p>}
            </li>
          ))}
        </ul>
      )}

      <Sheet open={creating} onClose={() => setCreating(false)} title="Start a team">
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="team-name">Team name</Label><Input id="team-name" data-testid="input-team-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="North Coast Surfers" maxLength={80} required /></div>
          <div><Label htmlFor="team-description">Where or what do you clean? (optional)</Label><Textarea id="team-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={300} /></div>
          <Button type="submit" className="w-full" isLoading={create.isPending} data-testid="button-save-team">Create team</Button>
        </form>
      </Sheet>
      <Sheet open={leaving} onClose={() => setLeaving(false)} title={`Leave ${profile?.teamName ?? "team"}?`} description="You keep all your XP and can join again later.">
        <Button variant="destructive" className="w-full" isLoading={leave.isPending} onClick={() => myTeamId != null && leave.mutate({ teamId: myTeamId })}>Leave team</Button>
      </Sheet>
    </PageBody>
  );
}

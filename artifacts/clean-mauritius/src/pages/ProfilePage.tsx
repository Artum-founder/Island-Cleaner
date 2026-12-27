import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetLeaderboardQueryKey, getGetMyAchievementsQueryKey, getGetMyProfileQueryKey,
  useGetMyAchievements, useRequestMembership, useUpdateMyProfile,
  type CityResult, type UpdateProfileBody, type UserProfile,
} from "@workspace/api-client-react";
import {
  Award, Building2, Camera, ChevronRight, Coins, Flame, FlaskConical, Home, Info, Leaf, Loader2, LogOut, MapPin,
  Pencil, School, Share2, ShieldCheck, Sparkles, Trophy, UserCog, UserRound, Users, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { AchievementBadge } from "@/components/AchievementBadge";
import { Avatar } from "@/components/Avatar";
import { CitySearch, CountrySelect } from "@/components/LocationPicker";
import { PartnerPicker } from "@/components/PartnerPicker";
import { Sheet } from "@/components/Sheet";
import { EmptyState, ErrorState, PageBody, SignUpPrompt, SkeletonList } from "@/components/States";
import { ShareModal } from "@/components/share/ShareModal";
import { ProfileShareCard } from "@/components/share/ProfileShareCard";
import { useAuth } from "@/contexts/AuthContext";
import { useDemo, type DemoUser } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { usePhotoUpload } from "@/hooks/use-photo-upload";
import { toast } from "@/hooks/use-toast";
import { countryName } from "@/lib/countries";
import { getPosition } from "@/lib/geo";
import { getLevelTitle, xpForNextLevel } from "@/lib/levels";

const fail = (title: string, err: unknown) =>
  toast({ title, description: (err as Error).message, variant: "destructive" });

function Hero({ person, avatar, children }: {
  person: Pick<UserProfile | DemoUser, "displayName" | "username" | "level" | "xp">; avatar: ReactNode; children?: ReactNode;
}) {
  const goal = xpForNextLevel(person.level || 1);
  return (
    <div className="relative bg-gradient-to-br from-green-600 to-emerald-800 p-5 rounded-3xl overflow-hidden text-white">
      <Leaf size={170} className="absolute -right-10 -top-10 opacity-10" />
      <div className="relative flex items-center gap-4">
        {avatar}
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-display font-black leading-tight break-words" data-testid="text-display-name">{person.displayName || person.username || "Cleaner"}</h1>
          <p className="text-white/85 text-sm font-medium">Level {person.level}, {getLevelTitle(person.level)}</p>
        </div>
      </div>
      <div className="relative mt-4">
        <div className="h-3 bg-black/20 rounded-full overflow-hidden">
          <div className="h-full bg-amber-300 rounded-full origin-left" style={{ transform: `scaleX(${Math.min(1, person.xp / goal)})` }} />
        </div>
        <p className="text-sm text-white/90 mt-1.5">{person.xp.toLocaleString()} XP, {Math.max(0, goal - person.xp).toLocaleString()} to level {person.level + 1}</p>
      </div>
      {children}
    </div>
  );
}

function Stats({ person }: { person: Pick<UserProfile | DemoUser, "totalCleanups" | "totalReports" | "streakDays"> }) {
  return (
    <dl className="grid grid-cols-3 bg-card rounded-3xl border border-border divide-x divide-border">
      {([
        ["Cleanups", person.totalCleanups, Sparkles, "text-green-700"],
        ["Reports", person.totalReports, MapPin, "text-sky-700"],
        ["Day streak", person.streakDays, Flame, "text-orange-600"],
      ] as const).map(([label, value, Icon, color]) => (
        <div key={label} className="py-4 px-2 text-center flex flex-col-reverse">
          <dt className="text-xs text-muted-foreground font-medium mt-1">{label}</dt>
          <dd className="font-display font-black text-2xl leading-none flex items-center justify-center gap-1.5"><Icon size={18} className={color} /> {value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display font-extrabold text-lg mb-2 ml-1">{title}</h2>
      <div className="bg-card rounded-3xl border border-border divide-y divide-border overflow-hidden">{children}</div>
    </section>
  );
}

function RowBody({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text?: ReactNode }) {
  return (
    <>
      <Icon size={21} className="text-green-700 shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="font-bold block leading-tight">{title}</span>
        {text && <span className="text-sm text-muted-foreground block mt-0.5 leading-snug break-words">{text}</span>}
      </span>
    </>
  );
}

const ROW = "w-full min-h-16 px-4 py-3 flex items-center gap-3.5 text-left";

function LinkRow({ href, ...body }: { href: string; icon: LucideIcon; title: string; text?: ReactNode }) {
  return (
    <Link href={href} data-testid={`link-${href.slice(1)}`} className={`${ROW} active:bg-muted/60`}>
      <RowBody {...body} /> <ChevronRight size={19} className="text-muted-foreground shrink-0" />
    </Link>
  );
}

function EditRow({ onClick, action = "Edit", testId, ...body }: {
  onClick: () => void; action?: string; testId: string; icon: LucideIcon; title: string; text?: ReactNode;
}) {
  return (
    <button onClick={onClick} data-testid={testId} className={`${ROW} active:bg-muted/60`}>
      <RowBody {...body} /> <span className="text-sm font-bold text-green-700 shrink-0">{action}</span>
    </button>
  );
}

function Badges({ badges }: { badges: { key: string; name: string; description: string }[] }) {
  return (
    <section>
      <h2 className="font-display font-extrabold text-lg mb-2 ml-1">Badges</h2>
      {badges.length ? (
        <div className="grid grid-cols-3 gap-2">{badges.map((b) => <AchievementBadge key={b.key} badge={b} />)}</div>
      ) : (
        <EmptyState icon={Award} title="No badges yet">Report your first spot to earn one.</EmptyState>
      )}
    </section>
  );
}

function DemoProfile({ user }: { user: DemoUser }) {
  const { exitDemoMode } = useDemo();
  return (
    <PageBody>
      <div className="space-y-6">
        <Hero person={user} avatar={<Avatar name={user.displayName} size={72} />} />
        <Stats person={user} />
        <SignUpPrompt title="Keep what you earn" next="/profile">
          This is a demo profile. Create an account to save your XP, join a team and swap points for rewards.
        </SignUpPrompt>
        <Badges badges={user.achievements} />
        <section>
          <h2 className="font-display font-extrabold text-lg mb-2 ml-1">Example spots</h2>
          <ul className="bg-card rounded-3xl border border-border divide-y divide-border">
            {user.spots.map((s) => (
              <li key={s.id} className="px-4 py-3 flex items-center gap-3">
                <span className={`w-3 h-3 rounded-full shrink-0 ${s.status === "cleaned" ? "bg-emerald-600" : s.severity === "high" ? "bg-red-500" : s.severity === "medium" ? "bg-amber-500" : "bg-green-500"}`} />
                <span className="flex-1 min-w-0 font-medium truncate">{s.title}</span>
                <span className="text-sm font-bold text-green-700 shrink-0">+{s.xpReward} XP</span>
              </li>
            ))}
          </ul>
        </section>
        <Group title="More">
          <LinkRow href="/verify" icon={ShieldCheck} title="Verify cleanups" />
          <LinkRow href="/teams" icon={Users} title="Teams" />
          <LinkRow href="/environment" icon={Leaf} title="For organisations" />
          <LinkRow href="/about" icon={Info} title="About Island Cleaner" />
          <EditRow icon={FlaskConical} title="Leave the demo" action="Exit" testId="button-exit-demo" onClick={exitDemoMode} />
        </Group>
      </div>
    </PageBody>
  );
}

type Editor = "name" | "city" | "home" | "organisation" | null;

function SignedInProfile({ profile }: { profile: UserProfile }) {
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const { data: achievements, isLoading: badgesLoading } = useGetMyAchievements({
    query: { queryKey: getGetMyAchievementsQueryKey() },
  });
  const { mutateAsync: updateProfile, isPending: saving } = useUpdateMyProfile();
  const { upload, isUploading } = usePhotoUpload(800);
  const fileInput = useRef<HTMLInputElement>(null);

  const [editor, setEditor] = useState<Editor>(null);
  const [sharing, setSharing] = useState(false);
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [city, setCity] = useState<CityResult | null>(null);
  const [partnerId, setPartnerId] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const close = () => setEditor(null);

  const save = async (data: UpdateProfileBody, done: string, failed: string) => {
    try {
      const updated = await updateProfile({ data });
      queryClient.setQueryData(getGetMyProfileQueryKey(), updated);
      queryClient.invalidateQueries({ queryKey: getGetLeaderboardQueryKey() });
      toast({ title: done });
      close();
    } catch (err) {
      fail(failed, err);
    }
  };

  const joinPartner = useRequestMembership({
    mutation: {
      onSuccess: () => {
        toast({ title: "Request sent", description: "Their admin will confirm your membership." });
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        close();
      },
      onError: (err) => fail("Request not sent", err),
    },
  });

  const changePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const path = await upload(file);
    if (path) await save({ profileImageUrl: path }, "Photo updated", "Photo not saved");
  };

  const setHome = async () => {
    setLocating(true);
    try {
      const { lat, lng } = await getPosition();
      await save({ homeLat: lat, homeLng: lng }, "Home spot saved", "Home spot not saved");
    } catch (err) {
      fail("Home spot not saved", err);
    } finally {
      setLocating(false);
    }
  };

  const hasHome = profile.homeLat != null && profile.homeLng != null;
  const place = [profile.city, countryName(profile.countryCode)].filter(Boolean).join(", ");
  const membershipText = profile.membershipName
    ? `${profile.membershipName}, ${profile.membershipStatus === "approved" ? "member" : "waiting for approval"}`
    : "Join a school or organisation";

  return (
    <PageBody>
      <div className="space-y-6">
        <Hero
          person={profile}
          avatar={
            <>
              <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={changePhoto} data-testid="input-avatar" />
              <button onClick={() => fileInput.current?.click()} disabled={isUploading} aria-label="Change profile photo" data-testid="button-change-photo" className="relative shrink-0">
                <Avatar src={profile.profileImageUrl} name={profile.displayName || profile.username} size={76} />
                <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white text-green-800 flex items-center justify-center shadow">
                  {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
                </span>
              </button>
            </>
          }
        >
          <div className="relative flex gap-2 mt-4">
            <button data-testid="button-edit-name" onClick={() => { setName(profile.displayName ?? ""); setEditor("name"); }} className="flex-1 min-h-11 rounded-xl bg-white/15 font-bold text-sm flex items-center justify-center gap-2"><Pencil size={15} /> Edit name</button>
            <button data-testid="button-share-profile" onClick={() => setSharing(true)} className="flex-1 min-h-11 rounded-xl bg-white/15 font-bold text-sm flex items-center justify-center gap-2"><Share2 size={15} /> Share</button>
          </div>
        </Hero>

        <Link href="/rewards" data-testid="link-rewards-balance" className="flex items-center gap-4 rounded-3xl p-4 bg-gradient-to-r from-amber-300 to-amber-400 text-amber-950">
          <Coins size={34} className="shrink-0" />
          <span className="flex-1">
            <span className="font-display font-black text-3xl leading-none block">{(profile.points ?? 0).toLocaleString()}</span>
            <span className="text-sm font-medium">points to spend on rewards</span>
          </span>
          <ChevronRight size={22} />
        </Link>

        <Stats person={profile} />

        <Group title="Community">
          <LinkRow href="/verify" icon={ShieldCheck} title="Verify cleanups" text="Earn 10 XP for each one you confirm" />
          <LinkRow href="/teams" icon={Users} title="Team" text={profile.teamName ?? "Join or start a team"} />
          <EditRow icon={School} title="Organisation" text={membershipText} action={profile.membershipName ? "Change" : "Join"} testId="button-edit-organisation" onClick={() => { setPartnerId(null); setEditor("organisation"); }} />
          <LinkRow href="/leaderboard" icon={Trophy} title="Rankings" />
        </Group>

        {badgesLoading ? <SkeletonList rows={1} height="h-36" /> : <Badges badges={achievements ?? []} />}

        <Group title="Where you clean">
          <EditRow icon={MapPin} title="City" text={place || "Not set"} testId="button-edit-city" onClick={() => { setCountryCode(profile.countryCode ?? ""); setCity(null); setEditor("city"); }} />
          <EditRow icon={Home} title="Home spot" text={hasHome ? "Your map opens here" : "Not set. Your map opens on your city"} action={hasHome ? "Change" : "Set"} testId="button-edit-home" onClick={() => setEditor("home")} />
        </Group>

        <Group title="For organisations">
          <LinkRow href="/partner" icon={Building2} title="My organisation" text="QR code, rewards and members" />
          <LinkRow href="/environment" icon={Leaf} title="Environment page" text="Open spots and partner directory" />
          {profile.isAdmin && <LinkRow href="/admin" icon={UserCog} title="Superadmin" text="Organisations, people and reports" />}
        </Group>

        <Group title="Account">
          <LinkRow href="/about" icon={Info} title="About Island Cleaner" />
          <button onClick={logout} data-testid="button-sign-out-profile" className={`${ROW} text-destructive font-bold`}><LogOut size={21} /> Sign out</button>
        </Group>
      </div>

      <Sheet open={editor === "name"} onClose={close} title="Your name" description="People see it next to your cleanups.">
        <form onSubmit={(e) => { e.preventDefault(); save({ displayName: name.trim() }, "Name saved", "Name not saved"); }} className="space-y-4">
          <Input aria-label="Display name" data-testid="input-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="nickname" />
          <Button type="submit" className="w-full" isLoading={saving} disabled={name.trim().length < 2} data-testid="button-save-name">Save</Button>
        </form>
      </Sheet>

      <Sheet open={editor === "city"} onClose={close} title="Where do you clean?" description="Used for your map, rewards and city ranking." tall>
        <div className="space-y-5">
          <div><Label>Country</Label><CountrySelect value={countryCode} onChange={(c) => { setCountryCode(c); setCity(null); }} /></div>
          <div><Label>City</Label><CitySearch key={countryCode} countryCode={countryCode} value={city} onChange={setCity} /></div>
          <Button className="w-full" disabled={!city} isLoading={saving} data-testid="button-save-city"
            onClick={() => city && save({ countryCode, city: city.name, cityLat: city.latitude, cityLng: city.longitude }, "City saved", "City not saved")}>
            Save
          </Button>
        </div>
      </Sheet>

      <Sheet open={editor === "home"} onClose={close} title="Home spot" description="Your map opens here instead of on your city. Only you can see it.">
        <Button className="w-full gap-2" isLoading={locating || saving} onClick={setHome} data-testid="button-set-home">Use where I am now</Button>
        {hasHome && (
          <Button variant="ghost" className="w-full mt-2 text-destructive" disabled={saving || locating} data-testid="button-clear-home"
            onClick={() => save({ homeLat: null, homeLng: null }, "Home spot removed", "Home spot not removed")}>
            Remove home spot
          </Button>
        )}
      </Sheet>

      <Sheet open={editor === "organisation"} onClose={close} title="Join an organisation" description="Their admin confirms you before you become a member.">
        {profile.countryCode ? (
          <>
            {profile.membershipName && <p className="text-sm bg-amber-50 text-amber-900 rounded-2xl p-3.5 mb-3">Joining another one replaces {profile.membershipName}.</p>}
            <PartnerPicker countryCode={profile.countryCode} value={partnerId} onChange={setPartnerId} />
            <Button className="w-full mt-4" disabled={!partnerId} isLoading={joinPartner.isPending} data-testid="button-request-membership" onClick={() => partnerId && joinPartner.mutate({ partnerId })}>Ask to join</Button>
          </>
        ) : (
          <EmptyState icon={UserRound} title="Set your city first">Then we can show organisations in your country.</EmptyState>
        )}
      </Sheet>

      {sharing && (
        <ShareModal
          title="Share your profile"
          filename="island-cleaner-profile"
          caption={"I pick up trash with Island Cleaner. Come and join me.\n#IslandCleaner #LeaveItBetter #PickItUp"}
          onClose={() => setSharing(false)}
        >
          <ProfileShareCard
            displayName={profile.displayName || profile.username || "Cleaner"}
            username={profile.username || ""}
            profileImageUrl={profile.profileImageUrl}
            level={profile.level}
            xp={profile.xp}
            totalCleanups={profile.totalCleanups}
            streakDays={profile.streakDays}
            levelTitle={getLevelTitle(profile.level)}
          />
        </ShareModal>
      )}
    </PageBody>
  );
}

export default function ProfilePage() {
  const { isDemoMode, demoUser } = useDemo();
  const { data: profile, isLoading, error, refetch } = useMyProfile();

  if (isDemoMode) return demoUser ? <DemoProfile user={demoUser} /> : null;
  if (isLoading) return <PageBody><SkeletonList height="h-36" /></PageBody>;
  if (!profile) return <PageBody><ErrorState message={error?.message} onRetry={() => refetch()} /></PageBody>;
  return <SignedInProfile profile={profile} />;
}

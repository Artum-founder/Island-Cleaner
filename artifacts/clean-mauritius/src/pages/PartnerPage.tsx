import { useEffect, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListMyPartnersQueryKey, getListRewardsQueryKey, useConfirmRedemption, useCreateReward, useListMyPartners,
  useReviewMember, useUpdateReward, type PartnerDashboard, type Redemption,
} from "@workspace/api-client-react";
import {
  Building2, CheckCircle, Copy, Download, Gift, Hourglass, Plus, Printer, Share2, UserCheck, XCircle,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Avatar } from "@/components/Avatar";
import { PartnerForm } from "@/components/PartnerForm";
import { PartnerPoster } from "@/components/PartnerPoster";
import { Sheet } from "@/components/Sheet";
import { EmptyState, ErrorState, PageBody, PageTitle, SignUpPrompt, SkeletonList } from "@/components/States";
import { useDemo } from "@/contexts/DemoContext";
import { toast } from "@/hooks/use-toast";

const fail = (title: string) => (err: Error) => toast({ title, description: err.message, variant: "destructive" });

function useRefreshPartners() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: getListMyPartnersQueryKey() });
}

function InviteCard({ partner }: { partner: PartnerDashboard["partner"] }) {
  const link = `${window.location.origin}${import.meta.env.BASE_URL}join/${partner.referralCode}`;
  const [qr, setQr] = useState("");

  useEffect(() => {
    let current = true;
    QRCode.toDataURL(link, { width: 1200, margin: 2, errorCorrectionLevel: "M", color: { dark: "#0f172a", light: "#ffffff" } })
      .then((url) => current && setQr(url))
      .catch(fail("Could not draw the QR code"));
    return () => { current = false; };
  }, [link]);

  const download = () => {
    const a = document.createElement("a");
    a.href = qr;
    a.download = `island-cleaner-${partner.referralCode}.png`;
    a.click();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast({ title: "Link copied" });
    } catch {
      toast({ title: "Could not copy", description: link, variant: "destructive" });
    }
  };
  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: "Island Cleaner", text: `Join ${partner.name} on Island Cleaner`, url: link });
    } catch {
      // The person closed the share sheet
    }
  };

  return (
    <Card className="p-5 bg-emerald-950 border-emerald-950 text-white">
      <h2 className="text-xl font-display font-black">Your invite code</h2>
      <p className="text-white/75 text-sm mt-1 mb-4">Place it where people wait: the counter, a table or the front door.</p>
      <div className="bg-white rounded-3xl p-3 max-w-[260px] mx-auto aspect-square">
        {qr && <img src={qr} alt={`QR code for ${link}`} className="w-full h-full" data-testid="img-qr" />}
      </div>
      <p className="text-center text-xs text-white/70 mt-3 mb-4 break-all">{link}</p>
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: "Print poster", icon: Printer, run: () => window.print() },
          { label: "Save PNG", icon: Download, run: download },
          { label: "Copy link", icon: Copy, run: copy },
          { label: "Share", icon: Share2, run: share },
        ].map((a) => (
          <button key={a.label} disabled={!qr} onClick={a.run} data-testid={`button-${a.label.toLowerCase().replace(" ", "-")}`}
            className="min-h-12 rounded-2xl bg-white/12 hover:bg-white/20 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50">
            <a.icon size={17} /> {a.label}
          </button>
        ))}
      </div>
      {qr && <PartnerPoster partner={partner} qr={qr} link={link} />}
    </Card>
  );
}

function RedeemCard({ partnerId }: { partnerId: number }) {
  const refresh = useRefreshPartners();
  const [code, setCode] = useState("");
  const [done, setDone] = useState<Redemption | null>(null);
  const { mutate, isPending } = useConfirmRedemption({
    mutation: {
      onSuccess: (r) => { setDone(r); setCode(""); refresh(); },
      onError: (err) => { setDone(null); fail("Do not hand over the reward")(err); },
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim().length >= 4) mutate({ partnerId, data: { code: code.trim() } });
  };
  return (
    <Card className="p-5">
      <h2 className="text-xl font-display font-black">A customer has a code</h2>
      <p className="text-muted-foreground text-sm mt-1 mb-4">Type it in to check it and mark it used.</p>
      <form onSubmit={submit} className="space-y-3">
        <Input
          aria-label="Customer code" data-testid="input-customer-code" value={code} maxLength={12}
          autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setDone(null); }}
          className="text-center text-2xl font-display font-black tracking-[0.3em] pl-[0.3em]"
        />
        <Button type="submit" className="w-full" isLoading={isPending} disabled={code.trim().length < 4} data-testid="button-confirm-code">Check and mark as used</Button>
      </form>
      {done && (
        <div role="status" className="mt-4 rounded-2xl bg-primary/10 border-2 border-primary/40 p-4 flex gap-3">
          <CheckCircle size={26} className="text-green-700 shrink-0" />
          <div><p className="font-bold leading-tight">Valid. Give them: {done.rewardTitle}</p><p className="text-sm text-muted-foreground mt-0.5">{done.code} is now used.</p></div>
        </div>
      )}
    </Card>
  );
}

function RewardsCard({ data }: { data: PartnerDashboard }) {
  const refreshPartners = useRefreshPartners();
  const queryClient = useQueryClient();
  const refresh = () => {
    refreshPartners();
    queryClient.invalidateQueries({ queryKey: getListRewardsQueryKey() });
  };
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [cost, setCost] = useState("500");

  const create = useCreateReward({
    mutation: {
      onSuccess: () => { refresh(); setOpen(false); setTitle(""); setDescription(""); toast({ title: "Reward is live" }); },
      onError: fail("Reward not saved"),
    },
  });
  const update = useUpdateReward({ mutation: { onSuccess: refresh, onError: fail("Reward not changed") } });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate({
      partnerId: data.partner.id,
      data: { title: title.trim(), description: description.trim() || undefined, pointsCost: Number(cost) },
    });
  };

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3 mb-2">
        <h2 className="text-xl font-display font-black">Your rewards</h2>
        <Button size="sm" onClick={() => setOpen(true)} className="gap-1.5" data-testid="button-add-reward"><Plus size={16} /> Add</Button>
      </div>
      {!data.rewards.length ? (
        <p className="text-muted-foreground text-sm py-3 flex gap-3"><Gift size={20} className="shrink-0" /> Nothing on offer yet. A discount or one of your products is a great opener.</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.rewards.map((r) => (
            <li key={r.id} className="py-3 flex items-center gap-3" data-testid={`row-reward-${r.id}`}>
              <div className={`flex-1 min-w-0 ${r.active ? "" : "opacity-55"}`}>
                <p className="font-bold leading-tight break-words">{r.title}</p>
                <p className="text-sm text-muted-foreground">{r.pointsCost.toLocaleString()} points, {r.active ? "on offer" : "paused"}</p>
              </div>
              <button
                role="switch" aria-checked={r.active} aria-label={`${r.title} on offer`} data-testid={`switch-reward-${r.id}`}
                disabled={update.isPending}
                onClick={() => update.mutate({ rewardId: r.id, data: { active: !r.active } })}
                className="w-14 h-11 flex items-center shrink-0 disabled:opacity-60"
              >
                <span className={`w-14 h-8 rounded-full p-1 transition-colors ${r.active ? "bg-primary" : "bg-slate-300"}`}>
                  <span className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${r.active ? "translate-x-6" : ""}`} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Add a reward" description="A report earns 25 points. A verified cleanup earns 100 to 600.">
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="reward-title">What do they get?</Label><Input id="reward-title" data-testid="input-reward-title" required minLength={2} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="15% off your next visit" /></div>
          <div><Label htmlFor="reward-cost">Points it costs</Label><Input id="reward-cost" data-testid="input-reward-cost" type="number" inputMode="numeric" required min={10} max={100000} step={1} value={cost} onChange={(e) => setCost(e.target.value)} /></div>
          <div><Label htmlFor="reward-description">Conditions (optional)</Label><Textarea id="reward-description" rows={2} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="One per visit, weekdays only" /></div>
          <Button type="submit" className="w-full" isLoading={create.isPending} data-testid="button-save-reward">Put it on offer</Button>
        </form>
      </Sheet>
    </Card>
  );
}

function MembersCard({ data }: { data: PartnerDashboard }) {
  const refresh = useRefreshPartners();
  const review = useReviewMember({ mutation: { onSuccess: refresh, onError: fail("Not saved") } });
  if (!data.pendingMembers.length) return null;
  return (
    <Card className="p-5 border-2 border-accent/50">
      <h2 className="text-xl font-display font-black flex items-center gap-2"><UserCheck size={22} className="text-amber-600" /> Waiting to join ({data.pendingMembers.length})</h2>
      <p className="text-muted-foreground text-sm mt-1 mb-2">Approve only people you know belong to {data.partner.name}.</p>
      <ul className="divide-y divide-border">
        {data.pendingMembers.map((m) => {
          const send = (approve: boolean) => review.mutate({ partnerId: data.partner.id, userId: m.userId, data: { approve } });
          const busy = review.isPending && review.variables?.userId === m.userId;
          return (
            <li key={m.userId} className="py-3 flex items-center gap-3" data-testid={`row-member-${m.userId}`}>
              <Avatar src={m.profileImageUrl} name={m.displayName} size={40} />
              <p className="font-bold flex-1 min-w-0 truncate">{m.displayName}</p>
              <Button size="sm" variant="outline" className="px-3" disabled={busy} onClick={() => send(false)}>Decline</Button>
              <Button size="sm" className="px-3" disabled={busy} onClick={() => send(true)}>Approve</Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Dashboard({ data }: { data: PartnerDashboard }) {
  const { partner } = data;
  if (partner.status === "pending") {
    return (
      <EmptyState icon={Hourglass} title="We are checking your request">
        We look at your website and contact email before activating {partner.name}. Your QR code and tools will appear on this page once it is approved.
      </EmptyState>
    );
  }
  if (partner.status === "rejected") {
    return (
      <EmptyState icon={XCircle} title="This request was not approved">
        We could not confirm {partner.name} from the details given. Send a new request with a website or social page that clearly shows who you are.
      </EmptyState>
    );
  }
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border rounded-3xl overflow-hidden border border-border">
        {([
          ["Joined with your code", data.referredCount],
          ["Members", data.memberCount],
          ["Points earned together", data.communityPoints],
          ["Rewards handed out", data.redemptionsUsed],
        ] as const).map(([label, value]) => (
          <div key={label} className="bg-card p-4 flex flex-col-reverse justify-end">
            <dt className="text-xs text-muted-foreground font-medium mt-1 leading-tight">{label}</dt>
            <dd className="text-3xl font-display font-black leading-none">{value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
      <MembersCard data={data} />
      <RedeemCard partnerId={partner.id} />
      <InviteCard partner={partner} />
      <RewardsCard data={data} />
    </div>
  );
}

export default function PartnerPage() {
  const { isDemoMode } = useDemo();
  const { data, isLoading, isError, error, refetch } = useListMyPartners({
    query: { enabled: !isDemoMode, queryKey: getListMyPartnersQueryKey() },
  });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);

  if (isDemoMode) {
    return (
      <PageBody>
        <PageTitle icon={Building2} title="My organisation" />
        <SignUpPrompt title="Set up your organisation" next="/partner">
          Create an account to register a business, school or organisation, get your QR code and offer rewards.
        </SignUpPrompt>
      </PageBody>
    );
  }
  if (isLoading) return <PageBody><PageTitle icon={Building2} title="My organisation" /><SkeletonList height="h-36" /></PageBody>;
  if (isError) return <PageBody><ErrorState message={error.message} onRetry={() => refetch()} /></PageBody>;

  const list = data ?? [];
  const selected = list.find((d) => d.partner.id === selectedId) ?? list.find((d) => d.partner.status === "approved") ?? list[0];

  if (!selected || adding) {
    return (
      <PageBody>
        <PageTitle icon={Building2} title={adding ? "Add an organisation" : "Register your organisation"}>
          For businesses, schools, environmental groups, trash collectors, recyclers and local government.
        </PageTitle>
        <PartnerForm onDone={(id) => { setSelectedId(id); setAdding(false); }} onCancel={adding ? () => setAdding(false) : undefined} />
      </PageBody>
    );
  }

  return (
    <PageBody>
      <PageTitle icon={Building2} title={selected.partner.name} />
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1 mb-4">
        {list.length > 1 && list.map((d) => (
          <button key={d.partner.id} aria-pressed={d === selected} data-testid={`button-org-${d.partner.id}`} onClick={() => setSelectedId(d.partner.id)}
            className={`min-h-11 px-4 rounded-full font-bold text-sm whitespace-nowrap border-2 ${d === selected ? "bg-foreground border-foreground text-white" : "bg-card border-border"}`}>
            {d.partner.name}{d.partner.status !== "approved" && ` (${d.partner.status})`}
          </button>
        ))}
        <button onClick={() => setAdding(true)} data-testid="button-add-org" className="min-h-11 px-4 rounded-full font-bold text-sm whitespace-nowrap border-2 border-dashed border-border flex items-center gap-1.5">
          <Plus size={16} /> Add {selected.partner.status === "rejected" ? "a new request" : "another"}
        </button>
      </div>
      <Dashboard key={selected.partner.id} data={selected} />
    </PageBody>
  );
}

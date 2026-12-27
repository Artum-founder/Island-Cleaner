import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getListMyPartnersQueryKey, useCreatePartner, type PartnerType } from "@workspace/api-client-react";
import { LocateFixed, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { CountrySelect } from "@/components/LocationPicker";
import { useAuth } from "@/contexts/AuthContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { toast } from "@/hooks/use-toast";
import { getPosition, type Coords } from "@/lib/geo";
import { PARTNER_TYPES, PARTNER_TYPE_LIST } from "@/lib/partners";

export function PartnerForm({ onDone, onCancel }: { onDone: (id: number) => void; onCancel?: () => void }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: profile } = useMyProfile();
  const [type, setType] = useState<PartnerType | null>(null);
  const [form, setForm] = useState({
    name: "", description: "", city: profile?.city ?? "", address: "", website: "", contactEmail: user?.email ?? "",
  });
  const [countryCode, setCountryCode] = useState(profile?.countryCode ?? "");
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);

  const field = (key: keyof typeof form) => ({
    id: `partner-${key}`,
    "data-testid": `input-${key}`,
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const { mutate, isPending } = useCreatePartner({
    mutation: {
      onSuccess: async (p) => {
        await queryClient.invalidateQueries({ queryKey: getListMyPartnersQueryKey() });
        toast({ title: "Request sent", description: "We check your website and contact email before activating it." });
        onDone(p.id);
      },
      onError: (err) => toast({ title: "Request not sent", description: err.message, variant: "destructive" }),
    },
  });

  const locate = async () => {
    setLocating(true);
    try {
      setCoords(await getPosition());
    } catch (err) {
      toast({ title: "No location", description: (err as Error).message, variant: "destructive" });
    } finally {
      setLocating(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!type || !countryCode) {
      toast({ title: !type ? "Choose what kind of organisation it is" : "Choose a country", variant: "destructive" });
      return;
    }
    mutate({
      data: {
        name: form.name.trim(),
        type,
        description: form.description.trim() || undefined,
        countryCode,
        city: form.city.trim(),
        address: form.address.trim() || undefined,
        website: form.website.trim(),
        contactEmail: form.contactEmail.trim(),
        latitude: coords?.lat,
        longitude: coords?.lng,
      },
    });
  };

  return (
    <Card className="p-5">
      <div className="flex gap-3 rounded-2xl bg-secondary/10 p-4 mb-6 text-sm leading-relaxed">
        <ShieldCheck size={22} className="text-sky-700 shrink-0" />
        <p>We review every request by hand. Once it is approved you get your QR code, poster and rewards tools here.</p>
      </div>
      <form onSubmit={submit} className="space-y-5">
        <fieldset>
          <legend className="text-sm font-bold text-foreground/80 mb-2 ml-1">What kind of organisation?</legend>
          <div className="grid grid-cols-2 gap-2">
            {PARTNER_TYPE_LIST.map((t) => {
              const { icon: Icon, label } = PARTNER_TYPES[t];
              return (
                <button key={t} type="button" aria-pressed={type === t} data-testid={`option-type-${t}`} onClick={() => setType(t)}
                  className={`min-h-14 px-3 py-2 rounded-2xl border-2 text-left text-sm font-bold leading-tight flex items-center gap-2.5 ${type === t ? "border-primary bg-primary/10" : "border-border"}`}>
                  <Icon size={20} className={`shrink-0 ${type === t ? "text-green-700" : "text-muted-foreground"}`} />
                  <span className="min-w-0 break-words hyphens-auto" lang="en">{label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <div><Label htmlFor="partner-name">Name</Label><Input {...field("name")} required minLength={2} maxLength={100} autoComplete="organization" /></div>
        <div>
          <Label htmlFor="partner-website">Website or social page</Label>
          <Input {...field("website")} required minLength={4} maxLength={300} inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="instagram.com/yourpage" />
          <p className="text-xs text-muted-foreground mt-1.5 ml-1">We use this to check that the organisation is real.</p>
        </div>
        <div>
          <Label htmlFor="partner-contactEmail">Contact email</Label>
          <Input {...field("contactEmail")} type="email" required minLength={5} maxLength={200} autoComplete="email" />
          <p className="text-xs text-muted-foreground mt-1.5 ml-1">Only the Island Cleaner team sees it.</p>
        </div>
        <div><Label>Country</Label><CountrySelect value={countryCode} onChange={setCountryCode} /></div>
        <div><Label htmlFor="partner-city">City</Label><Input {...field("city")} required maxLength={100} autoComplete="address-level2" /></div>
        <div><Label htmlFor="partner-address">Street address (optional)</Label><Input {...field("address")} maxLength={200} autoComplete="street-address" /></div>
        <div>
          <Label>Pin on the map (optional)</Label>
          <Button type="button" variant="outline" className="w-full px-3 gap-2" isLoading={locating} onClick={locate} data-testid="button-use-location">
            {!locating && <LocateFixed size={18} />} {coords ? "Update my location" : "Use my current location"}
          </Button>
          <p className="text-xs text-muted-foreground mt-1.5 ml-1">
            {coords ? (
              <>Pinned at {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}. <button type="button" className="underline font-bold min-h-11" onClick={() => setCoords(null)}>Remove</button></>
            ) : "Do this while you are at the address, so people can find you."}
          </p>
        </div>
        <div><Label htmlFor="partner-description">About you (optional)</Label><Textarea {...field("description")} rows={3} maxLength={600} /></div>
        <Button type="submit" className="w-full" isLoading={isPending} data-testid="button-submit-partner">Send request</Button>
        {onCancel && <Button type="button" variant="ghost" className="w-full" onClick={onCancel}>Cancel</Button>}
      </form>
    </Card>
  );
}

import { Link } from "wouter";
import { Building2, HandHeart, MapPin, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";

const HOW = [
  { icon: MapPin, title: "Report", text: "Photograph the trash, drop a pin and say how bad it is. Everyone can see it straight away." },
  { icon: Sparkles, title: "Clean", text: "Choose a spot on the map, clean it and take an after photo as proof." },
  { icon: ShieldCheck, title: "Verify", text: "Three other people compare the photos. If they agree, the spot turns green and the cleaner is paid in XP." },
  { icon: Trophy, title: "Earn", text: "XP raises your level and your place in the rankings. The same amount lands in your points, which you can spend with local partners." },
];

export default function AboutPage() {
  return (
    <div className="h-full overflow-y-auto overflow-x-hidden overscroll-contain">
      <article className="max-w-3xl mx-auto px-5 pt-10 pb-14 md:pt-16">
        <h1 className="text-[2.6rem] md:text-6xl font-display font-black leading-[1.03]">It started with one island.</h1>
        <div className="text-lg leading-relaxed mt-6 space-y-4 text-foreground/85">
          <p>
            Island Cleaner was born in Mauritius under the name Clean Mauritius. Beaches, roadsides and trails were collecting bottles and wrappers, and plenty of people wanted to help but did not know where to begin.
          </p>
          <p>
            A shared map gave them a place to start. Litter looks much the same on every coast, so that map now covers the whole world. Wherever you are, you can report a spot, clean one and find others doing it too.
          </p>
        </div>

        <img src={`${import.meta.env.BASE_URL}images/hero-bg.webp`} alt="Illustration of a green island with a lagoon" className="w-full aspect-[16/10] object-cover rounded-[2rem] my-10" />

        <h2 className="text-3xl font-display font-black mb-5">How it works</h2>
        <ol className="space-y-5">
          {HOW.map((h) => (
            <li key={h.title} className="flex gap-4">
              <span className="w-12 h-12 rounded-2xl bg-primary/10 text-green-700 flex items-center justify-center shrink-0"><h.icon size={24} /></span>
              <div><h3 className="font-extrabold text-lg">{h.title}</h3><p className="text-muted-foreground leading-relaxed">{h.text}</p></div>
            </li>
          ))}
        </ol>

        <div className="my-12 border-l-4 border-accent pl-5">
          <h2 className="text-2xl font-display font-black flex items-center gap-2.5"><HandHeart size={26} className="text-amber-600" /> Clean safely</h2>
          <p className="text-muted-foreground mt-2 leading-relaxed">
            Wear gloves and closed shoes, stay away from traffic and strong waves, and leave needles, chemicals and anything too heavy to the professionals. Report those so they can be collected.
          </p>
        </div>

        <div className="rounded-3xl bg-secondary/10 p-6">
          <Building2 size={28} className="text-sky-700 mb-3" />
          <h2 className="text-2xl font-display font-black">Work with us</h2>
          <p className="text-muted-foreground mt-2 mb-5 leading-relaxed">
            Schools, businesses, collectors, recyclers and councils can register an organisation, get a QR code and offer rewards.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Link href="/environment" className={buttonClass("secondary")}>For organisations</Link>
            <Link href="/partner" className={buttonClass("outline")}>Register yours</Link>
          </div>
        </div>
      </article>
    </div>
  );
}

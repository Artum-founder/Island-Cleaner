import { Link } from "wouter";
import { Bug, Code2, Github, Lightbulb, Sparkles, type LucideIcon } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";

const REPOSITORY = "https://github.com/Artum-founder/Island-Cleaner";

const WAYS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Sparkles, title: "Use it and clean", text: "Report a spot, clean one, confirm someone else's work. No coding needed." },
  { icon: Bug, title: "Tell us what is broken", text: "Try it on your phone and write down what did not work." },
  { icon: Lightbulb, title: "Bring an idea", text: "Say what would help your street, school or beach." },
  { icon: Code2, title: "Build with us", text: "Fix something or add something, alone or with an AI agent." },
];

const STEPS = [
  "Open the project on GitHub and read the front page.",
  "Pick something from the roadmap, or bring your own idea.",
  "Make your own branch or copy and build it.",
  "Send it back as a pull request. Experiments are welcome too.",
];

export default function BuildPage() {
  return (
    <div className="h-full overflow-y-auto overflow-x-hidden overscroll-contain">
      <article className="max-w-3xl mx-auto px-5 pt-10 pb-14 md:pt-16">
        <p className="inline-block rounded-full bg-amber-100 text-amber-900 text-sm font-bold px-3.5 py-1.5 mb-4">Under development</p>
        <h1 className="text-[2.4rem] md:text-6xl font-display font-black leading-[1.03]">A better world, one step at a time.</h1>
        <div className="text-lg leading-relaxed mt-6 space-y-4 text-foreground/85">
          <p>We want to build a better world, and picking up what is lying around is a good place to start.</p>
          <p>Island Cleaner is a non-profit project. We make it because we can and because we want to. Anyone who wants to join in is welcome.</p>
          <p>It is not finished. Some things still need work, and that is where you come in.</p>
        </div>

        <h2 className="text-3xl font-display font-black mt-12 mb-5">Ways to help</h2>
        <ul className="space-y-5">
          {WAYS.map((w) => (
            <li key={w.title} className="flex gap-4">
              <span className="w-12 h-12 rounded-2xl bg-primary/10 text-green-700 flex items-center justify-center shrink-0"><w.icon size={24} /></span>
              <div><h3 className="font-extrabold text-lg">{w.title}</h3><p className="text-muted-foreground leading-relaxed">{w.text}</p></div>
            </li>
          ))}
        </ul>

        <div className="mt-12 rounded-3xl bg-emerald-950 text-white p-6">
          <h2 className="text-2xl font-display font-black mb-4">Help build the app</h2>
          <ol className="list-decimal pl-5 space-y-2 text-white/85 leading-relaxed">
            {STEPS.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <a href={REPOSITORY} target="_blank" rel="noopener noreferrer" data-testid="link-github" className={buttonClass("primary", "lg", "w-full gap-2 mt-6")}>
            <Github size={20} /> Open on GitHub
          </a>
          <p className="text-sm text-white/70 mt-3">Run your own version if you like, even to earn money. The licence (AGPL) asks that you share your code. To say hello first, open an idea on GitHub.</p>
        </div>

        <Link href="/map" className={buttonClass("outline", "md", "w-full mt-6")}>See the trash map</Link>
      </article>
    </div>
  );
}

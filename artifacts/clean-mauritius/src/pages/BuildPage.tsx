import { Link } from "wouter";
import { Bug, Code2, Github, Lightbulb, Sparkles, type LucideIcon } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { NEW_IDEA, REPOSITORY } from "@/lib/repository";

const WAYS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Sparkles, title: "Use it and clean", text: "Report a spot, clean one, confirm someone else's work. No coding needed." },
  { icon: Bug, title: "Tell us what is broken", text: "Try it on your phone and write down what did not work." },
  { icon: Lightbulb, title: "Bring an idea", text: "Say what would help your street, school or beach." },
  { icon: Code2, title: "Build with us", text: "Fix something or add something, alone or with an AI agent." },
];

const STEPS = [
  { title: "Get your own copy", text: "Open the project on GitHub and press Fork. You need a free GitHub account." },
  { title: "Run it", text: "Follow the guide. The demo needs no database." },
  { title: "Build your feature", text: "Make a new branch. Pick something from the roadmap or invent your own, alone or with an AI agent." },
  { title: "Share it", text: "Open a pull request to send it back, and we look at it together. Experiments are welcome." },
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
          <h2 className="text-2xl font-display font-black mb-4">Build your own feature</h2>
          <ol className="list-decimal pl-5 space-y-2 text-white/85 leading-relaxed">
            {STEPS.map((step) => <li key={step.title}><strong className="text-white">{step.title}.</strong> {step.text}</li>)}
          </ol>
          <a href={REPOSITORY} target="_blank" rel="noopener noreferrer" data-testid="link-github" className={buttonClass("primary", "lg", "w-full gap-2 mt-6")}>
            <Github size={20} /> Open on GitHub
          </a>
          <a href={`${REPOSITORY}/blob/master/docs/RUN-LOCALLY.md`} target="_blank" rel="noopener noreferrer" data-testid="link-run-guide" className={buttonClass("outline", "md", "w-full mt-2.5 bg-white/15 border-white/35 text-white hover:bg-white/25")}>
            Read the run guide
          </a>
          <p className="text-sm text-white/70 mt-3">Run your own version if you like, even to earn money. The licence (AGPL) asks that you share your code.</p>
        </div>

        <h2 className="text-3xl font-display font-black mt-12 mb-3">Co-create for the fun of it</h2>
        <p className="text-muted-foreground leading-relaxed">No plan needed. Say hello, tell us what you would enjoy making, and we take it from there.</p>
        <a href={NEW_IDEA} target="_blank" rel="noopener noreferrer" data-testid="link-new-idea" className={buttonClass("primary", "md", "w-full mt-4")}>Say hello on GitHub</a>

        <Link href="/map" className={buttonClass("outline", "md", "w-full mt-6")}>See the trash map</Link>
      </article>
    </div>
  );
}

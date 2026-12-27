import { useDemo } from "@/contexts/DemoContext";
import { useAuth } from "@/contexts/AuthContext";
import { PLACES } from "@/demo/data";

export function DemoBanner() {
  const { place, enterDemoMode } = useDemo();
  const { login } = useAuth();
  if (!place) return null;

  return (
    <div className="bg-amber-100 text-amber-950 px-3 py-1 flex items-center gap-2 text-sm font-bold z-[500] relative">
      <span className="shrink-0">Demo</span>
      <div className="flex bg-amber-200/70 rounded-full p-0.5" role="group" aria-label="Demo location">
        {Object.values(PLACES).map((p) => (
          <button key={p.id} aria-pressed={place === p.id} data-testid={`demo-place-${p.id}`} onClick={() => enterDemoMode(p.id)}
            className={`min-h-10 px-3 rounded-full text-xs ${place === p.id ? "bg-white shadow-sm" : ""}`}>
            {p.name}
          </button>
        ))}
      </div>
      <button onClick={login} className="ml-auto min-h-11 text-xs underline shrink-0">Sign up free</button>
    </div>
  );
}

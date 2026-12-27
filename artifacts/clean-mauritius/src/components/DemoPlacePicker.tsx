import { ChevronRight, MapPin } from "lucide-react";
import { Sheet } from "@/components/Sheet";
import { useDemo } from "@/contexts/DemoContext";
import { PLACES } from "@/demo/data";

export function DemoPlacePicker({ open, onClose, onPicked }: { open: boolean; onClose: () => void; onPicked: () => void }) {
  const { enterDemoMode } = useDemo();
  return (
    <Sheet open={open} onClose={onClose} title="Where do you want to try it?" description="Example spots, businesses and teams. Nothing is saved.">
      <div className="space-y-2.5">
        {Object.values(PLACES).map((p) => (
          <button key={p.id} data-testid={`pick-${p.id}`} onClick={() => { enterDemoMode(p.id); onPicked(); }}
            className="w-full min-h-16 rounded-2xl border-2 border-border p-4 flex items-center gap-3 text-left active:bg-muted">
            <MapPin className="text-primary shrink-0" />
            <span className="flex-1">
              <span className="block font-display font-extrabold text-lg leading-tight text-foreground">{p.name}</span>
              <span className="block text-sm text-muted-foreground">{p.areas.map((a) => a.name).join(", ")}</span>
            </span>
            <ChevronRight size={20} className="text-muted-foreground" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}

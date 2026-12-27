import { useState } from "react";
import { expandMapLink } from "@workspace/api-client-react";
import { findLink, readCoordinates, type LatLng } from "@/lib/map-links";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ChevronDown, Link2 } from "lucide-react";

const NO_POINT = "We could not read a location from that. Tap the map on the trash spot instead, or try sharing the pin again.";

const GUIDES = [
  { app: "Google Maps", steps: ["Press and hold on the trash spot until a red pin drops.", "Tap Share, then Copy.", "Come back here and paste."] },
  { app: "Apple Maps", steps: ["Press and hold on the trash spot until a pin drops.", "Tap Share, then Copy.", "Come back here and paste."] },
];

/** Lets people whose phone gives a rough or no location paste it from their maps app instead. */
export function LocationPaste({ open, onToggle, onFound, near }: {
  open: boolean; onToggle: () => void; onFound: (at: LatLng) => void; near: LatLng | null;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const use = async (value: string) => {
    if (!value.trim() || busy) return;
    setMessage(null);
    let at = readCoordinates(value, near);
    const link = findLink(value);
    if (!at && link) {
      setBusy(true);
      try {
        at = readCoordinates((await expandMapLink({ url: link })).url, near);
      } catch {
        setMessage({ ok: false, text: "That link did not open. Check it is from Google Maps or Apple Maps and try again." });
        return;
      } finally {
        setBusy(false);
      }
    }
    if (!at) {
      setMessage({ ok: false, text: link ? NO_POINT : "Paste a link from Google Maps or Apple Maps." });
      return;
    }
    onFound(at);
    setText("");
    setMessage({ ok: true, text: at.approximate ? "Pin is close, but may not be exact. Drag it onto the trash." : "Pin moved. Check it is on the right place." });
  };

  return (
    <div className="rounded-2xl border-2 border-border">
      <button type="button" aria-expanded={open} onClick={onToggle} data-testid="button-paste-location"
        className="w-full min-h-12 px-4 flex items-center gap-2 text-sm font-bold text-left">
        <Link2 size={16} className="shrink-0 text-sky-700" />
        <span className="flex-1">Pin wrong? Paste a maps link</span>
        <ChevronDown size={16} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3">
          {GUIDES.map((guide) => (
            <div key={guide.app}>
              <p className="text-sm font-bold">{guide.app}</p>
              <ol className="list-decimal pl-5 text-sm text-muted-foreground">
                {guide.steps.map((step) => <li key={step}>{step}</li>)}
              </ol>
            </div>
          ))}
          <div className="flex gap-2">
            <div className="flex-1 min-w-0">
              <Input aria-label="Maps link" data-testid="input-map-link" placeholder="Paste here" value={text}
                autoCapitalize="off" autoCorrect="off"
                onChange={(e) => setText(e.target.value)}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData("text");
                  e.preventDefault();
                  setText(pasted);
                  void use(pasted);
                }}
                // Enter would otherwise send the whole report.
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void use(text); } }} />
            </div>
            <Button type="button" onClick={() => use(text)} isLoading={busy} disabled={!text.trim()} data-testid="button-use-link">Use</Button>
          </div>
          {message && (
            <p role="status" className={`text-sm font-medium ${message.ok ? "text-green-700" : "text-destructive"}`}>{message.text}</p>
          )}
        </div>
      )}
    </div>
  );
}

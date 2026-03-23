import React, { useState } from "react";
import { useDemo } from "@/contexts/DemoContext";
import { AlertTriangle, X, UserPlus } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";

export function DemoBanner() {
  const { isDemoMode, exitDemoMode } = useDemo();
  const { login } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  if (!isDemoMode || dismissed) return null;

  const handleRegister = () => {
    exitDemoMode();
    login();
  };

  return (
    <div className="bg-amber-500 text-white px-4 py-2.5 flex items-center justify-between gap-3 text-sm font-semibold shadow-md z-[500] relative">
      <div className="flex items-center gap-2 min-w-0">
        <AlertTriangle size={16} className="shrink-0" />
        <span className="truncate">
          Demo mode — progress is temporary and not saved between sessions.
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={handleRegister}
          className="flex items-center gap-1.5 bg-white text-amber-700 px-3 py-1 rounded-full text-xs font-bold hover:bg-amber-50 transition-colors whitespace-nowrap"
        >
          <UserPlus size={12} /> Save Progress
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="text-white/80 hover:text-white transition-colors"
          aria-label="Dismiss"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

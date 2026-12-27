import React, { useState } from "react";
import { useDemo } from "@/contexts/DemoContext";
import { AlertTriangle, X, UserPlus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export function DemoBanner() {
  const { isDemoMode } = useDemo();
  const { login } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  if (!isDemoMode || dismissed) return null;

  return (
    <div className="bg-amber-600 text-white pl-4 pr-1 py-1 flex items-center justify-between gap-3 text-sm font-semibold shadow-md z-[500] relative">
      <div className="flex items-center gap-2 min-w-0">
        <AlertTriangle size={16} className="shrink-0" />
        <span className="truncate">
          Demo: nothing is saved
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={login}
          className="flex items-center gap-1.5 bg-white text-amber-700 px-3 min-h-11 my-0.5 rounded-full text-xs font-bold hover:bg-amber-50 transition-colors whitespace-nowrap"
        >
          <UserPlus size={12} /> Sign up free
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="w-11 h-11 flex items-center justify-center text-white/80 hover:text-white transition-colors"
          aria-label="Dismiss"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

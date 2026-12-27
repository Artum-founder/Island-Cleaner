import { useState } from "react";
import { getImageUrl } from "@/lib/utils";

export function Avatar({ src, name, size = 40 }: { src?: string | null; name?: string | null; size?: number }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!src || broken === src) {
    return (
      <div
        aria-hidden
        style={{ width: size, height: size, fontSize: size * 0.38 }}
        className="rounded-full bg-gradient-to-br from-primary to-green-600 flex items-center justify-center text-white font-black shrink-0 border-2 border-white shadow-sm"
      >
        {(name ?? "?").slice(0, 2).toUpperCase()}
      </div>
    );
  }
  return (
    <img
      src={getImageUrl(src)}
      alt=""
      onError={() => setBroken(src)}
      style={{ width: size, height: size }}
      className="rounded-full object-cover border-2 border-white shadow-sm shrink-0"
    />
  );
}

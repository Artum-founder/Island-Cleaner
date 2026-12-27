import React from "react";
import { Flame, Leaf, Sparkles, Zap } from "lucide-react";
import { getImageUrl } from "@/lib/utils";

const HASHTAGS = "#IslandCleaner #LeaveItBetter";

interface Props {
  displayName: string;
  username: string;
  profileImageUrl?: string | null;
  level: number;
  xp: number;
  totalCleanups: number;
  streakDays: number;
  levelTitle: string;
}

function getLevelColor(level: number): [string, string] {
  if (level < 3) return ["#6b7280", "#9ca3af"];
  if (level < 6) return ["#0891b2", "#22d3ee"];
  if (level < 10) return ["#16a34a", "#4ade80"];
  if (level < 20) return ["#7c3aed", "#a78bfa"];
  return ["#d97706", "#fbbf24"];
}

export const ProfileShareCard = React.forwardRef<HTMLDivElement, Props>(
  ({ displayName, username, profileImageUrl, level, xp, totalCleanups, streakDays, levelTitle }, ref) => {
    const [colA, colB] = getLevelColor(level);
    const avatarSrc = getImageUrl(profileImageUrl);

    return (
      <div
        ref={ref}
        style={{
          width: 400,
          height: 400,
          fontFamily: "'Outfit', 'DM Sans', sans-serif",
          background: `linear-gradient(155deg, #071a0e 0%, #0f2a17 50%, #0a1f12 100%)`,
          borderRadius: 20,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          position: "relative",
        }}
      >
        {/* Decorative circles */}
        <div
          style={{
            position: "absolute",
            top: -60,
            right: -60,
            width: 220,
            height: 220,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${colB}22 0%, transparent 70%)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -40,
            left: -40,
            width: 160,
            height: 160,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(34,197,94,0.1) 0%, transparent 70%)",
          }}
        />

        {/* Main content */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "28px 28px 16px",
            position: "relative",
            zIndex: 1,
          }}
        >
          {/* Avatar + level ring */}
          <div style={{ position: "relative", marginBottom: 16 }}>
            <div
              style={{
                width: 90,
                height: 90,
                borderRadius: "50%",
                background: `linear-gradient(135deg, ${colA}, ${colB})`,
                padding: 3,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <img
                src={avatarSrc}
                alt={displayName}
                crossOrigin="anonymous"
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: "50%",
                  objectFit: "cover",
                  background: "#1f2d22",
                  display: "block",
                }}
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
            {/* Level badge */}
            <div
              style={{
                position: "absolute",
                bottom: -6,
                right: -6,
                background: `linear-gradient(135deg, ${colA}, ${colB})`,
                borderRadius: 100,
                padding: "3px 8px",
                fontSize: 11,
                fontWeight: 900,
                color: "#fff",
                boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
                whiteSpace: "nowrap",
              }}
            >
              Lv.{level}
            </div>
          </div>

          {/* Name */}
          <p style={{ color: "#f0fdf4", fontSize: 22, fontWeight: 900, margin: 0, textAlign: "center" }}>
            {displayName}
          </p>
          <p style={{ color: "#86efac", fontSize: 12, fontWeight: 500, margin: "3px 0 4px", opacity: 0.8 }}>
            @{username}
          </p>
          <p
            style={{
              color: colB,
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              margin: "0 0 20px",
            }}
          >
            {levelTitle}
          </p>

          {/* Stats grid */}
          <div style={{ display: "flex", gap: 10, width: "100%" }}>
            {[
              { label: "XP", value: xp.toLocaleString(), icon: <Zap size={18} color="#fbbf24" /> },
              { label: "Cleanups", value: String(totalCleanups), icon: <Sparkles size={18} color="#4ade80" /> },
              { label: "Day Streak", value: String(streakDays), icon: <Flame size={18} color="#fb923c" /> },
            ].map(({ label, value, icon }) => (
              <div
                key={label}
                style={{
                  flex: 1,
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 14,
                  padding: "12px 8px",
                  textAlign: "center",
                }}
              >
                <div style={{ display: "flex", justifyContent: "center", margin: "0 0 4px" }}>{icon}</div>
                <p style={{ color: "#fff", fontSize: 18, fontWeight: 900, margin: 0 }}>{value}</p>
                <p style={{ color: "#6b7280", fontSize: 10, fontWeight: 700, margin: "2px 0 0", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            background: "rgba(0,0,0,0.3)",
            padding: "10px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <div
              style={{
                width: 22,
                height: 22,
                background: "linear-gradient(135deg, #16a34a, #4ade80)",
                borderRadius: 6,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
              }}
            >
              <Leaf size={14} color="#fff" />
            </div>
            <span style={{ color: "#4ade80", fontSize: 12, fontWeight: 800 }}>Island Cleaner</span>
          </div>
          <span style={{ color: "#4b5563", fontSize: 10, fontWeight: 600 }}>{HASHTAGS}</span>
        </div>
      </div>
    );
  }
);

ProfileShareCard.displayName = "ProfileShareCard";

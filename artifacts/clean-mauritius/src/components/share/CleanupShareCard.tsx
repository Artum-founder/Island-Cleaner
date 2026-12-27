import React from "react";
import { CheckCircle, Hourglass, Leaf } from "lucide-react";

const HASHTAGS = "#IslandCleaner #LeaveItBetter";

interface Props {
  beforeUrl: string;
  afterUrl: string;
  title: string;
  location: string;
  xp: number;
  severity: string;
  verified?: boolean;
}

const SEV_COLOR: Record<string, string> = {
  high: "#ef4444",
  medium: "#f97316",
  low: "#22c55e",
};

export const CleanupShareCard = React.forwardRef<HTMLDivElement, Props>(
  ({ beforeUrl, afterUrl, title, location, xp, severity, verified = false }, ref) => {
    const sevColor = SEV_COLOR[severity] ?? "#22c55e";

    return (
      <div
        ref={ref}
        style={{
          width: 400,
          height: 480,
          fontFamily: "'Outfit', 'DM Sans', sans-serif",
          background: "#0f1a12",
          borderRadius: 20,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          position: "relative",
        }}
      >
        {/* ── Photos: before / after ── */}
        <div style={{ display: "flex", height: 248, flexShrink: 0, position: "relative" }}>
          {/* BEFORE */}
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            <img
              src={beforeUrl}
              alt="Before"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              crossOrigin="anonymous"
            />
            <div
              style={{
                position: "absolute", inset: 0,
                background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.1) 60%)",
              }}
            />
            <span
              style={{
                position: "absolute", bottom: 10, left: 10,
                background: "rgba(0,0,0,0.65)",
                backdropFilter: "blur(6px)",
                color: "#fff",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.14em",
                padding: "4px 10px",
                borderRadius: 100,
                textTransform: "uppercase",
              }}
            >
              BEFORE
            </span>
          </div>

          {/* Divider arrow */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 10,
              width: 36,
              height: 36,
              background: "#16a34a",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 12px rgba(0,0,0,0.5)",
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>

          {/* AFTER */}
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            <img
              src={afterUrl}
              alt="After"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              crossOrigin="anonymous"
            />
            <div
              style={{
                position: "absolute", inset: 0,
                background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.1) 60%)",
              }}
            />
            <span
              style={{
                position: "absolute", bottom: 10, right: 10,
                background: "rgba(22,163,74,0.85)",
                color: "#fff",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.14em",
                padding: "4px 10px",
                borderRadius: 100,
                textTransform: "uppercase",
              }}
            >
              AFTER
            </span>
          </div>
        </div>

        {/* ── Body ── */}
        <div
          style={{
            flex: 1,
            background: "linear-gradient(160deg, #14271a 0%, #0f1a12 100%)",
            padding: "18px 20px 0",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {/* Title + severity */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
            <div style={{ flex: 1 }}>
              <p style={{ color: "#fff", fontSize: 18, fontWeight: 800, margin: 0, lineHeight: 1.25 }}>
                {title || "Trash Spot Cleaned"}
              </p>
              <p style={{ color: "#86efac", fontSize: 12, fontWeight: 500, margin: "4px 0 0" }}>
                {location}
              </p>
            </div>
            <div
              style={{
                background: sevColor + "22",
                border: `1.5px solid ${sevColor}66`,
                color: sevColor,
                fontSize: 10,
                fontWeight: 800,
                padding: "4px 10px",
                borderRadius: 100,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                flexShrink: 0,
                marginTop: 2,
              }}
            >
              {severity}
            </div>
          </div>

          {/* Stats row */}
          <div style={{ display: "flex", gap: 10 }}>
            {/* XP */}
            <div
              style={{
                background: "rgba(34,197,94,0.15)",
                border: "1px solid rgba(34,197,94,0.3)",
                borderRadius: 12,
                padding: "10px 16px",
                flex: 1,
                textAlign: "center",
              }}
            >
              <p style={{ color: "#4ade80", fontSize: 22, fontWeight: 900, margin: 0 }}>+{xp}</p>
              <p style={{ color: "#86efac", fontSize: 10, fontWeight: 700, margin: "2px 0 0", letterSpacing: "0.1em" }}>{verified ? "XP EARNED" : "XP ONCE VERIFIED"}</p>
            </div>
            {/* Status */}
            <div
              style={{
                background: verified ? "rgba(34,197,94,0.15)" : "rgba(251,191,36,0.12)",
                border: `1px solid ${verified ? "rgba(34,197,94,0.3)" : "rgba(251,191,36,0.25)"}`,
                borderRadius: 12,
                padding: "10px 14px",
                flex: 1.4,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 3,
              }}
            >
              {verified ? <CheckCircle size={18} color="#4ade80" /> : <Hourglass size={18} color="#fbbf24" />}
              <p
                style={{
                  color: verified ? "#4ade80" : "#fbbf24",
                  fontSize: 10,
                  fontWeight: 800,
                  margin: 0,
                  letterSpacing: "0.07em",
                  textAlign: "center",
                  lineHeight: 1.3,
                }}
              >
                {verified ? "VERIFIED BY COMMUNITY" : "PENDING VERIFICATION"}
              </p>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div
          style={{
            background: "#0a1209",
            padding: "10px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          {/* Branding */}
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
            <span style={{ color: "#4ade80", fontSize: 12, fontWeight: 800, letterSpacing: "0.04em" }}>
              Island Cleaner
            </span>
          </div>
          {/* Hashtags */}
          <span style={{ color: "#6b7280", fontSize: 10, fontWeight: 600 }}>{HASHTAGS}</span>
        </div>
      </div>
    );
  }
);

CleanupShareCard.displayName = "CleanupShareCard";

import { createPortal } from "react-dom";
import type { Partner } from "@workspace/api-client-react";

/** Only visible when printing; see the .print-root rules in index.css. */
export function PartnerPoster({ partner, qr, link }: { partner: Partner; qr: string; link: string }) {
  return createPortal(
    <div className="print-root" aria-hidden>
      <div style={{ width: "210mm", height: "296mm", padding: "16mm", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", fontFamily: "'Outfit', sans-serif", color: "#0f172a", background: "#e9f9ef", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "4mm" }}>
          <img src={`${import.meta.env.BASE_URL}images/logo-mark.webp`} alt="" style={{ width: "18mm", height: "18mm", borderRadius: "4mm" }} />
          <span style={{ fontSize: "9mm", fontWeight: 800, color: "#15803d" }}>Island Cleaner</span>
        </div>
        <p style={{ fontSize: "20mm", lineHeight: 1.02, fontWeight: 900, letterSpacing: "-0.02em", margin: "11mm 0 9mm" }}>
          Scan, clean up,<br />earn rewards
        </p>
        <div style={{ background: "white", padding: "6mm", borderRadius: "10mm", border: "1.2mm solid #15803d" }}>
          <img src={qr} alt="" style={{ width: "108mm", height: "108mm", display: "block" }} />
        </div>
        <p style={{ fontSize: "10mm", lineHeight: 1.15, fontWeight: 800, margin: "10mm 0 2mm", maxWidth: "170mm" }}>{partner.name}</p>
        <p style={{ fontSize: "4.6mm", margin: 0, color: "#475569" }}>Point your phone camera at the code. Free to join.</p>
        <p style={{ fontSize: "3.6mm", marginTop: "auto", color: "#475569", wordBreak: "break-all" }}>{link}</p>
      </div>
    </div>,
    document.body,
  );
}

import L from "leaflet";

// A little rubbish-bag character. Its face shows how urgent the spot is.
const FACES = {
  high: '<circle cx="16" cy="19" r="1.7"/><circle cx="24" cy="19" r="1.7"/><ellipse cx="20" cy="24" rx="2" ry="2.4"/>',
  medium: '<circle cx="16" cy="20" r="1.6"/><circle cx="24" cy="20" r="1.6"/><path d="M17 24.5h6" fill="none" stroke="#334155" stroke-width="1.6" stroke-linecap="round"/>',
  low: '<circle cx="16" cy="20" r="1.6"/><circle cx="24" cy="20" r="1.6"/><path d="M17 23.5q3 3 6 0" fill="none" stroke="#334155" stroke-width="1.6" stroke-linecap="round"/>',
  cleaned: '<path d="M13.8 20q2-2.6 4.2 0M22 20q2-2.6 4.2 0M16.5 23q3.5 4 7 0" fill="none" stroke="#334155" stroke-width="1.6" stroke-linecap="round"/>',
};
const COLORS = { high: "#fb7185", medium: "#fbbf24", low: "#4ade80", cleaned: "#2dd4bf" };

export function spotIcon(severity: "low" | "medium" | "high", status: string) {
  const mood = status === "cleaned" ? "cleaned" : severity;
  const sparkle = mood === "cleaned" ? '<path d="M34 2l1.6 4.4L40 8l-4.4 1.6L34 14l-1.6-4.4L28 8l4.4-1.6z" fill="#fde047" stroke="white" stroke-width="1"/>' : "";
  return L.divIcon({
    className: "bg-transparent border-0",
    html: `<svg class="cute-pin ${mood === "high" ? "cute-pin-bob" : ""}" width="42" height="50" viewBox="0 0 40 48">
      <path d="M20 46c-3-6-17-11-17-26a17 17 0 0 1 34 0c0 15-14 20-17 26z" fill="${COLORS[mood]}" stroke="white" stroke-width="3" stroke-linejoin="round"/>
      <path d="M16 9l4 4 4-4-1.5 5c6 2 8.5 7 8.5 11 0 5-4 7-11 7s-11-2-11-7c0-4 2.5-9 8.5-11z" fill="white"/>
      <g fill="#334155">${FACES[mood]}</g>${sparkle}
    </svg>`,
    iconSize: [42, 50],
    iconAnchor: [21, 48],
    popupAnchor: [0, -44],
  });
}

export const areaIcon = (name: string, open: number) =>
  L.divIcon({
    className: "bg-transparent border-0",
    html: `<div class="area-bubble"><b>${name}</b><span>${open} to clean</span></div>`,
    iconSize: [0, 0],
  });

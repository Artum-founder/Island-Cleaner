/**
 * Once someone (or a phone setting) has said no, the browser will not ask again, and no
 * page can make it. These are the places to switch it back on.
 */
export function detectPlatform(): "ios" | "android" | "desktop" {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

export const LOCATION_STEPS = {
  ios: [
    "Open the iPhone Settings app, then Privacy & Security, then Location Services, and turn it on",
    "In that list open Safari Websites and choose While Using the App, with Precise Location on",
    "Also check Settings, Apps, Safari, Location: choose Ask or Allow",
    "If you opened this inside another app, open it in Safari instead",
    "Come back here and reload",
  ],
  android: [
    "Tap the lock or info icon in the address bar",
    "Tap Permissions, then Location",
    "Choose Allow",
    "Come back here and reload",
  ],
  desktop: [
    "Click the lock icon in the address bar",
    "Open Site settings or Permissions",
    "Set Location to Allow",
    "Reload the page",
  ],
};

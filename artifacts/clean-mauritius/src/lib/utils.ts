import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Neutral avatar SVG — no external dependency, no CORS
export const AVATAR_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%2316a34a'/%3E%3Ccircle cx='50' cy='38' r='18' fill='white' fill-opacity='0.9'/%3E%3Cellipse cx='50' cy='84' rx='30' ry='22' fill='white' fill-opacity='0.9'/%3E%3C/svg%3E";

export function getImageUrl(pathOrUrl: string | null | undefined): string {
  if (!pathOrUrl) return AVATAR_FALLBACK;
  if (pathOrUrl.startsWith('http') || pathOrUrl.startsWith('data:') || pathOrUrl.startsWith('blob:')) return pathOrUrl;
  if (pathOrUrl.startsWith('/api/') || pathOrUrl.startsWith(`${import.meta.env.BASE_URL}images/`)) return pathOrUrl;
  return pathOrUrl.startsWith('/objects/') ? `/api/storage${pathOrUrl}` : `/api/storage/objects/${pathOrUrl}`;
}

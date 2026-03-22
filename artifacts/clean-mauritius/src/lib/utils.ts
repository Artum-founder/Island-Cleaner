import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getImageUrl(pathOrUrl: string | null | undefined) {
  if (!pathOrUrl) return 'https://images.unsplash.com/photo-1618477461853-cf6ed80fbea5?w=800&q=80'; // fallback nature
  if (pathOrUrl.startsWith('http')) return pathOrUrl;
  return pathOrUrl.startsWith('/objects/') ? `/api/storage${pathOrUrl}` : `/api/storage/objects/${pathOrUrl}`;
}

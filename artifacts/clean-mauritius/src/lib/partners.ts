import {
  Building2, HeartHandshake, Landmark, Leaf, Recycle, School, Truck, Utensils, type LucideIcon,
} from "lucide-react";
import type { PartnerType } from "@workspace/api-client-react";

export const PARTNER_TYPES: Record<PartnerType, { label: string; icon: LucideIcon }> = {
  cafe: { label: "Food and drink", icon: Utensils },
  business: { label: "Business", icon: Building2 },
  school: { label: "School", icon: School },
  environment_org: { label: "Environmental organisation", icon: Leaf },
  waste_collector: { label: "Trash collector", icon: Truck },
  recycler: { label: "Recycling company", icon: Recycle },
  government: { label: "Local government", icon: Landmark },
  other: { label: "Other", icon: HeartHandshake },
};

export const PARTNER_TYPE_LIST = Object.keys(PARTNER_TYPES) as PartnerType[];

/** Only http(s) links are ever rendered as anchors. */
export function safeUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

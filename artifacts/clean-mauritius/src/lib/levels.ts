export function getLevelTitle(level: number): string {
  if (level < 3) return "Island Newcomer";
  if (level < 6) return "Beach Ranger";
  if (level < 10) return "Coastline Guardian";
  if (level < 20) return "Reef Champion";
  if (level < 30) return "Island Hero";
  return "Island Legend";
}

export const xpForNextLevel = (level: number) => Math.pow(level, 2) * 100;

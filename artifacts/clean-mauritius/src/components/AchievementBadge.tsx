function badgeImage(key: string): string {
  if (/champion|level_10|level_20|twenty/.test(key)) return "badge-champion.webp";
  if (/guardian|city|level_5|five/.test(key)) return "badge-guardian.webp";
  return "badge-newcomer.webp";
}

export function AchievementBadge({ badge }: { badge: { key: string; name: string; description: string } }) {
  return (
    <div className="bg-card rounded-3xl p-3 border border-border flex flex-col items-center text-center">
      <img src={`${import.meta.env.BASE_URL}images/${badgeImage(badge.key)}`} alt="" width={64} height={64} className="w-16 h-16 object-contain mb-2" />
      <h3 className="font-bold text-xs leading-tight mb-1">{badge.name}</h3>
      <p className="text-[11px] text-muted-foreground leading-snug">{badge.description}</p>
    </div>
  );
}

/** Example content for the demo. Every business, team and person here is made up. */
export type PlaceId = "mauritius" | "bali";

export const PLACES: Record<PlaceId, { id: PlaceId; name: string; city: string; countryCode: string; lat: number; lng: number; area: string }> = {
  mauritius: { id: "mauritius", name: "Mauritius", city: "Grand Baie", countryCode: "MU", lat: -20.0145, lng: 57.5755, area: "North coast" },
  bali: { id: "bali", name: "Bali", city: "Seminyak", countryCode: "ID", lat: -8.6885, lng: 115.1625, area: "Seminyak and Canggu" },
};

const photo = (name: string) => `${import.meta.env.BASE_URL}images/demo/${name}.jpg`;
export const EXAMPLE_PHOTOS = { litter: photo("beach-litter"), clean: photo("beach-clean") };

export const ME = "demo-you";
const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

export function seed() {
  const players = [
    { id: "p-anais", displayName: "Anais", xp: 1840, totalCleanups: 9, teamId: 1, countryCode: "MU", city: "Grand Baie" },
    { id: "p-kevin", displayName: "Kevin", xp: 1120, totalCleanups: 6, teamId: 1, countryCode: "MU", city: "Grand Baie" },
    { id: "p-priya", displayName: "Priya", xp: 610, totalCleanups: 3, teamId: 2, countryCode: "MU", city: "Grand Baie" },
    { id: "p-made", displayName: "Made", xp: 2150, totalCleanups: 11, teamId: 3, countryCode: "ID", city: "Seminyak" },
    { id: "p-ketut", displayName: "Ketut", xp: 940, totalCleanups: 5, teamId: 3, countryCode: "ID", city: "Seminyak" },
    { id: "p-sofia", displayName: "Sofia", xp: 430, totalCleanups: 2, teamId: 4, countryCode: "ID", city: "Seminyak" },
  ];

  const teams = [
    { id: 1, name: "Grand Baie Beach Crew", description: "Saturday mornings on the north coast.", countryCode: "MU", createdAt: ago(900) },
    { id: 2, name: "Pereybere School Club", description: "Pupils and teachers cleaning the walk to school.", countryCode: "MU", createdAt: ago(700) },
    { id: 3, name: "Seminyak Sunrise", description: "A quick clean before the surf.", countryCode: "ID", createdAt: ago(800) },
    { id: 4, name: "Canggu Locals", description: "Lanes, rice field paths and beaches.", countryCode: "ID", createdAt: ago(500) },
  ];

  const partner = (id: number, name: string, placeId: PlaceId, dLat: number, dLng: number, description: string) => {
    const p = PLACES[placeId];
    return {
      id, name, type: "business" as const, description, countryCode: p.countryCode, city: p.city, address: "Example location",
      latitude: p.lat + dLat, longitude: p.lng + dLng, website: "https://example.com", status: "approved" as const,
      referralCode: `DEMO${id}`, createdAt: ago(600),
    };
  };
  const partners = [
    partner(1, "Lagoon Surf Shop (example)", "mauritius", -0.004, 0.006, "A sample surf shop that backs the clean-up."),
    partner(2, "Filao Craft Stall (example)", "mauritius", 0.012, 0.013, "A sample stall selling local crafts."),
    partner(3, "Frangipani Eco Store (example)", "bali", 0.003, 0.006, "A sample store for refills and reusables."),
    partner(4, "Sunset Board Rentals (example)", "bali", 0.02, -0.014, "A sample rental hut near the beach."),
  ];

  const reward = (id: number, partnerId: number, title: string, pointsCost: number) =>
    ({ id, partnerId, title, description: null, pointsCost, active: true });
  const rewards = [
    reward(1, 1, "15% off surf gear", 250), reward(2, 1, "Island Cleaner rash vest", 900), reward(3, 2, "Handmade shell-free bracelet", 180),
    reward(4, 3, "Reusable steel bottle", 250), reward(5, 3, "20% off your refill basket", 600), reward(6, 4, "10% off a board rental", 180),
  ];

  let spotId = 0;
  const spot = (
    lat: number, lng: number, severity: "low" | "medium" | "high", status: "active" | "in_progress" | "cleaned",
    title: string, description: string, reportedBy: string, image: string, hours: number,
  ) => ({
    id: ++spotId, latitude: lat, longitude: lng, severity, status, title, description, reportedBy,
    imageBeforeUrl: photo(image), confirmCount: 1 + (spotId % 4), xpReward: { low: 50, medium: 150, high: 300 }[severity], createdAt: ago(hours),
  });
  const spots = [
    spot(-20.0136, 57.5807, "high", "active", "Plastic on the public beach", "Bottles and bags after the weekend.", "p-anais", "beach-litter", 6),
    spot(-20.0009, 57.5912, "medium", "active", "Litter beside the footpath", "Cans and wrappers near the bus stop.", "p-priya", "road-litter", 30),
    spot(-20.0297, 57.5512, "low", "active", "Wrappers near the car park", "A small one, ten minutes of work.", "p-kevin", "road-litter", 52),
    spot(-20.0178, 57.5584, "medium", "in_progress", "Rubbish under the filao trees", "Waiting for the community to check.", "p-anais", "beach-litter", 70),
    spot(-20.0088, 57.5835, "medium", "cleaned", "Roadside bags", "Cleaned and confirmed.", "p-priya", "road-litter", 120),
    spot(-8.6913, 115.1583, "high", "active", "Plastic washed up on the beach", "Came in with last night's tide.", "p-made", "beach-litter", 5),
    spot(-8.6789, 115.1598, "medium", "active", "Litter along the lane", "Cups and packaging by the warungs.", "p-sofia", "road-litter", 28),
    spot(-8.7048, 115.1668, "low", "active", "Wrappers by the beach entrance", "Quick pick-up.", "p-ketut", "road-litter", 49),
    spot(-8.6648, 115.1406, "medium", "in_progress", "Bottles at Berawa", "Waiting for the community to check.", "p-made", "beach-litter", 66),
    spot(-8.6826, 115.1634, "low", "cleaned", "Path behind the villas", "Cleaned and confirmed.", "p-sofia", "road-litter", 130),
  ];

  const cleanup = (id: number, spotId: number, userId: string, after: string, verificationCount: number, verified: "false" | "true", xpAwarded: number) =>
    ({ id, spotId, userId, imageAfterUrl: photo(after), verificationCount, verified, xpAwarded, createdAt: ago(20), votes: [] as string[], submittedAt: 0 });
  const cleanups = [
    cleanup(1, 4, "p-kevin", "beach-clean", 2, "false", 0),
    cleanup(2, 5, "p-anais", "road-clean", 3, "true", 300),
    cleanup(3, 9, "p-ketut", "beach-clean", 2, "false", 0),
    cleanup(4, 10, "p-made", "road-clean", 3, "true", 100),
  ];

  const me = {
    displayName: "You", username: "demo", profileImageUrl: null as string | null, xp: 320, pointsSpent: 0,
    totalCleanups: 1, totalReports: 1, streakDays: 2, teamId: null as number | null, place: "mauritius" as PlaceId,
    cityOverride: null as null | { countryCode: string; city: string; cityLat: number; cityLng: number },
    homeLat: null as number | null, homeLng: null as number | null,
    membershipPartnerId: null as number | null, createdAt: ago(170),
  };

  return {
    me, players, teams, partners, rewards, spots, cleanups,
    redemptions: [] as { id: number; rewardId: number; code: string; status: "issued"; pointsCost: number; createdAt: string; usedAt: null }[],
    spotVotes: [] as number[],
  };
}

export type DemoState = ReturnType<typeof seed>;

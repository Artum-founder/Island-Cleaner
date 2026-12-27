/** Example content for the demo. Every business, team and person here is made up. */
export type PlaceId = "mauritius" | "bali";

export interface Area { name: string; note: string; lat: number; lng: number }

export const PLACES: Record<PlaceId, { id: PlaceId; name: string; city: string; countryCode: string; lat: number; lng: number; areas: Area[] }> = {
  mauritius: {
    id: "mauritius", name: "Mauritius", city: "Grand Baie", countryCode: "MU", lat: -20.0145, lng: 57.5755,
    areas: [
      { name: "Grand Baie", note: "beaches", lat: -20.0110, lng: 57.5750 },
      { name: "Curepipe", note: "forests", lat: -20.3400, lng: 57.4980 },
      { name: "Mahebourg", note: "coast", lat: -20.4230, lng: 57.7120 },
    ],
  },
  bali: {
    id: "bali", name: "Bali", city: "Canggu", countryCode: "ID", lat: -8.6590, lng: 115.1350,
    areas: [
      { name: "Ubud", note: "hills and forest", lat: -8.4850, lng: 115.2640 },
      { name: "Amed", note: "coast", lat: -8.3400, lng: 115.6600 },
      { name: "Canggu", note: "beaches", lat: -8.6590, lng: 115.1330 },
    ],
  },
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
    { id: "p-made", displayName: "Made", xp: 2150, totalCleanups: 11, teamId: 3, countryCode: "ID", city: "Canggu" },
    { id: "p-ketut", displayName: "Ketut", xp: 940, totalCleanups: 5, teamId: 3, countryCode: "ID", city: "Canggu" },
    { id: "p-sofia", displayName: "Sofia", xp: 430, totalCleanups: 2, teamId: 4, countryCode: "ID", city: "Canggu" },
  ];

  const teams = [
    { id: 1, name: "Grand Baie Beach Crew", description: "Saturday mornings on the north coast.", countryCode: "MU", createdAt: ago(900) },
    { id: 2, name: "Pereybere School Club", description: "Pupils and teachers cleaning the walk to school.", countryCode: "MU", createdAt: ago(700) },
    { id: 3, name: "Ubud Jungle Crew", description: "Forest paths, river banks and rice terraces.", countryCode: "ID", createdAt: ago(800) },
    { id: 4, name: "Canggu Locals", description: "Lanes and beaches, a quick clean before the surf.", countryCode: "ID", createdAt: ago(500) },
  ];

  const partner = (id: number, name: string, placeId: PlaceId, city: string, latitude: number, longitude: number, description: string) => ({
    id, name, type: "business" as const, description, countryCode: PLACES[placeId].countryCode, city, address: "Example location",
    latitude, longitude, website: "https://example.com", status: "approved" as const, referralCode: `DEMO${id}`, createdAt: ago(600),
  });
  const partners = [
    partner(1, "Lagoon Surf Shop (example)", "mauritius", "Grand Baie", -20.0185, 57.5815, "A sample surf shop that backs the clean-up."),
    partner(2, "Filao Craft Stall (example)", "mauritius", "Mahebourg", -20.4110, 57.7040, "A sample stall selling local crafts."),
    partner(3, "Frangipani Eco Store (example)", "bali", "Ubud", -8.5069, 115.2625, "A sample store for refills and reusables."),
    partner(4, "Sunset Board Rentals (example)", "bali", "Canggu", -8.6480, 115.1385, "A sample rental hut near the beach."),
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
    // Grand Baie (ids 1-3)
    spot(-20.0136, 57.5807, "high", "active", "Plastic on the public beach", "Bottles and bags after the weekend.", "p-anais", "beach-litter", 6),
    spot(-20.0009, 57.5912, "medium", "active", "Litter beside the footpath", "Cans and wrappers near Pereybere.", "p-priya", "road-litter", 30),
    spot(-20.0178, 57.5584, "medium", "in_progress", "Rubbish under the filao trees", "Waiting for the community to check.", "p-anais", "beach-litter", 70),
    // Curepipe forests (4-6)
    spot(-20.3155, 57.5048, "medium", "active", "Bottles on the crater trail", "Along the woods at Trou aux Cerfs.", "p-kevin", "forest-litter", 12),
    spot(-20.3640, 57.4840, "high", "active", "Dumped bags by the reservoir forest", "Near Mare aux Vacoas. Bring gloves.", "p-priya", "forest-litter", 26),
    spot(-20.3420, 57.4830, "low", "cleaned", "Picnic leftovers in the pines", "Cleaned and confirmed.", "p-kevin", "forest-litter", 140),
    // Mahebourg coast (7-9)
    spot(-20.4075, 57.7048, "high", "active", "Litter along the waterfront", "Caught between the rocks.", "p-anais", "beach-litter", 9),
    spot(-20.4305, 57.7205, "medium", "active", "Plastic at Pointe d'Esny", "Washed in with the tide.", "p-kevin", "beach-litter", 40),
    spot(-20.4435, 57.7100, "low", "cleaned", "Wrappers at Blue Bay", "Cleaned and confirmed.", "p-priya", "road-litter", 120),
    // Ubud hills and forest (10-12)
    spot(-8.4995, 115.2545, "medium", "active", "Litter on the Campuhan ridge walk", "Bottles in the grass above the river.", "p-made", "forest-litter", 8),
    spot(-8.4330, 115.2792, "high", "active", "Plastic in the Tegallalang valley", "Collecting by the water channel.", "p-sofia", "forest-litter", 22),
    spot(-8.5200, 115.2590, "low", "cleaned", "Path by the Monkey Forest", "Cleaned and confirmed.", "p-ketut", "forest-litter", 130),
    // Amed coast (13-15)
    spot(-8.3372, 115.6480, "high", "active", "Plastic on the black sand", "Near the fishing boats in Amed.", "p-ketut", "beach-litter", 5),
    spot(-8.3395, 115.6610, "medium", "active", "Litter at Jemeluk Bay", "Right where the snorkellers go in.", "p-made", "beach-litter", 34),
    spot(-8.3485, 115.6765, "low", "active", "Wrappers on the coast road", "Ten minutes of work.", "p-sofia", "road-litter", 50),
    // Canggu beaches (16-18)
    spot(-8.6585, 115.1305, "high", "active", "Tide line at Batu Bolong", "Came in with last night's tide.", "p-made", "beach-litter", 4),
    spot(-8.6640, 115.1400, "medium", "in_progress", "Bottles at Berawa", "Waiting for the community to check.", "p-made", "beach-litter", 66),
    spot(-8.6530, 115.1268, "low", "cleaned", "Path to Echo Beach", "Cleaned and confirmed.", "p-sofia", "road-litter", 110),
  ];

  const cleanup = (id: number, spotId: number, userId: string, after: string, verificationCount: number, verified: "false" | "true", xpAwarded: number) =>
    ({ id, spotId, userId, imageAfterUrl: photo(after), verificationCount, verified, xpAwarded, createdAt: ago(20), votes: [] as string[], submittedAt: 0 });
  const cleanups = [
    cleanup(1, 3, "p-kevin", "beach-clean", 2, "false", 0),
    cleanup(2, 6, "p-anais", "forest-clean", 3, "true", 100),
    cleanup(3, 9, "p-kevin", "road-clean", 3, "true", 100),
    cleanup(4, 17, "p-ketut", "beach-clean", 2, "false", 0),
    cleanup(5, 12, "p-made", "forest-clean", 3, "true", 100),
    cleanup(6, 18, "p-ketut", "road-clean", 3, "true", 100),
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

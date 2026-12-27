/**
 * The demo runs the same screens as the real app. While it is on, API calls are answered
 * here from example data kept in this browser tab, and nothing reaches the server.
 */
import { ME, PLACES, seed, type DemoState, type PlaceId } from "./data";

const ACTIVE = "cm_demo_active";
const STORE = "cm_demo_state_v4";

let state: DemoState | null = null;

export function isDemoActive(): boolean {
  try { return sessionStorage.getItem(ACTIVE) === "true"; } catch { return false; }
}

function load(): DemoState {
  if (state) return state;
  try {
    const raw = sessionStorage.getItem(STORE);
    if (raw) state = JSON.parse(raw) as DemoState;
  } catch {}
  return (state ??= seed());
}

function save() {
  // Large photos can fill the tab's storage; the demo then just lives in memory.
  try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch {}
}

export function startDemo(place: PlaceId) {
  try { sessionStorage.setItem(ACTIVE, "true"); } catch {}
  const s = load();
  if (s.me.place !== place) s.me.teamId = s.me.membershipPartnerId = null;
  s.me.place = place;
  s.me.cityOverride = null;
  s.me.homeLat = s.me.homeLng = null;
  save();
}

export function stopDemo() {
  state = null;
  try {
    sessionStorage.removeItem(ACTIVE);
    sessionStorage.removeItem(STORE);
  } catch {}
}

export const demoPlace = (): PlaceId => load().me.place;

class Refused extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

const level = (xp: number) => Math.floor(1 + Math.sqrt(xp / 100));
const nextId = (rows: { id: number }[]) => rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;

function myCity(s: DemoState) {
  const p = PLACES[s.me.place];
  return s.me.cityOverride ?? { countryCode: p.countryCode, city: p.city, cityLat: p.lat, cityLng: p.lng };
}

/** Each demo location only lists its own things, not those around the other one. */
function here(s: DemoState, at: { latitude: number; longitude: number }) {
  return Object.values(PLACES).every((p) => p.id === s.me.place || Math.abs(at.latitude - p.lat) > 2 || Math.abs(at.longitude - p.lng) > 2);
}

function profile(s: DemoState) {
  const me = s.me;
  const partner = s.partners.find((p) => p.id === me.membershipPartnerId);
  return {
    id: ME, username: me.username, displayName: me.displayName, profileImageUrl: me.profileImageUrl,
    xp: me.xp, level: level(me.xp), totalCleanups: me.totalCleanups, totalReports: me.totalReports, streakDays: me.streakDays,
    teamId: me.teamId, teamName: s.teams.find((t) => t.id === me.teamId)?.name ?? null, createdAt: me.createdAt,
    homeLat: me.homeLat, homeLng: me.homeLng, onboarded: true, ...myCity(s), points: me.xp - me.pointsSpent, isAdmin: false,
    membershipName: partner?.name ?? null, membershipStatus: partner ? "approved" : null,
  };
}

function everyone(s: DemoState) {
  const mine = profile(s);
  return [
    ...s.players.map((p) => ({ ...p, username: p.displayName.toLowerCase(), profileImageUrl: null, level: level(p.xp) })),
    { id: ME, displayName: mine.displayName, username: mine.username, profileImageUrl: mine.profileImageUrl, xp: mine.xp,
      level: mine.level, totalCleanups: mine.totalCleanups, teamId: mine.teamId, countryCode: mine.countryCode, city: mine.city },
  ];
}

const teamView = (s: DemoState, id: number) => {
  const team = s.teams.find((t) => t.id === id);
  if (!team) throw new Refused("Team not found", 404);
  const members = everyone(s).filter((u) => u.teamId === id);
  return { ...team, memberCount: members.length, totalXp: members.reduce((sum, u) => sum + u.xp, 0) };
};

const cleanupView = (c: DemoState["cleanups"][number]) => ({
  id: c.id, spotId: c.spotId, userId: c.userId, imageAfterUrl: c.imageAfterUrl, verificationCount: c.verificationCount,
  verified: c.verified === "true", xpAwarded: c.xpAwarded, createdAt: c.createdAt, isFirstCleaner: true,
});

const rewardView = (s: DemoState, r: DemoState["rewards"][number]) => {
  const p = s.partners.find((x) => x.id === r.partnerId)!;
  return { ...r, partnerName: p.name, countryCode: p.countryCode, city: p.city };
};

const redemptionView = (s: DemoState, r: DemoState["redemptions"][number]) => {
  const reward = rewardView(s, s.rewards.find((x) => x.id === r.rewardId)!);
  return { ...r, rewardTitle: reward.title, partnerName: reward.partnerName };
};

function confirm(s: DemoState, c: DemoState["cleanups"][number]) {
  c.verificationCount += 1;
  if (c.verificationCount < 3) return;
  const spot = s.spots.find((x) => x.id === c.spotId);
  c.verified = "true";
  c.xpAwarded = (spot?.xpReward ?? 150) * 2;
  if (spot) spot.status = "cleaned";
  if (c.userId === ME) {
    s.me.xp += c.xpAwarded;
    s.me.totalCleanups += 1;
  }
}

/** Example neighbours confirm your cleanup, one every four seconds. */
function neighboursVote(s: DemoState) {
  for (const c of s.cleanups) {
    if (c.userId !== ME || c.verified !== "false") continue;
    const due = Math.min(3, Math.floor((Date.now() - c.submittedAt) / 4000));
    while (c.verificationCount < due) confirm(s, c);
  }
}

function achievements(s: DemoState) {
  const { totalReports, totalCleanups, xp, createdAt } = s.me;
  return [
    ["first_report", "First Responder", "Report your first trash spot", totalReports >= 1],
    ["first_cleanup", "Clean Start", "Complete your first cleanup", totalCleanups >= 1],
    ["five_cleanups", "Keep It Clean", "Complete 5 cleanups", totalCleanups >= 5],
    ["level_5", "Rising Guardian", "Reach level 5", level(xp) >= 5],
  ].flatMap(([key, name, description, earned], i) =>
    earned ? [{ id: i + 1, key, name, description, iconEmoji: "", earnedAt: createdAt }] : []);
}

function handle(s: DemoState, method: string, path: string, query: URLSearchParams, body: any): unknown {
  const route = `${method} ${path.replace(/\/(\d+)(?=\/|$)/g, "/:id")}`;
  const id = Number(path.match(/\/(\d+)(?=\/|$)/)?.[1]);
  const spot = () => {
    const found = s.spots.find((x) => x.id === id);
    if (!found) throw new Refused("Trash spot not found", 404);
    return found;
  };

  switch (route) {
    case "GET /users/me": return profile(s);
    case "PATCH /users/me": {
      const { countryCode, city, cityLat, cityLng, ...rest } = body;
      Object.assign(s.me, rest);
      if (city) s.me.cityOverride = { countryCode, city, cityLat, cityLng };
      return profile(s);
    }
    case "GET /users/me/achievements": return achievements(s);
    case "GET /trash-spots": return s.spots.filter((x) => here(s, x));
    case "POST /trash-spots": {
      const { imageObjectPath, severity, ...rest } = body;
      const created = {
        ...rest, severity, id: nextId(s.spots), status: "active", imageBeforeUrl: imageObjectPath, confirmCount: 0,
        xpReward: severity === "high" ? 300 : severity === "low" ? 50 : 150, reportedBy: ME, createdAt: new Date().toISOString(),
      };
      s.spots.unshift(created);
      s.me.totalReports += 1;
      s.me.xp += 25;
      return created;
    }
    case "GET /trash-spots/:id": return { ...spot(), cleanups: s.cleanups.filter((c) => c.spotId === id).map(cleanupView) };
    case "DELETE /trash-spots/:id": {
      if (spot().reportedBy !== ME) throw new Refused("You can only delete your own reports", 403);
      s.spots = s.spots.filter((x) => x.id !== id);
      s.me.totalReports = Math.max(0, s.me.totalReports - 1);
      s.me.xp = Math.max(0, s.me.xp - 25);
      return { success: true };
    }
    case "POST /trash-spots/:id/vote": {
      if (s.spotVotes.includes(id)) throw new Refused("You have already voted on this spot", 409);
      s.spotVotes.push(id);
      spot().confirmCount += 1;
      s.me.xp += 5;
      return spot();
    }
    case "POST /cleanups": {
      const target = s.spots.find((x) => x.id === body.spotId);
      if (!target || target.status !== "active") throw new Refused("This spot is already cleaned or awaiting verification");
      target.status = "in_progress";
      const created = {
        id: nextId(s.cleanups), spotId: target.id, userId: ME, imageAfterUrl: body.imageObjectPath, verificationCount: 0,
        verified: "false" as const, xpAwarded: 0, createdAt: new Date().toISOString(), votes: [] as string[], submittedAt: Date.now(),
      };
      s.cleanups.unshift(created);
      return cleanupView(created);
    }
    case "GET /cleanups/pending":
      return s.cleanups.filter((c) => c.verified === "false").flatMap((c) => {
        const t = s.spots.find((x) => x.id === c.spotId);
        if (!t || !here(s, t)) return [];
        const cleaner = everyone(s).find((u) => u.id === c.userId);
        return [{
          ...cleanupView(c), title: t.title, severity: t.severity, imageBeforeUrl: t.imageBeforeUrl, latitude: t.latitude,
          longitude: t.longitude, xpReward: t.xpReward, cleanerDisplayName: cleaner?.displayName ?? null,
          cleanerUsername: cleaner?.username ?? null, cleanerProfileImageUrl: null, hasVoted: c.votes.includes(ME),
        }];
      });
    case "POST /cleanups/:id/verify": {
      const c = s.cleanups.find((x) => x.id === id);
      if (!c || c.verified !== "false") throw new Refused("This cleanup has already been decided");
      if (c.userId === ME) throw new Refused("You cannot verify your own cleanup");
      if (c.votes.includes(ME)) throw new Refused("You have already voted on this cleanup", 409);
      c.votes.push(ME);
      if (body.vote === "confirm") {
        confirm(s, c);
        s.me.xp += 10;
      }
      return cleanupView(c);
    }
    case "GET /leaderboard": {
      const type = query.get("type");
      return everyone(s)
        .filter((u) =>
          type === "team" ? u.teamId === Number(query.get("teamId"))
          : type === "country" ? u.countryCode === query.get("countryCode")
          : type === "city" ? u.countryCode === query.get("countryCode") && u.city === query.get("city")
          : true)
        .sort((a, b) => b.xp - a.xp)
        .map((u, i) => ({
          rank: i + 1, userId: u.id, username: u.username, displayName: u.displayName, profileImageUrl: u.profileImageUrl,
          xp: u.xp, level: u.level, totalCleanups: u.totalCleanups, teamName: s.teams.find((t) => t.id === u.teamId)?.name ?? null,
        }));
    }
    case "GET /teams": return s.teams.filter((t) => t.countryCode === PLACES[s.me.place].countryCode).map((t) => teamView(s, t.id)).sort((a, b) => b.totalXp - a.totalXp);
    case "POST /teams": {
      if (s.teams.some((t) => t.name.toLowerCase() === body.name.toLowerCase())) throw new Refused("A team with this name already exists", 409);
      const team = { id: nextId(s.teams), name: body.name, description: body.description ?? null, countryCode: PLACES[s.me.place].countryCode, createdAt: new Date().toISOString() };
      s.teams.push(team);
      s.me.teamId = team.id;
      return teamView(s, team.id);
    }
    case "POST /teams/:id/join": s.me.teamId = id; return teamView(s, id);
    case "POST /teams/:id/leave": s.me.teamId = null; return { success: true };
    case "GET /rewards": {
      const country = query.get("countryCode");
      return s.rewards.map((r) => rewardView(s, r)).filter((r) => !country || r.countryCode === country).sort((a, b) => a.pointsCost - b.pointsCost);
    }
    case "POST /rewards/:id/redeem": {
      const reward = s.rewards.find((r) => r.id === id);
      if (!reward) throw new Refused("This reward is no longer available", 404);
      if (s.me.xp - s.me.pointsSpent < reward.pointsCost) throw new Refused("You don't have enough points yet");
      s.me.pointsSpent += reward.pointsCost;
      const redemption = {
        id: nextId(s.redemptions), rewardId: id, code: `DEMO${Math.floor(10 + Math.random() * 90)}`, status: "issued" as const,
        pointsCost: reward.pointsCost, createdAt: new Date().toISOString(), usedAt: null,
      };
      s.redemptions.unshift(redemption);
      return redemptionView(s, redemption);
    }
    case "GET /redemptions/mine": return s.redemptions.map((r) => redemptionView(s, r));
    case "GET /partners": {
      const country = query.get("countryCode");
      return s.partners.filter((p) => here(s, p) && (!country || p.countryCode === country));
    }
    case "POST /partners/:id/join": s.me.membershipPartnerId = id; return { success: true };
    case "GET /stats/impact":
      return {
        players: s.players.length + 1, openSpots: s.spots.filter((x) => x.status === "active").length,
        cleanedSpots: s.spots.filter((x) => x.status === "cleaned").length,
        verifiedCleanups: s.cleanups.filter((c) => c.verified === "true").length, partners: s.partners.length, countries: 2,
      };
    default: throw new Refused("This needs a real account", 403);
  }
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

// Sign-in, city search and real invite links still go to the server.
const PASS_THROUGH = /^\/(auth|login|logout|geo|partners\/code)(\/|$)/;

export function installDemoBackend() {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
    if (!isDemoActive() || url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) return real(input, init);
    const path = url.pathname.slice(4);
    if (PASS_THROUGH.test(path)) return real(input, init);

    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    const s = load();
    try {
      neighboursVote(s);
      const data = handle(s, method, path, url.searchParams, typeof init?.body === "string" ? JSON.parse(init.body) : {});
      save();
      return json(data, method === "POST" && /^\/(trash-spots|cleanups|teams)$/.test(path) ? 201 : 200);
    } catch (err) {
      return json({ error: (err as Error).message }, err instanceof Refused ? err.status : 500);
    }
  };
}

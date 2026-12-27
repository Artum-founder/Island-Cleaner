import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { ExpandMapLinkQueryParams, SearchCitiesQueryParams } from "@workspace/api-zod";
import { expandMapLink } from "../lib/mapLinks";

const router: IRouter = Router();

type City = { name: string; label: string; latitude: number; longitude: number };

// OpenStreetMap Nominatim: search on submit only, cached, max ~1 request/second.
const cache = new Map<string, City[]>();
let nextSlot = 0;

router.get("/geo/cities", async (req, res): Promise<void> => {
  const parsed = SearchCitiesQueryParams.safeParse(req.query);
  const q = parsed.success ? parsed.data.q.trim() : "";
  const countryCode = parsed.success ? parsed.data.countryCode.toLowerCase() : "";
  if (q.length < 2 || q.length > 80 || !/^[a-z]{2}$/.test(countryCode)) {
    res.status(400).json({ error: "Type at least 2 letters of your city" });
    return;
  }
  const key = `${countryCode}:${q.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit) {
    res.json(hit);
    return;
  }
  const now = Date.now();
  const wait = Math.max(nextSlot - now, 0);
  if (wait > 5000) {
    res.status(429).json({ error: "City search is busy, try again in a moment" });
    return;
  }
  nextSlot = now + wait + 1100;
  await new Promise((r) => setTimeout(r, wait));

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({
    q, countrycodes: countryCode, featureType: "settlement", format: "jsonv2", limit: "8", "accept-language": "en",
  }).toString();
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "IslandCleaner/1.0 (community cleanup app)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Nominatim ${response.status}`);
    const data = (await response.json()) as Array<{ name?: string; display_name: string; lat: string; lon: string }>;
    const cities = data.map((d) => ({
      name: d.name || d.display_name.split(",")[0],
      label: d.display_name,
      latitude: Number(d.lat),
      longitude: Number(d.lon),
    }));
    if (cache.size > 2000) cache.clear();
    cache.set(key, cities);
    res.json(cities);
  } catch (err) {
    req.log.error({ err }, "City search failed");
    res.status(502).json({ error: "City search is unavailable, try again shortly" });
  }
});

router.get("/geo/expand-link", async (req, res): Promise<void> => {
  const parsed = ExpandMapLinkQueryParams.safeParse(req.query);
  const link = parsed.success && parsed.data.url.length <= 2000 ? parsed.data.url : null;
  try {
    const url = link ? await expandMapLink(link) : null;
    if (!url) {
      res.status(400).json({ error: "Paste a link from Google Maps or Apple Maps" });
      return;
    }
    // A link with no coordinates in it cannot place a pin; note its shape so it can be supported.
    if (!/-?\d+\.\d{3,}(,|%2C|!4d)/i.test(url)) req.log.info({ resolved: url }, "Map link without coordinates");
    res.json({ url });
  } catch (err) {
    req.log.warn({ err }, "Map link could not be opened");
    res.status(502).json({ error: "That link did not open, try again" });
  }
});

router.get("/stats/impact", async (_req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT
      (SELECT count(*)::int FROM users) as "players",
      (SELECT count(*)::int FROM trash_spots WHERE status <> 'cleaned') as "openSpots",
      (SELECT count(*)::int FROM trash_spots WHERE status = 'cleaned') as "cleanedSpots",
      (SELECT count(*)::int FROM cleanup_reports WHERE verified = 'true') as "verifiedCleanups",
      (SELECT count(*)::int FROM partners WHERE status = 'approved') as "partners",
      (SELECT count(DISTINCT country_code)::int FROM users WHERE country_code IS NOT NULL) as "countries"
  `);
  res.json(result.rows[0]);
});

export default router;

/** Follows Google/Apple Maps short links to the full link. Only those two sites are ever contacted. */
const MAP_HOSTS = /^(maps\.app\.goo\.gl|goo\.gl|maps\.apple|maps\.apple\.com|(www\.|maps\.)?google\.(com|[a-z]{2}|com?\.[a-z]{2}))$/;

function mapUrl(value: string, base?: string): URL | null {
  try {
    let url = new URL(value, base);
    // Google sometimes puts a cookie page in between; the real link is in "continue".
    if (url.hostname === "consent.google.com") url = new URL(url.searchParams.get("continue") ?? "");
    url.protocol = "https:";
    return MAP_HOSTS.test(url.hostname) && !url.port && !url.username ? url : null;
  } catch {
    return null;
  }
}

/** Resolves to the final link, or null when the address is not a Google or Apple Maps link. */
export async function expandMapLink(link: string): Promise<string | null> {
  let url = mapUrl(link);
  if (!url) return null;
  for (let hop = 0; hop < 5; hop++) {
    const response: Response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
    await response.body?.cancel();
    const location = response.headers.get("location");
    if (!location) break;
    const next = mapUrl(location, url.href);
    if (!next) break;
    url = next;
  }
  return url.href;
}

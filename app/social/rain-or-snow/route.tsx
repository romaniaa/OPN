import type { NextRequest } from "next/server";
import { MOUNTAINS } from "@/config/mountains";
import { REGIONS } from "@/config/regions";
import { getDailyForecast } from "@/lib/Forecast";
import {
  ROWS_PER_CARD,
  coverCard,
  hillSlide,
  hillsCard,
  rank,
  type HillDay,
} from "@/lib/SocialImage";
import { getSnowNow } from "@/lib/SnowNow";
import { getCurrentConditions } from "@/lib/Weather";

// The daily "Rain or snow?" Instagram cards (lib/SocialImage.tsx), made on
// request for a post (.claude/skills/instagram-cards):
//   ?cover                     every region at a glance
//   ?region=coast              one region's hills, snowiest first
//   ?hills=whistler,cypress    any hills, snowiest first; &title= names the card,
//                              &page=2 for hills 9–16
//   …&list                     the same hills, in the same order, as JSON ids
//   ?hill=whistler             one hill's slide: its card from the region pages
//   &day=1                     tomorrow instead of today
// Reads the same cached forecasts as the pages, so it costs no API calls.

async function hillDays(ids: string[], dayIndex: number): Promise<HillDay[]> {
  const snow = await getSnowNow().catch(
    () => ({}) as Awaited<ReturnType<typeof getSnowNow>>,
  );
  const out = await Promise.all(
    ids.map(async (id) => {
      const m = MOUNTAINS.find((x) => x.id === id);
      if (!m) return null;
      const day = (await getDailyForecast(m.id)).days[dayIndex];
      return day ? { m, day, snow: snow[m.id] } : null;
    }),
  );
  return out.filter((h) => h != null);
}

// Made for posts, not search (robots.txt also keeps crawlers out of /social).
const NOINDEX = { "X-Robots-Tag": "noindex, nofollow" };
const notFound = (msg: string) =>
  new Response(msg, { status: 404, headers: NOINDEX });

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const dayIndex = q.get("day") === "1" ? 1 : 0;

  const hillId = q.get("hill");
  if (hillId) {
    const m = MOUNTAINS.find((x) => x.id === hillId);
    if (!m) return notFound(`Unknown hill: ${hillId}`);
    const [now, snow, daily] = await Promise.all([
      getCurrentConditions(),
      getSnowNow().catch(() => ({}) as Awaited<ReturnType<typeof getSnowNow>>),
      getDailyForecast(m.id).catch(() => null),
    ]);
    if (!now[m.id]) return notFound("No weather");
    return hillSlide({
      m,
      now: now[m.id],
      snow: snow[m.id],
      day: daily?.days[dayIndex],
      dayName: dayIndex ? "Tomorrow" : "Today",
    });
  }

  if (q.has("cover")) {
    const regions = await Promise.all(
      REGIONS.map(async (r) => ({
        name: r.name,
        hills: rank(
          await hillDays(
            MOUNTAINS.filter((m) => m.region === r.id).map((m) => m.id),
            dayIndex,
          ),
        ),
      })),
    );
    const date = regions.flatMap((r) => r.hills)[0]?.day.date;
    if (!date) return notFound("No forecast");
    return coverCard(
      regions.filter((r) => r.hills.length > 0),
      date,
    );
  }

  const region = REGIONS.find((r) => r.id === q.get("region"));
  const ids = region
    ? MOUNTAINS.filter((m) => m.region === region.id).map((m) => m.id)
    : (q.get("hills") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
  const unknown = ids.filter((id) => !MOUNTAINS.some((m) => m.id === id));
  if (unknown.length) return notFound(`Unknown hills: ${unknown.join(", ")}`);
  if (ids.length === 0) return notFound("Give ?cover, ?region= or ?hills=");

  const ranked = rank(await hillDays(ids, dayIndex));
  if (q.has("list")) {
    return Response.json(
      { date: ranked[0]?.day.date ?? null, hills: ranked.map((h) => h.m.id) },
      { headers: { ...NOINDEX, "Cache-Control": "public, s-maxage=600" } },
    );
  }
  const page = Math.max(1, Number(q.get("page")) || 1);
  const hills = ranked.slice((page - 1) * ROWS_PER_CARD, page * ROWS_PER_CARD);
  if (hills.length === 0) return notFound("No hills on this page");
  const title =
    region?.name ?? q.get("title")?.slice(0, 40) ?? "Selected hills";
  return hillsCard(title, hills, hills[0].day.date, ranked);
}

import { MOUNTAINS } from "@/config/mountains";
import { ZONES } from "@/config/zones";
import { getAvalancheForecast } from "@/lib/Avalanche";
import { hillImage, zoneImage } from "@/lib/OgImage";
import { getSnowNow } from "@/lib/SnowNow";
import { getCurrentConditions } from "@/lib/Weather";

// Each hill's and zone's share image, with its current conditions. Built with
// the pages and refreshed from the same caches, so it costs no extra API calls.
// Pages link it with the model hour in the query (lib/ShareImage.ts), so a chat
// app that keeps previews by URL fetches a new one each hour; the query itself
// is ignored here.

export function generateStaticParams() {
  return [...MOUNTAINS, ...ZONES].map((p) => ({ place: p.id }));
}

// Whatever fails to load is left off the image rather than failing it.
const settled = <T,>(p: Promise<T>) =>
  p.catch((e) => {
    console.error("Share image fetch failure:", e);
    return undefined;
  });

export async function GET(_req: Request, { params }: RouteContext<"/og/[place]">) {
  const { place } = await params;
  const mountain = MOUNTAINS.find((m) => m.id === place);
  const zone = ZONES.find((z) => z.id === place);
  if (!mountain && !zone) return new Response("Not found", { status: 404 });

  const [now, snow] = await Promise.all([
    settled(getCurrentConditions()),
    settled(getSnowNow()),
  ]);
  if (mountain) return hillImage(mountain, now?.[mountain.id], snow?.[mountain.id]);

  const forecast = await settled(getAvalancheForecast(zone!.id));
  return zoneImage(zone!, forecast, now?.[zone!.id], snow?.[zone!.id]);
}

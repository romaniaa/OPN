import type { PlaceId } from "@/lib/Model";
import { getCurrentConditions } from "@/lib/Weather";

// A hill's or zone's share image for its page's metadata (app/og/[place]). The
// model hour goes in the URL so each hour's image has its own address: chat apps
// and social sites keep a preview per URL, often for days, and would otherwise
// keep showing the first conditions anyone shared.
export async function shareImage(id: PlaceId, alt: string) {
  const time = await getCurrentConditions()
    .then((now) => now[id]?.time)
    .catch(() => undefined);
  const hour = time?.slice(0, 13).replace(/\D/g, ""); // e.g. 2026120618
  return { url: `/og/${id}${hour ? `?t=${hour}` : ""}`, width: 1200, height: 630, alt };
}

import { MOUNTAINS } from "@/config/mountains";
import { ZONES } from "@/config/zones";
import { OG_SIZE, ogImage } from "@/lib/OgImage";
import { ogAlt } from "@/lib/Site";

export const alt = ogAlt("Ski conditions in BC and the Rockies");
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    title: "Ski conditions in BC and the Rockies",
    subtitle: `${MOUNTAINS.length} hills and ${ZONES.length} backcountry zones: temperature, snow depth, rain or snow`,
    mountains: MOUNTAINS.filter((m) => ["cypress", "whistler", "revelstoke"].includes(m.id)),
  });
}

import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";
import { LogoArt } from "@/components/LogoArt";
import type { MountainConfig } from "@/config/mountains";
import { CONDITION } from "@/lib/Conditions";
import type { DayForecast } from "@/lib/Daily";
import { fmt } from "@/lib/Format";
import { C, loadFonts } from "@/lib/OgImage";
import type { SnowNow } from "@/lib/SnowNow";

// Instagram cards for the daily "Rain or snow?" post: a cover with every
// region at a glance, then one card per region (or any list of hills) ranking
// the hills from snowiest to warmest. Built from each hill's daily forecast, the
// same one as the forecast card on its page. Served by app/social/rain-or-snow.

export const CARD_SIZE = { width: 1080, height: 1350 }; // Instagram's 4:5 portrait
const PAD = 64;

// Most hills one card holds; longer lists go over several cards.
export const ROWS_PER_CARD = 8;

export interface HillDay {
  m: MountainConfig;
  day: DayForecast;
  snow: SnowNow | undefined;
}

type Kind = "snow" | "mixed" | "rain" | "dry";

// What a day brings, in a few words, and the colour to show it in.
function dayVerdict({ day }: HillDay): { kind: Kind; text: string } {
  const { top, bottom } = day;
  if (top.snow > 0 && bottom.rain === 0) return { kind: "snow", text: "Snow all the way down" };
  if (top.snow > 0) return { kind: "mixed", text: "Snow up top, rain at the base" };
  if (top.rain > 0) return { kind: "rain", text: "Rain all the way up" };
  if (bottom.rain > 0) return { kind: "rain", text: "Rain at the base" };
  // Under a centimetre or millimetre anywhere: a dry day, or close to it.
  const label = CONDITION[day.condition].label;
  const wet = day.condition === "snow" || day.condition === "mixed" || day.condition === "rain";
  return { kind: "dry", text: wet ? `Light ${label.toLowerCase()}` : label };
}

const KIND_COLOUR: Record<Kind, string> = {
  snow: C.frost,
  mixed: C.wet,
  rain: C.rain,
  dry: C.ink2,
};

// Snowiest first: the lower the day's freezing level sits against the base, the
// more of the hill is below it.
export function rank(hills: HillDay[]) {
  const score = (h: HillDay) => (h.day.freezing.min + h.day.freezing.max) / 2 - h.m.lifts.bottom.elevation;
  return [...hills].sort((a, b) => score(a) - score(b));
}

// e.g. "Sunday, Dec 6", from the forecast's YYYY-MM-DD.
export const dayLabel = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-CA", {
    timeZone: "UTC",
    weekday: "long",
    month: "short",
    day: "numeric",
  });

function Card({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.bg,
        color: C.ink,
        fontFamily: "Archivo",
        padding: `64px ${PAD}px 56px`,
      }}
    >
      <LogoArt color="white" height={44} />
      <div style={{ fontFamily: "Archivo Condensed", fontSize: 104, fontWeight: 800, marginTop: 24, lineHeight: 1 }}>
        {title}
      </div>
      <div style={{ fontSize: 38, color: C.ink2, marginTop: 14 }}>{subtitle}</div>
      {children}
      <div style={{ display: "flex", marginTop: "auto", fontSize: 26, color: C.faint }}>
        Every hill, updated hourly: openpeaks.ca
      </div>
    </div>
  );
}

// `big` for short lists, so a card of a few hills isn't mostly empty.
function Row({ h, big }: { h: HillDay; big: boolean }) {
  const v = dayVerdict(h);
  const { day } = h;
  // The model floors the freezing level at sea level, so a day that reaches 0 m
  // reads "up to".
  const { min, max } = day.freezing;
  const freezing = min <= 0 ? `up to ${fmt(max)} m` : `${fmt(min)}–${fmt(max)} m`;
  const details = [
    day.top.snow > 0 ? `${day.top.snow} cm new up top` : null,
    day.bottom.rain > 0 ? `${day.bottom.rain} mm rain at base` : null,
    `freezing ${freezing}`,
  ].filter(Boolean);
  const text = details.join(" · ");
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        padding: big ? "34px 0" : "18px 0",
        borderTop: `2px solid ${C.line}`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ fontSize: big ? 52 : 40, fontWeight: 600 }}>{h.m.name}</div>
        <div style={{ fontSize: big ? 40 : 34, fontWeight: 600, color: KIND_COLOUR[v.kind] }}>{v.text}</div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: big ? 29 : 25,
          color: C.faint,
          marginTop: big ? 10 : 6,
        }}
      >
        <div>{text.charAt(0).toUpperCase() + text.slice(1)}</div>
        {h.snow && h.snow.cm > 0 && <div>{`${fmt(h.snow.cm)} cm snow depth`}</div>}
      </div>
    </div>
  );
}

// One region's (or a list's) hills, snowiest first.
export async function hillsCard(title: string, hills: HillDay[], date: string) {
  return render(
    <Card title="Rain or snow?" subtitle={`${title} · ${dayLabel(date)}`}>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 44 }}>
        {hills.map((h) => (
          <Row key={h.m.id} h={h} big={hills.length <= 4} />
        ))}
      </div>
    </Card>
  );
}

function Dot({ kind, size = 56 }: { kind: Kind; size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        background: kind === "dry" ? C.line : KIND_COLOUR[kind],
        border: kind === "dry" ? `3px solid ${C.faint}` : "none",
      }}
    />
  );
}

const LEGEND: [Kind, string][] = [
  ["snow", "Snow to the base"],
  ["mixed", "Snow up top, rain below"],
  ["rain", "Rain"],
  ["dry", "Dry"],
];

// The cover: each region with a dot per hill, snowiest first, and the day's
// count of each.
export async function coverCard(regions: { name: string; hills: HillDay[] }[], date: string) {
  const all = regions.flatMap((r) => r.hills.map(dayVerdict));
  const count = (k: Kind) => all.filter((v) => v.kind === k).length;
  const summary = [
    count("snow") && `snow to the base at ${count("snow")}`,
    count("mixed") && `snow up top at ${count("mixed")}`,
    count("rain") && `rain at ${count("rain")}`,
    count("dry") && `dry at ${count("dry")}`,
  ].filter(Boolean);
  const line = `${all.length} hills: ${summary.join(", ")}`;

  return render(
    <Card title="Rain or snow?" subtitle={dayLabel(date)}>
      <div style={{ fontSize: 34, color: C.ink2, marginTop: 10 }}>{line}</div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 64, gap: 44 }}>
        {regions.map((r) => (
          <div key={r.name} style={{ display: "flex", alignItems: "center" }}>
            <div style={{ width: 400, fontSize: 44, fontWeight: 600 }}>{r.name}</div>
            <div style={{ display: "flex", gap: 12 }}>
              {r.hills.map((h) => (
                <Dot key={h.m.id} kind={dayVerdict(h).kind} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "22px 40px", marginTop: 72 }}>
        {LEGEND.map(([kind, label]) => (
          <div key={kind} style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, color: C.ink2 }}>
            <Dot kind={kind} size={36} />
            {label}
          </div>
        ))}
      </div>
    </Card>
  );
}

const render = async (node: ReactElement) =>
  new ImageResponse(node, {
    ...CARD_SIZE,
    fonts: await loadFonts(),
    // Made on request for a post, so the CDN keeps it only briefly.
    headers: { "Cache-Control": "public, s-maxage=600" },
  });

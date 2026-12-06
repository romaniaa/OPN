import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";
import { LogoArt } from "@/components/LogoArt";
import type { MountainConfig } from "@/config/mountains";
import { mountainIconPaths } from "@/components/MountainIcon";
import {
  CONDITION,
  SNOW_LINE_OFFSET,
  conditionAt,
  extremes,
  verdict,
  vertical,
  type Condition,
  type Sky,
} from "@/lib/Conditions";
import type { DayForecast } from "@/lib/Daily";
import { fmt } from "@/lib/Format";
import { C, loadFonts } from "@/lib/OgImage";
import type { HillNow } from "@/lib/PlaceWeather";
import { tempAt } from "@/lib/Profile";
import {
  TREE_ASPECT,
  TREE_PATH,
  TREE_VIEWBOX,
  contours,
  placeTrees,
  polylinePath,
  rounded,
} from "@/lib/Sketch";
import type { SnowNow } from "@/lib/SnowNow";

// Instagram cards for the daily "Rain or snow?" post, served by
// app/social/rain-or-snow:
// - a cover with every region at a glance;
// - a region's (or any list's) cover, ranking its hills from snowiest to warmest
//   by their daily forecast (the forecast card on each hill's page);
// - a slide per hill: the hill's card from the region pages (its conditions now,
//   over the elevation diagram), with the day's forecast under it.

export const CARD_SIZE = { width: 1080, height: 1350 }; // Instagram's 4:5 portrait
const PAD = 72;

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
  if (top.snow > 0 && bottom.rain === 0)
    return { kind: "snow", text: "Snow all the way down" };
  if (top.snow > 0)
    return { kind: "mixed", text: "Snow up top, rain at the base" };
  if (top.rain > 0) return { kind: "rain", text: "Rain all the way up" };
  if (bottom.rain > 0) return { kind: "rain", text: "Rain at the base" };
  // Under a centimetre or millimetre anywhere: a dry day, or close to it.
  const label = CONDITION[day.condition].label;
  const wet =
    day.condition === "snow" ||
    day.condition === "mixed" ||
    day.condition === "rain";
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
  const score = (h: HillDay) =>
    (h.day.freezing.min + h.day.freezing.max) / 2 - h.m.lifts.bottom.elevation;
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

function Card({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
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
      <div
        style={{
          fontFamily: "Archivo Condensed",
          fontSize: 104,
          fontWeight: 800,
          marginTop: 24,
          lineHeight: 1,
        }}
      >
        {title}
      </div>
      <div style={{ fontSize: 38, color: C.ink2, marginTop: 14 }}>
        {subtitle}
      </div>
      {children}
      <div
        style={{
          display: "flex",
          marginTop: "auto",
          fontSize: 26,
          color: C.faint,
        }}
      >
        Every hill, updated hourly: openpeaks.ca
      </div>
    </div>
  );
}

// `big` for short lists, so a card of a few hills isn't mostly empty. Rows share
// the card's height between them.
function Row({ h, big }: { h: HillDay; big: boolean }) {
  const v = dayVerdict(h);
  const { day } = h;
  // The model floors the freezing level at sea level, so a day that reaches 0 m
  // reads "up to".
  const { min, max } = day.freezing;
  const freezing =
    min <= 0 ? `up to ${fmt(max)} m` : `${fmt(min)}–${fmt(max)} m`;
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
        justifyContent: "center",
        flex: 1,
        maxHeight: 190,
        padding: "12px 0",
        borderTop: `2px solid ${C.line}`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <div style={{ fontSize: big ? 52 : 40, fontWeight: 600 }}>
          {h.m.name}
        </div>
        <div
          style={{
            fontSize: big ? 40 : 34,
            fontWeight: 600,
            color: KIND_COLOUR[v.kind],
          }}
        >
          {v.text}
        </div>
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
        {h.snow && h.snow.cm > 0 && (
          <div>{`${fmt(h.snow.cm)} cm snow depth`}</div>
        )}
      </div>
    </div>
  );
}

type Part = { text: string; colour?: string };

const SUN = "#f2c94c"; // the "Clear" chip's colour

// "Ken, Lee and Mia".
const names = (hills: HillDay[]) => {
  const n = hills.map((h) => h.m.name);
  return n.length < 2
    ? n.join("")
    : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;
};

// A list's day in a line or two, in the style of the home page's headlines
// (components/Headline.tsx): the verdict in its colour, then the most new snow.
export function headline(hills: HillDay[]): Part[] {
  const n = hills.length;
  const of = (k: Kind) => hills.filter((h) => dayVerdict(h).kind === k);
  const where = (hs: HillDay[]) =>
    hs.length === n && n > 2
      ? "every hill"
      : hs.length <= 2
        ? names(hs)
        : `${hs.length} of ${n} hills`;
  const [snow, mixed, rain] = [of("snow"), of("mixed"), of("rain")];

  const parts: Part[] = snow.length
    ? [
        { text: "Snow to the base", colour: C.frost },
        { text: ` at ${where(snow)}.` },
      ]
    : mixed.length
      ? [
          { text: "Snow up top", colour: C.wet },
          { text: `, rain at the base at ${where(mixed)}.` },
        ]
      : rain.length
        ? [{ text: "Rain", colour: C.rain }, { text: ` at ${where(rain)}.` }]
        : [
            { text: "Dry", colour: SUN },
            { text: n > 2 ? " on every hill." : ` at ${names(hills)}.` },
          ];

  // Then the most new snow, or on a dry day the deepest snow on the ground.
  const lead = snow.length
    ? snow
    : mixed.length
      ? mixed
      : rain.length
        ? rain
        : hills;
  const named = parts.map((p) => p.text).join("");
  const at = (h: HillDay) =>
    n === 1 || named.includes(h.m.name) ? "" : ` at ${h.m.name}`;
  const most = [...hills].sort((a, b) => b.day.top.snow - a.day.top.snow)[0];
  const deepest = [...hills].sort(
    (a, b) => (b.snow?.cm ?? 0) - (a.snow?.cm ?? 0),
  )[0];
  if (most && most.day.top.snow >= 5) {
    parts.push(
      { text: lead.length > 1 || at(most) ? " Up to " : " " },
      { text: `${most.day.top.snow} cm`, colour: C.frost },
      { text: ` new${at(most) || " up top"}.` },
    );
  } else if (lead === hills && deepest?.snow?.cm) {
    parts.push(
      { text: n > 1 ? " Up to " : " " },
      { text: `${fmt(deepest.snow.cm)} cm`, colour: C.frost },
      { text: ` on the ground${at(deepest)}.` },
    );
  }

  // And when the rest of the list is dry, say so, so one snowy hill doesn't
  // read as a snowy region.
  const dry = of("dry");
  if (lead !== hills && dry.length && lead.length + dry.length === n) {
    parts.push({
      text: ` Dry at ${dry.length > 2 ? `the other ${dry.length}` : names(dry)}.`,
    });
  }
  return parts;
}

// One region's (or a list's) hills, snowiest first, under a headline for the
// whole list (`all`, when the card shows one page of it).
export async function hillsCard(
  title: string,
  hills: HillDay[],
  date: string,
  all = hills,
) {
  return render(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.bg,
        color: C.ink,
        fontFamily: "Archivo",
        padding: `60px ${PAD}px 52px`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <LogoArt color="white" height={44} />
        <div
          style={{
            fontFamily: "Archivo Condensed",
            fontWeight: 600,
            fontSize: 28,
            letterSpacing: "0.05em",
            color: C.faint,
            textTransform: "uppercase",
          }}
        >
          Rain or snow?
        </div>
      </div>
      <div
        style={{
          fontFamily: "Archivo Condensed",
          fontWeight: 600,
          fontSize: 30,
          letterSpacing: "0.04em",
          color: C.ink2,
          marginTop: 48,
        }}
      >
        {/* Capitalised here: the renderer spaces text-transformed words unevenly. */}
        {`${title} · ${dayLabel(date)}`.toUpperCase()}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          fontFamily: "Archivo Condensed",
          fontWeight: 800,
          fontSize: 66,
          lineHeight: 1.08,
          marginTop: 14,
        }}
      >
        {/* Word by word, so the lines wrap between words of differently coloured parts. */}
        {headline(all).flatMap((p, i) =>
          p.text.split(/(?<= )/).map((word, j) => (
            <span
              key={`${i}-${j}`}
              style={{ color: p.colour ?? C.ink, whiteSpace: "pre" }}
            >
              {word}
            </span>
          )),
        )}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          marginTop: 40,
          marginBottom: 28,
        }}
      >
        {hills.map((h) => (
          <Row key={h.m.id} h={h} big={hills.length <= 4} />
        ))}
      </div>
      <div style={{ display: "flex", fontSize: 26, color: C.faint }}>
        Every hill, updated hourly: openpeaks.ca
      </div>
    </div>,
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
export async function coverCard(
  regions: { name: string; hills: HillDay[] }[],
  date: string,
) {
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
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: 64,
          gap: 44,
        }}
      >
        {regions.map((r) => (
          <div key={r.name} style={{ display: "flex", alignItems: "center" }}>
            <div style={{ width: 400, fontSize: 44, fontWeight: 600 }}>
              {r.name}
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              {r.hills.map((h) => (
                <Dot key={h.m.id} kind={dayVerdict(h).kind} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "22px 40px",
          marginTop: 72,
        }}
      >
        {LEGEND.map(([kind, label]) => (
          <div
            key={kind}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 30,
              color: C.ink2,
            }}
          >
            <Dot kind={kind} size={36} />
            {label}
          </div>
        ))}
      </div>
    </Card>,
  );
}

// --- A hill's slide: its card from the region pages -------------------------

// The site's dark theme, for the parts of the card the share images don't use.
const S = {
  surface: "#13181d",
  line2: "#2f3840",
  muted: "#9aa7b5",
  tick: "#5f6e7b",
  scene: "#000000",
  ground: "rgba(0,0,0,0.45)",
  sun: "#f2c94c",
  partly: "#b8c4d0",
  cloud: "#aab6c2",
  fog: "#c4b8a8",
};

const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

// The condition chips' colours (CONDITION in lib/Conditions.ts, as Tailwind).
const CHIP: Record<Condition, { color: string; bg: string }> = {
  snow: { color: C.frost, bg: alpha(C.frost, 0.15) },
  mixed: { color: C.wet, bg: alpha(C.wet, 0.15) },
  rain: { color: C.rain, bg: alpha(C.rain, 0.15) },
  dry: { color: C.ink2, bg: alpha(C.ink, 0.1) },
  clear: { color: S.sun, bg: alpha(S.sun, 0.15) },
  partly: { color: S.partly, bg: alpha(S.partly, 0.15) },
  cloudy: { color: S.cloud, bg: alpha(S.cloud, 0.2) },
  fog: { color: S.fog, bg: alpha(S.fog, 0.15) },
};

const MONO = "IBM Plex Mono";
const CONDENSED = "Archivo Condensed";

// A trail-sign chip: condensed capitals with a solid edge in its colour.
function Chip({
  condition,
  size = 22,
}: {
  condition: Condition;
  size?: number;
}) {
  const c = CHIP[condition];
  return (
    <div
      style={{
        display: "flex",
        fontFamily: CONDENSED,
        fontWeight: 600,
        fontSize: size,
        letterSpacing: "0.05em",
        textTransform: "uppercase",
        color: c.color,
        background: c.bg,
        borderLeft: `3px solid ${c.color}`,
        padding: "3px 12px",
      }}
    >
      {CONDITION[condition].label}
    </div>
  );
}

function Figure({
  value,
  unit,
  size = 64,
}: {
  value: string;
  unit?: string;
  size?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        fontFamily: CONDENSED,
        lineHeight: 1.05,
      }}
    >
      <div style={{ fontSize: size, fontWeight: 700, color: C.ink }}>
        {value}
      </div>
      {unit && (
        <div style={{ fontSize: size * 0.45, color: S.muted, marginLeft: 4 }}>
          {unit}
        </div>
      )}
    </div>
  );
}

const Label = ({
  children,
  mono = false,
}: {
  children: ReactNode;
  mono?: boolean;
}) => (
  <div
    style={{
      fontFamily: mono ? MONO : "Archivo",
      fontSize: mono ? 21 : 22,
      color: S.muted,
    }}
  >
    {children}
  </div>
);

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 8 }}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}

// The elevation diagram (ElevationDiagram in components/ElevationVisualizer.tsx),
// drawn at a fixed size: rain, wet snow and snow bands, the ridge with its
// contours and trees, the freezing level, altimeter ticks and the labelled lifts.
function Diagram({
  m,
  fl,
  sky,
  width,
  height,
}: {
  m: MountainConfig;
  fl: number;
  sky: Sky;
  width: number;
  height: number;
}) {
  const { minElevation: min, maxElevation: max } = m;
  const pct = (e: number) =>
    ((Math.min(max, Math.max(min, e)) - min) / (max - min)) * 100;
  const X = (x: number) => (x / 100) * width;
  const Y = (h: number) => height - (h / 100) * height; // h: % from the bottom
  const px = (pts: [number, number][]) =>
    pts.map(([x, h]): [number, number] => [X(x), Y(h)]);

  const ridge = rounded(m.profile, pct);
  const back: [number, number][] = m.profile
    .map(([x, e]): [number, number] => [
      Math.min(100, Math.max(0, 100 - x * 0.9 - 4)),
      e - 90,
    ])
    .sort((a, b) => a[0] - b[0]);
  const snowLine = fl - SNOW_LINE_OFFSET;
  const ticks: number[] = [];
  for (let e = Math.ceil(min / 100) * 100; e <= max; e += 100) ticks.push(e);
  const scale = height / 384; // the site's diagram is 384 px tall
  const band = (from: number, to: number, colour: string) => (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: Y(to),
        height: Y(from) - Y(to),
        background: alpha(colour, 0.1),
      }}
    />
  );

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: width + 2,
        height: height + 2,
        background: S.scene,
        border: `1px solid ${S.line2}`,
        overflow: "hidden",
      }}
    >
      {band(0, pct(snowLine), C.rain)}
      {band(pct(snowLine), pct(fl), C.wet)}
      {band(pct(fl), 100, C.frost)}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        <path
          d={polylinePath(px(rounded(back, pct)), 1)}
          fill="none"
          stroke={m.color}
          strokeOpacity={0.22}
          strokeWidth={2}
        />
        <path
          d={`${polylinePath(px(ridge), 1)}L${width} ${height}L0 ${height}Z`}
          fill={S.ground}
          stroke={m.color}
          strokeOpacity={0.9}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        {contours(m.id, ridge).map((pts, k) => (
          <path
            key={k}
            d={polylinePath(px(pts), 1)}
            fill="none"
            stroke={m.color}
            strokeOpacity={0.2 - k * 0.03}
            strokeWidth={2}
          />
        ))}
        <line
          x1={0}
          x2={width}
          y1={Y(pct(fl))}
          y2={Y(pct(fl))}
          stroke="white"
          strokeOpacity={0.7}
          strokeWidth={2}
          strokeDasharray="8 6"
        />
        {ticks.map((e) => (
          <line
            key={e}
            x1={0}
            x2={e % 500 === 0 ? 18 : 9}
            y1={Y(pct(e))}
            y2={Y(pct(e))}
            stroke="white"
            strokeOpacity={0.4}
            strokeWidth={2}
          />
        ))}
      </svg>
      {placeTrees(m.id, ridge).map((t, i) => {
        const h = t.size * scale;
        return (
          <svg
            key={i}
            viewBox={TREE_VIEWBOX}
            width={h * TREE_ASPECT}
            height={h}
            style={{
              position: "absolute",
              left: X(t.x) - (h * TREE_ASPECT) / 2,
              top: Y(t.y) - h + 1,
              opacity: t.opacity,
            }}
          >
            <path
              d={TREE_PATH}
              fill={m.color}
              stroke={m.color}
              strokeWidth={0.6}
            />
          </svg>
        );
      })}
      {m.landmarks.map((l) => {
        const at = Y(Math.min(91, Math.max(9, pct(l.elevation))));
        return (
          <div
            key={l.name}
            style={{
              position: "absolute",
              left: 28,
              right: 16,
              top: at - 22,
              height: 44,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                background: "rgba(0,0,0,0.9)",
                padding: "6px 14px",
                fontSize: 24,
                gap: 10,
              }}
            >
              <div style={{ color: C.ink }}>{l.name}</div>
              <div
                style={{ fontFamily: MONO, color: S.muted }}
              >{`${fmt(l.elevation)} m`}</div>
            </div>
            {/* On a dark backing, so the ridge and trees don't show through. */}
            <div style={{ display: "flex", background: "rgba(0,0,0,0.9)" }}>
              <Chip condition={conditionAt(l.elevation, fl, sky)} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// "Sun 1 p.m." in the hill's time zone.
const hourLabel = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleString("en-CA", {
    timeZone,
    weekday: "short",
    hour: "numeric",
  });

export interface HillSlide {
  m: MountainConfig;
  now: HillNow;
  snow: SnowNow | undefined;
  day: DayForecast | undefined; // the day the post is for
  dayName: string; // "Today" or "Tomorrow"
}

export async function hillSlide({ m, now, snow, day, dayName }: HillSlide) {
  const { low, high } = extremes(m);
  const fl = now.freezingLevel;
  const inner = CARD_SIZE.width - 2 * 48 - 2 * 40 - 2; // card padding and border
  const temp = (e: number) =>
    `${Math.round(tempAt(now.profile, e) * 10) / 10}°`;
  const freezing = day
    ? day.freezing.min <= 0
      ? `up to ${fmt(day.freezing.max)} m`
      : `${fmt(day.freezing.min)}–${fmt(day.freezing.max)} m`
    : "–";

  return render(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.bg,
        color: C.ink,
        fontFamily: "Archivo",
        padding: "52px 48px 44px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <LogoArt color="white" height={40} />
        <div
          style={{
            fontFamily: CONDENSED,
            fontWeight: 600,
            fontSize: 28,
            letterSpacing: "0.05em",
            color: C.faint,
            textTransform: "uppercase",
          }}
        >
          Rain or snow?
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: 32,
          background: S.surface,
          border: `1px solid ${C.line}`,
          borderTop: `6px solid ${m.color}`,
          padding: "36px 40px 34px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <svg viewBox="0 0 24 18" width={40} height={30} fill={m.color}>
                {mountainIconPaths(m.id).map((d) => (
                  <path key={d} d={d} />
                ))}
              </svg>
              <div
                style={{
                  fontFamily: CONDENSED,
                  fontWeight: 800,
                  fontSize: 60,
                  letterSpacing: "0.03em",
                  textTransform: "uppercase",
                  lineHeight: 1,
                }}
              >
                {m.name}
              </div>
            </div>
            <div style={{ fontSize: 23, color: S.muted, marginTop: 10 }}>
              {`${fmt(low)}–${fmt(high)} m lifts · ${fmt(vertical(m))} m vertical`}
            </div>
            <div style={{ fontSize: 30, color: C.ink2, marginTop: 8 }}>
              {verdict(m, fl, now)}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
            }}
          >
            <Figure value={fmt(fl)} unit="m" size={72} />
            <div style={{ fontSize: 22, color: S.muted }}>Freezing level</div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 24,
            marginTop: 26,
            padding: "22px 0",
            borderTop: `1px solid ${S.line2}`,
            borderBottom: `1px solid ${S.line2}`,
          }}
        >
          <Stat label={`Top lift · ${fmt(high)} m`}>
            <Figure value={temp(high)} />
            <div style={{ display: "flex" }}>
              <Chip condition={conditionAt(high, fl, now)} />
            </div>
          </Stat>
          <Stat label={`Lowest lift · ${fmt(low)} m`}>
            <Figure value={temp(low)} />
            <div style={{ display: "flex" }}>
              <Chip condition={conditionAt(low, fl, now)} />
            </div>
          </Stat>
          {snow ? (
            <Stat label="Snow depth">
              <Figure value={fmt(snow.cm)} unit="cm" />
              <Label mono>
                {snow.new24 ? `+${snow.new24} cm in 24 h` : snow.where}
              </Label>
            </Stat>
          ) : (
            <div style={{ display: "flex", flex: 1 }} />
          )}
        </div>

        <div style={{ display: "flex", marginTop: 26 }}>
          <Diagram m={m} fl={fl} sky={now} width={inner} height={540} />
        </div>

        <div
          style={{ display: "flex", flexDirection: "column", marginTop: 24 }}
        >
          <div
            style={{
              fontFamily: CONDENSED,
              fontWeight: 600,
              fontSize: 24,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              color: C.ink2,
            }}
          >
            {day ? `${dayName}, ${dayLabel(day.date)}` : dayName}
          </div>
          <div style={{ display: "flex", gap: 24, marginTop: 10 }}>
            {(
              [
                ["New snow up top", day ? `${day.top.snow} cm` : "–"],
                ["Rain at the base", day ? `${day.bottom.rain} mm` : "–"],
                ["Freezing level", freezing],
              ] as const
            ).map(([label, value]) => (
              <Stat key={label} label={label}>
                <div style={{ fontFamily: MONO, fontSize: 30, color: C.ink }}>
                  {value}
                </div>
              </Stat>
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "auto",
          fontSize: 24,
          color: C.faint,
        }}
      >
        <div>{`Now: ${hourLabel(now.time, m.timeZone)}`}</div>
        <div>{`openpeaks.ca/${m.id}`}</div>
      </div>
    </div>,
  );
}

const render = async (node: ReactElement) =>
  new ImageResponse(node, {
    ...CARD_SIZE,
    fonts: await loadFonts(),
    // Made on request for a post, so the CDN keeps it only briefly.
    headers: {
      "Cache-Control": "public, s-maxage=600",
      // Made for posts, not search (robots.txt also keeps crawlers out of /social).
      "X-Robots-Tag": "noindex, nofollow",
    },
  });

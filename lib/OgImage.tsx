import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";
import { LogoArt } from "@/components/LogoArt";
import type { MountainConfig } from "@/config/mountains";
import type { ZoneConfig } from "@/config/zones";
import { PRECIP, PRECIP_THRESHOLD, extremes, precipAt, verdict } from "@/lib/Conditions";
import { isRated, type AvalancheForecast, type Danger } from "@/lib/Danger";
import { DANGER_STYLE } from "@/lib/DangerStyle";
import { fmt } from "@/lib/Format";
import type { HillNow } from "@/lib/PlaceWeather";
import { tempAt } from "@/lib/Profile";
import type { SnowNow } from "@/lib/SnowNow";

// Social preview images (the card shown when a link is shared). The home page's
// is a fixed picture of ridge outlines; each hill's and zone's shows its
// conditions when the image was made (app/og/[place]/route.tsx).

export const OG_SIZE = { width: 1200, height: 630 };

const W = 1200;
const PAD = 72;

// The dark theme's colours (app/globals.css), since the images have no CSS.
// Shared with the Instagram cards (lib/SocialImage.tsx), as are the fonts.
export const C = {
  bg: "#0a0d10",
  ink: "#e6edf3",
  ink2: "#c9d3dd",
  faint: "#7d8da1",
  line: "#232a31",
  frost: "#7dd3fc",
  wet: "#c4b5fd",
  rain: "#4f8bff",
};

export const PRECIP_COLOUR = { snow: "frost", mixed: "wet", rain: "rain" } as const;

// Ridge outline as a filled SVG path, scaled so every hill shares one
// elevation axis and their heights compare honestly.
function ridgePath(m: MountainConfig, x0: number, width: number, h: number, floor: number, top: number) {
  const y = (e: number) => h - ((e - floor) / (top - floor)) * h;
  const pts = m.profile.map(([x, e]) => `${x0 + (x / 100) * width},${y(e)}`);
  return `M${x0},${h} L${pts.join(" L")} L${x0 + width},${h} Z`;
}

// The elevation range a set of ridges is drawn over.
function ridgeRange(mountains: MountainConfig[]) {
  const es = mountains.flatMap((m) => m.profile.map(([, e]) => e));
  return { floor: Math.min(...es) - 100, top: Math.max(...es) + 50 };
}

// Shared frame: the dark card, the logo and the title, then the rest.
function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.bg,
        color: "white",
        fontFamily: "Archivo",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", padding: `56px ${PAD}px 0` }}>
        <LogoArt color="white" height={48} />
        <div
          style={{
            fontFamily: "Archivo Condensed",
            fontSize: title.length > 28 ? 64 : 88,
            fontWeight: 800,
            marginTop: 10,
            lineHeight: 1,
          }}
        >
          {title}
        </div>
      </div>
      {children}
    </div>
  );
}

// The site's typefaces, Archivo and IBM Plex Mono: static cuts in assets/fonts
// (OFL), since the renderer takes neither variable fonts nor woff2. Titles use the
// condensed cut the page headings use. Read once per server process.
let fonts: Promise<NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"]> | undefined;
export function loadFonts() {
  const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));
  fonts ??= Promise.all([
    font("Archivo-Regular.ttf"),
    font("Archivo-SemiBold.ttf"),
    font("Archivo-Condensed-SemiBold.ttf"),
    font("Archivo-Condensed-Bold.ttf"),
    font("Archivo-Condensed-ExtraBold.ttf"),
    font("IBMPlexMono-Regular.ttf"),
  ]).then(([regular, semibold, condensed600, condensed700, condensed800, mono]) => [
    { name: "Archivo", data: regular, weight: 400, style: "normal" },
    { name: "Archivo", data: semibold, weight: 600, style: "normal" },
    { name: "Archivo Condensed", data: condensed600, weight: 600, style: "normal" },
    { name: "Archivo Condensed", data: condensed700, weight: 700, style: "normal" },
    { name: "Archivo Condensed", data: condensed800, weight: 800, style: "normal" },
    // The site's instrument face for readings and labels.
    { name: "IBM Plex Mono", data: mono, weight: 400, style: "normal" },
  ]);
  return fonts;
}

// Cached at the CDN like the pages (their Cache-Control), rather than Next's
// default for route handlers (max-age=0), which sends every request to the server.
const image = async (node: ReactElement) =>
  new ImageResponse(node, {
    ...OG_SIZE,
    fonts: await loadFonts(),
    headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=20700" },
  });

// The home page's card: a title, a line under it, and ridge outlines.
export function ogImage({
  title,
  subtitle,
  mountains,
}: {
  title: string;
  subtitle: string;
  mountains: MountainConfig[];
}) {
  const h = 300;
  const { floor, top } = ridgeRange(mountains);
  const width = W / mountains.length;
  return image(
    <Frame title={title}>
      <div style={{ fontSize: 32, color: C.ink2, marginTop: 20, padding: `0 ${PAD}px` }}>
        {subtitle}
      </div>
      <svg width={W} height={h} viewBox={`0 0 ${W} ${h}`} style={{ marginTop: "auto" }}>
        {mountains.map((m, i) => (
          <path
            key={m.id}
            d={ridgePath(m, i * width, width, h, floor, top)}
            fill={m.color}
            fillOpacity={0.85}
          />
        ))}
      </svg>
    </Frame>
  );
}

// e.g. "Sun 10 a.m."
const hourLabel = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleString("en-CA", { timeZone, weekday: "short", hour: "numeric" });

const temp = (t: number) => `${Math.round(t)}°C`;

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ fontSize: 22, color: C.faint }}>{label}</div>
      <div style={{ display: "flex", alignItems: "baseline", marginTop: 4 }}>
        <div style={{ fontSize: 40, fontWeight: 600, color: C.ink }}>{value}</div>
        {note && <div style={{ fontSize: 24, color: C.ink2, marginLeft: 10 }}>{note}</div>}
      </div>
    </div>
  );
}

function Stats({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 56, marginTop: 28, padding: `0 ${PAD}px` }}>
      {children}
    </div>
  );
}

// The line under a stats row: when the numbers are from, and where.
function Footnote({ children }: { children: ReactNode }) {
  return (
    <div style={{ fontSize: 22, color: C.faint, marginTop: 20, padding: `0 ${PAD}px` }}>
      {children}
    </div>
  );
}

// A hill's card: rain or snow now, snow depth and temperatures, over its ridge
// with the freezing level drawn across it. Without weather it falls back to the
// plain card.
export function hillImage(m: MountainConfig, now: HillNow | undefined, snow: SnowNow | undefined) {
  if (!now) {
    return ogImage({
      title: m.fullName,
      subtitle: "Snow depth, freezing level, and rain or snow at every lift",
      mountains: [m],
    });
  }

  const { low, high } = extremes(m);
  const fl = now.freezingLevel;
  const dry = now.precipitation < PRECIP_THRESHOLD;
  const colour = dry ? C.ink2 : C[PRECIP_COLOUR[precipAt(high, fl)]];

  const h = 210;
  const { floor, top } = ridgeRange([m]);
  const lineY = h - ((fl - floor) / (top - floor)) * h;
  const showLine = lineY > 12 && lineY < h - 4;

  return image(
    <Frame title={m.fullName}>
      <div style={{ fontSize: 44, fontWeight: 600, color: colour, marginTop: 12, padding: `0 ${PAD}px` }}>
        {verdict(m, fl, now)}
      </div>
      <Stats>
        {snow && (
          <Stat
            label="Snow depth"
            value={`${fmt(snow.cm)} cm`}
            note={snow.new24 ? `+${snow.new24} cm in 24 h` : undefined}
          />
        )}
        <Stat label={`Top, ${fmt(high)} m`} value={temp(tempAt(now.profile, high))} />
        <Stat label={`Base, ${fmt(low)} m`} value={temp(tempAt(now.profile, low))} />
        <Stat label="Freezing level" value={`${fmt(fl)} m`} />
      </Stats>
      <Footnote>{`Weather ${hourLabel(now.time, m.timeZone)} · openpeaks.ca`}</Footnote>
      <div style={{ display: "flex", position: "relative", marginTop: "auto", height: h }}>
        <svg width={W} height={h} viewBox={`0 0 ${W} ${h}`}>
          <path d={ridgePath(m, 0, W, h, floor, top)} fill={m.color} fillOpacity={0.85} />
          {/* Satori takes only elements inside an <svg>, so no `cond && …` here. */}
          <line
            x1={0}
            x2={W}
            y1={lineY}
            y2={lineY}
            stroke="white"
            strokeOpacity={showLine ? 0.8 : 0}
            strokeWidth={3}
            strokeDasharray="14 10"
          />
        </svg>
        {showLine && (
          <div
            style={{
              position: "absolute",
              right: PAD,
              top: lineY - 34,
              fontSize: 22,
              color: "white",
            }}
          >
            0°C
          </div>
        )}
      </div>
    </Frame>
  );
}

const BANDS = [
  ["alp", "Alpine"],
  ["tln", "Treeline"],
  ["btl", "Below treeline"],
] as const;

// One of a row of three tiles: a small label over a large value.
function Tile({
  label,
  value,
  background = C.line,
  color = C.ink,
  border = "none",
}: {
  label: string;
  value: string;
  background?: string;
  color?: string;
  border?: string;
}) {
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        height: 150,
        padding: "18px 24px",
        borderRadius: 16,
        background,
        color,
        border,
      }}
    >
      <div style={{ fontSize: 24 }}>{label}</div>
      <div style={{ fontSize: 38, fontWeight: 600 }}>{value}</div>
    </div>
  );
}

function Tiles({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 20, marginTop: 24, padding: `0 ${PAD}px` }}>
      {children}
    </div>
  );
}

// An elevation band's danger, in the danger scale's colours.
function Band({ name, danger }: { name: string; danger: Danger }) {
  if (!isRated(danger)) return <Tile label={name} value={danger.display} />;
  const style = DANGER_STYLE[danger.value];
  return (
    <Tile
      label={name}
      value={style.label}
      background={style.hex}
      color={style.on}
      border={danger.value === "extreme" ? "3px solid #ef1c29" : "none"}
    />
  );
}

// Rain or snow and the temperature at one of a zone's heights, for days
// without a danger rating.
function Height({ elevation, now }: { elevation: number; now: HillNow }) {
  const dry = now.precipitation < PRECIP_THRESHOLD;
  const p = precipAt(elevation, now.freezingLevel);
  return (
    <Tile
      label={`${fmt(elevation)} m · ${temp(tempAt(now.profile, elevation))}`}
      value={dry ? "Dry" : PRECIP[p].label}
      color={dry ? C.ink2 : C[PRECIP_COLOUR[p]]}
    />
  );
}

// A zone's card: today's avalanche danger in each elevation band, then the
// freezing level and snow depth. When there's no rating for today it says why.
export function zoneImage(
  z: ZoneConfig,
  forecast: AvalancheForecast | undefined,
  now: HillNow | undefined,
  snow: SnowNow | undefined
) {
  const today = forecast?.status === "ok" && forecast.note == null ? forecast.days[0] : undefined;
  const status = !forecast
    ? "Avalanche forecast unavailable"
    : forecast.status === "none"
      ? "No current avalanche forecast"
      : (forecast.note ?? "No rating today");
  const when = today
    ? new Date(today.date).toLocaleDateString("en-CA", {
        timeZone: z.timeZone,
        weekday: "long",
        month: "short",
        day: "numeric",
      })
    : null;

  return image(
    <Frame title={z.fullName}>
      <div style={{ fontSize: 32, color: C.ink2, marginTop: 12, padding: `0 ${PAD}px` }}>
        {today ? `Avalanche danger, ${when}` : status}
      </div>
      {today ? (
        <Tiles>
          {BANDS.map(([key, name]) => (
            <Band key={key} name={name} danger={today[key]} />
          ))}
        </Tiles>
      ) : (
        now && (
          <Tiles>
            {z.heights.slice(0, 3).map((e) => (
              <Height key={e} elevation={e} now={now} />
            ))}
          </Tiles>
        )
      )}
      <Stats>
        {now && <Stat label="Freezing level" value={`${fmt(now.freezingLevel)} m`} />}
        {now && today && (
          <Stat label={`At ${fmt(z.top)} m`} value={temp(tempAt(now.profile, z.top))} />
        )}
        {snow && <Stat label="Snow depth" value={`${fmt(snow.cm)} cm`} note={snow.where} />}
      </Stats>
      <Footnote>
        {[
          forecast?.status === "ok" ? `Forecast: ${forecast.owner}` : null,
          now ? `Weather ${hourLabel(now.time, z.timeZone)}` : null,
          "openpeaks.ca",
        ]
          .filter(Boolean)
          .join(" · ")}
      </Footnote>
    </Frame>
  );
}

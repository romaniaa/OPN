import type { DangerLevel } from "@/lib/Danger";

// Kept apart from lib/Avalanche.ts (which uses server-only caching) so client
// components such as the nav drawer can use it.
// Colours of the North American Public Avalanche Danger Scale, so ratings read the
// way they do on Avalanche Canada's own forecasts. Full class strings for Tailwind.
// `hex` and `on` (the text colour on it) are for drawings without Tailwind, like
// the share images.
export const DANGER_STYLE: Record<
  DangerLevel,
  { cell: string; chip: string; label: string; hex: string; on: string }
> = {
  low: { cell: "bg-[#52ba4a] text-black", chip: "bg-[#52ba4a] text-black", label: "1 · Low", hex: "#52ba4a", on: "black" },
  moderate: { cell: "bg-[#fff300] text-black", chip: "bg-[#fff300] text-black", label: "2 · Moderate", hex: "#fff300", on: "black" },
  considerable: {
    cell: "bg-[#f79218] text-black",
    chip: "bg-[#f79218] text-black",
    label: "3 · Considerable",
    hex: "#f79218",
    on: "black",
  },
  high: { cell: "bg-[#ef1c29] text-white", chip: "bg-[#ef1c29] text-white", label: "4 · High", hex: "#ef1c29", on: "white" },
  extreme: {
    cell: "bg-[#1a1a1a] text-white outline outline-2 -outline-offset-2 outline-[#ef1c29]",
    chip: "bg-[#1a1a1a] text-white outline outline-1 outline-[#ef1c29]",
    label: "5 · Extreme",
    hex: "#1a1a1a",
    on: "white",
  },
};

import { ViewTransition, type ReactNode } from "react";
import { REGIONS } from "@/config/regions";
import { PLACES_BY_REGION } from "@/lib/Place";

// Transition types set on links: every page change slides, the current page off
// one side and the next one in from the other. "Forward" moves right through the
// site, "back" left. Navigations without a type (browser back and forward, which
// phones animate themselves, and refreshes) don't animate.
export const NAV_FORWARD = ["nav-forward"];
export const NAV_BACK = ["nav-back"];

const DIRECTIONAL = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
};

// Where a page sits: how deep (My hills, then the list pages, then a hill or
// zone) and, among pages as deep, its place in the tabs or the lists, so moving
// to the next region or hill along goes forward and to an earlier one goes back.
type Spot = [depth: number, order: number];
const LIST_PAGES = [...REGIONS.map((r) => `/${r.id}`), "/backcountry", "/hills", "/privacy", "/terms"];
const SPOTS = new Map<string, Spot>([
  ["/", [0, 0]],
  ...LIST_PAGES.map((path, i): [string, Spot] => [path, [1, 1 + i]]),
  ...PLACES_BY_REGION.flatMap((g) => g.places).map((p, i): [string, Spot] => [p.href, [2, i]]),
]);

const spot = (path: string) => SPOTS.get(path) ?? [1, SPOTS.size];

// The transition for going from one path to another: deeper is forward and
// shallower back; between pages as deep, later is forward and earlier back.
export function navTypes(from: string, to: string): string[] {
  const path = to.split(/[?#]/)[0] || "/";
  if (path === from) return [];
  const [fromDepth, fromOrder] = spot(from);
  const [toDepth, toOrder] = spot(path);
  if (toDepth !== fromDepth) return toDepth > fromDepth ? NAV_FORWARD : NAV_BACK;
  return toOrder > fromOrder ? NAV_FORWARD : NAV_BACK;
}

// Slides a page's content out and the next page's content in. It goes in each
// page.tsx, not the layout, since layouts stay mounted and never enter or exit.
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={DIRECTIONAL} exit={DIRECTIONAL} default="none">
      {children}
    </ViewTransition>
  );
}

// A block that appears on both the overview and a resort page. Blocks with the
// same name on the old and new page morph from one position into the other.
export function SharedTransition({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}

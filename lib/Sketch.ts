// Drawing helpers for the decorative line art (the hill diagrams and the map
// behind the page). Seeded, so a drawing looks the same on every render, on the
// server and in the browser.

// Small seeded random generator (mulberry32). Seeding it with a key (a hill's id)
// gives each its own scatter that stays put between renders and refreshes.
export function seeded(key: string) {
  let a = [...key].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 7);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = [number, number];

// The tree on the hill diagrams, a symbol drawn once per page
// (components/Sprites.tsx). Its viewBox is cropped to the drawing, so the foot
// of the trunk sits on the ground line.
export const TREE_ID = "opn-tree";
export const TREE_VIEWBOX = "0.6 0.3 68.01 116.6";
export const TREE_ASPECT = 68.01 / 116.6; // width per unit of height
// The tree itself: a trunk with four pairs of sweeping branches.
export const TREE_PATH =
  "M36.1,88.6c0-.5.7-.8,1-.4,3.8,4.7,9.1,8,15.8,9.8,4.6,1.2,8.9,1.5,11.5,1.5s2.5,0,2.6,0c1,0,1.7-1,1.6-1.9s-1-1.7-1.9-1.6c0,0-6.1.5-12.9-1.3-8.8-2.4-14.7-7.5-17.7-15.2v-19.1c0-.7.8-.9,1.2-.5,7.8,8.7,20.3,9.4,23.8,9.4s1,0,1,0c1,0,1.7-.9,1.7-1.9,0-1-.9-1.7-1.9-1.7-.2,0-19.9,1.1-25.8-14.5v-15.3c0-1.2,1.4-1.8,2.3-1,7.1,6.2,17,6.4,17.9,6.4h0c1,0,1.8-.8,1.8-1.8,0-1-.8-1.8-1.8-1.8h0c-.3,0-15.6-.1-20.2-12.2v-15.5c0-.7.8-1,1.3-.6,5.3,4.6,12.2,5.4,12.6,5.4,0,0,.1,0,.2,0,.9,0,1.7-.7,1.8-1.6.1-1-.6-1.9-1.6-2-.1,0-11.2-1.3-14.4-10,0,0,0,0,0,0,0,0,0,0,0,0,0-.1-.1-.2-.2-.3,0,0,0-.2-.2-.2,0,0,0,0,0,0,0,0-.2-.1-.2-.2,0,0-.2-.1-.3-.2,0,0,0,0,0,0,0,0,0,0,0,0,0,0-.2,0-.2,0-.1,0-.2,0-.3,0,0,0,0,0,0,0s0,0,0,0c-.1,0-.2,0-.3,0,0,0-.2,0-.3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0-.2.1-.2.2,0,0,0,0,0,0,0,0-.2,0-.2.2,0,0,0,0,0,0,0,0-.1.2-.2.2,0,0,0,0,0,0,0,0-.1.2-.2.3,0,0,0,0,0,0,0,0,0,0,0,0-3.2,8.7-14.2,10-14.4,10-1,.1-1.7,1-1.6,2,0,.9.9,1.6,1.8,1.6s.1,0,.2,0c.4,0,7.3-.8,12.6-5.4s1.3-.1,1.3.6v15.5c-4.7,12.1-20,12.2-20.2,12.2h0c-1.2,0-2.1,1.2-1.7,2.5s.9,1.1,1.7,1.1h0c.9,0,10.7-.2,17.9-6.4s2.3-.2,2.3,1v15.3c-5.9,15.5-25,14.6-25.8,14.5-1,0-1.8.7-1.9,1.7,0,1,.7,1.8,1.7,1.9,0,0,.4,0,1,0,3.6,0,16-.7,23.8-9.4s1.2-.2,1.2.5v19.1c-2.9,7.7-8.8,12.8-17.7,15.2-6.8,1.9-12.9,1.3-12.9,1.3-1,0-1.9.6-1.9,1.6s.6,1.9,1.6,1.9c.1,0,1.1,0,2.6,0,2.6,0,6.8-.2,11.5-1.5,6.8-1.8,12.2-5.2,15.9-10s.9-.1.9.3v27.2c0,.8.6,1.4,1.4,1.4h.7c.8,0,1.4-.6,1.4-1.4v-27Z";

// An open polyline with its corners rounded: each corner becomes a curve that
// starts up to `radius` back along both sides (half the side, on short ones, so
// neighbouring curves never overlap), sampled into points. On a line running
// left to right, x stays in order.
export function roundCorners(pts: Pt[], radius: number, samples = 6): Pt[] {
  if (pts.length < 3) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [p0, p1, p2] = [pts[i - 1], pts[i], pts[i + 1]];
    const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    if (d1 === 0 || d2 === 0) continue;
    const k1 = Math.min(radius, d1 / 2) / d1;
    const k2 = Math.min(radius, d2 / 2) / d2;
    const a: Pt = [p1[0] + (p0[0] - p1[0]) * k1, p1[1] + (p0[1] - p1[1]) * k1];
    const b: Pt = [p1[0] + (p2[0] - p1[0]) * k2, p1[1] + (p2[1] - p1[1]) * k2];
    for (let s = 0; s <= samples; s++) {
      const t = s / samples;
      const [u, v, w] = [(1 - t) ** 2, 2 * (1 - t) * t, t ** 2];
      out.push([u * a[0] + v * p1[0] + w * b[0], u * a[1] + v * p1[1] + w * b[1]]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// The line's y at x, on a polyline running left to right.
export function yAt(pts: Pt[], x: number) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
  }
  return pts[pts.length - 1][1];
}

// A polyline as compact SVG path data: an absolute start, then each step
// relative to the last ("l2-1 3 0…"), to `decimals` places, skipping repeats.
// Short relative numbers are about half the size of absolute ones and compress
// far better. Steps are taken between the rounded points, so rounding never
// accumulates along the line.
export function polylinePath(pts: Pt[], decimals = 0): string {
  const k = 10 ** decimals;
  const r = pts.map(([x, y]) => [Math.round(x * k), Math.round(y * k)]);
  const n = (v: number) => String(v / k);
  const steps: string[] = [];
  for (let i = 1; i < r.length; i++) {
    const dx = r[i][0] - r[i - 1][0];
    const dy = r[i][1] - r[i - 1][1];
    if (dx || dy) steps.push(`${n(dx)} ${n(dy)}`);
  }
  const d = `M${n(r[0][0])} ${n(r[0][1])}${steps.length ? `l${steps.join(" ")}` : ""}`;
  return d.replace(/ -/g, "-");
}

// The hill diagram's ridge, contour lines and trees (components/ElevationVisualizer.tsx,
// and the Instagram cards in lib/SocialImage.tsx), all in % of the diagram.

// How far back from each corner the ridge lines start to round, in % of the
// diagram.
const CORNER = 4;

// A profile ([x %, elevation m]) as a rounded line in the diagram: [x %, height %
// from the bottom].
export const rounded = (pts: [number, number][], pct: (m: number) => number) =>
  roundCorners(
    pts.map(([x, e]): [number, number] => [x, pct(e)]),
    CORNER
  );

// Contour lines below the ridge, like a topo map's: each its own line rather
// than a copy of the ridge. Further down they spread wider around the peak and
// smooth out, and each wanders on its own slow undulation, so neighbours bunch
// and spread apart. Every line stays a little below the one above it (and the
// ridge), so they never cross. Seeded per hill, so they're the same on every
// render. Heights are % from the bottom; x is % across.
const CONTOURS = 5;
const STEP = 1; // sample every 1% across

export function contours(key: string, ridge: [number, number][]): [number, number][][] {
  const rand = seeded(`${key}-contours`);
  const xs = Array.from({ length: 100 / STEP + 1 }, (_, i) => i * STEP);
  const top = xs.map((x) => yAt(ridge, x));
  const high = Math.max(...top);
  const low = Math.min(...top);
  const peak = xs[top.indexOf(high)];
  const gap = Math.max(4, (high - low) / 6); // average spacing between lines

  const lines: number[][] = [];
  let above = top;
  let drop = 0;
  for (let k = 1; k <= CONTOURS; k++) {
    drop += gap * (0.75 + rand() * 0.5);
    // Spread out from the peak: sample the ridge closer in than x.
    const spread = 1 + 0.07 * k;
    const wide = xs.map((x) => yAt(ridge, peak + (x - peak) / spread));
    // Smooth more the further down: a moving average over a wider window.
    const w = 1 + 2 * k;
    const smooth = wide.map((_, i) => {
      let sum = 0;
      let n = 0;
      for (let j = Math.max(0, i - w); j <= Math.min(wide.length - 1, i + w); j++) {
        sum += wide[j];
        n++;
      }
      return sum / n;
    });
    // Its own slow wander: two waves with random length and phase.
    const waves = [0, 1].map((n) => ({
      amp: gap * (n ? 0.1 : 0.22),
      len: n ? 18 + rand() * 14 : 45 + rand() * 40,
      phase: rand() * Math.PI * 2,
    }));
    const line = smooth.map((h, i) => {
      const wander = waves.reduce(
        (sum, v) => sum + v.amp * Math.sin((xs[i] / v.len) * Math.PI * 2 + v.phase),
        0
      );
      // Never closer than about a third of a gap to the line above.
      return Math.min(h - drop + wander, above[i] - gap * 0.35);
    });
    lines.push(line);
    above = line;
  }
  return lines.map((line) => line.map((h, i): [number, number] => [xs[i], h]));
}

export interface Tree {
  x: number; // % from the left
  y: number; // % from the bottom, where the trunk meets the ground
  size: number; // px tall
  opacity: number;
}

// Upper bounds per card; fewer may fit once the spacing check skips crowded spots.
const RIDGE_TREES = 5;
const SLOPE_TREES = 8;

// Trees on the ridge line, plus a scatter down the slope below it. Lower trees
// are nearer the viewer, so they're drawn larger and stronger. Trees too close
// to one already placed are skipped so the scatter doesn't clump.
export function placeTrees(key: string, ridge: [number, number][]): Tree[] {
  const rand = seeded(key);
  const trees: Tree[] = [];
  const clear = (x: number, y: number) =>
    trees.every((t) => Math.abs(t.x - x) > 5 || Math.abs(t.y - y) > 8);

  // Along the ridge, keeping clear of the elevation ticks on the left edge.
  for (let i = 0; i < 40 && trees.length < RIDGE_TREES; i++) {
    const x = 6 + rand() * 91;
    const y = yAt(ridge, x);
    if (clear(x, y)) trees.push({ x, y, size: 11 + rand() * 3, opacity: 0.8 });
  }

  // Down the slope: depth runs from just under the ridge (0) to the foot of the card (1).
  const ridgeCount = trees.length;
  for (let i = 0; i < 200 && trees.length < ridgeCount + SLOPE_TREES; i++) {
    const x = 6 + rand() * 91;
    const depth = 0.12 + rand() * 0.8;
    const y = yAt(ridge, x) * (1 - depth);
    if (y < 3 || !clear(x, y)) continue;
    trees.push({
      x,
      y,
      size: 11 + depth * 8 + rand() * 2,
      opacity: 0.45 + depth * 0.4,
    });
  }
  return trees;
}

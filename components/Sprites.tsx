"use client";

import { LogoSymbol } from "@/components/LogoArt";
import { TREE_ID, TREE_PATH, TREE_VIEWBOX } from "@/lib/Sketch";

// Drawings used many times over a page, defined once here as symbols and drawn
// with <use>, so their path data is sent once rather than at every use. The
// layout puts this at the top of every page. A client component, so the path
// data travels in a script every page shares (and the browser caches) rather
// than in each page's server payload.

export default function Sprites() {
  return (
    <svg aria-hidden="true" className="absolute h-0 w-0 overflow-hidden">
      <LogoSymbol />
      {/* The drawing's lines are fine, so at the small sizes it's drawn a
          hairline stroke in the same colour keeps them from fading out. Fill
          and stroke come from each use. */}
      <symbol id={TREE_ID} viewBox={TREE_VIEWBOX}>
        <path d={TREE_PATH} strokeWidth="0.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </symbol>
    </svg>
  );
}

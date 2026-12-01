"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";

// How long the alert stays open after the page shows it, before folding away.
const SHOW_FOR_MS = 2000;

// The snowfall banner on a list page when several places have an alert: it
// loads open, then folds down to its heading after a moment, so the folding
// shows that it opens again. Touching, hovering or focusing it first keeps it
// open, and once someone has opened or closed it themselves it stays as they
// left it (Next keeps visited pages mounted, so this effect runs again on back).
export default function SnowAlertAccordion({
  icon,
  summary,
  children,
}: {
  icon: ReactNode;
  summary: string; // "3 hills and 2 backcountry zones"
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const settled = useRef(false); // set once it has closed itself or been handled
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const panelId = useId();

  useEffect(() => {
    if (settled.current) return;
    timer.current = setTimeout(() => {
      settled.current = true;
      setOpen(false);
    }, SHOW_FOR_MS);
    return () => clearTimeout(timer.current);
  }, []);

  const keep = () => {
    settled.current = true;
    clearTimeout(timer.current);
  };

  return (
    <section
      role="status"
      onPointerEnter={keep}
      onFocus={keep}
      className="flex items-start gap-3 border border-line border-l-4 border-l-warm bg-warm/10 p-4"
    >
      {icon}
      <div className="min-w-0 flex-1">
        <h2>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => {
              keep();
              setOpen((o) => !o);
            }}
            className="flex w-full items-baseline gap-2 text-left"
          >
            {/* Matches the banner's heading in SnowAlert.tsx. */}
            <span className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-warm">
              Snowfall alert
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-ink-2">· {summary}</span>
            <svg
              viewBox="0 0 12 12"
              className={`h-3 w-3 shrink-0 self-center text-muted transition-transform duration-300 motion-reduce:transition-none ${
                open ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
            </svg>
          </button>
        </h2>
        {/* Rows from 1fr to 0fr folds it to nothing whatever its height. While
            closed it's inert, so its links drop out of the tab order. */}
        <div
          id={panelId}
          inert={!open}
          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-sheet motion-reduce:transition-none ${
            open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="mt-1 space-y-1 text-ink-2">{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

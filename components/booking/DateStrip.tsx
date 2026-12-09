"use client";

import { useEffect, useRef } from "react";
import { formatDateLabel } from "@/lib/format";

type Props = { dates: string[]; today: string; value: string; onChange(d: string): void };

/** Horizontally scrolling row of the bookable dates. */
export default function DateStrip({ dates, today, value, onChange }: Props) {
  const selected = useRef<HTMLButtonElement>(null);
  // Block body on purpose: newer browsers return a Promise from scrollIntoView, and an effect must return nothing.
  useEffect(() => {
    selected.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [value]);

  return (
    <div role="group" aria-label="Date" className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
      {dates.map((d) => {
        const { day, date } = formatDateLabel(d, today);
        const on = d === value;
        return (
          <button
            key={d}
            ref={on ? selected : undefined}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(d)}
            className={`flex min-h-14 w-20 shrink-0 snap-start flex-col items-center justify-center rounded-2xl border text-sm transition ${
              on ? "border-olive bg-olive text-paper" : "border-line bg-paper hover:border-olive"
            }`}
          >
            <span className={on ? "text-paper/80" : "text-muted"}>{day}</span>
            <span className="font-semibold">{date}</span>
          </button>
        );
      })}
    </div>
  );
}

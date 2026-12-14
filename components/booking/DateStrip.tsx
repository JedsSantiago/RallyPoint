"use client";

import { useEffect, useRef } from "react";
import { formatDateLabel } from "@/lib/format";

type Props = { dates: string[]; today: string; value: string; onChange(d: string): void };

/** Horizontally scrolling row of the bookable dates: weekday, day number, month. */
export default function DateStrip({ dates, today, value, onChange }: Props) {
  const selected = useRef<HTMLButtonElement>(null);
  // Block body on purpose: newer browsers return a Promise from scrollIntoView, and an effect must return nothing.
  useEffect(() => {
    selected.current?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [value]);

  return (
    <div
      role="group"
      aria-label="Date"
      className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:scroll-px-0 lg:gap-2.5 lg:px-0"
    >
      {dates.map((d) => {
        const { day, date } = formatDateLabel(d, today);
        const [month, num] = date.split(" ");
        const on = d === value;
        return (
          <button
            key={d}
            ref={on ? selected : undefined}
            type="button"
            aria-pressed={on}
            aria-label={`${day}, ${date}`}
            onClick={() => onChange(d)}
            className={`flex h-[79px] w-[67px] shrink-0 snap-start flex-col items-center justify-center rounded-[14px] border transition lg:h-[88px] lg:w-[76px] lg:rounded-[16px] ${
              on ? "border-olive bg-olive text-paper" : "border-line bg-paper hover:border-olive"
            }`}
          >
            <span className={`text-[13px] lg:text-[12px] ${on ? "text-paper/85" : "text-muted"}`}>{day}</span>
            <span className="font-serif text-[26px] leading-[1.15] lg:text-[27px]">{num}</span>
            <span className={`text-[11px] ${on ? "text-paper/85" : "text-muted"}`}>{month}</span>
          </button>
        );
      })}
    </div>
  );
}

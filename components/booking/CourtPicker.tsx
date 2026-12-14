"use client";

import CourtArt from "@/components/CourtArt";
import { CLUB } from "@/lib/config";
import { formatDuration } from "@/lib/format";
import type { Row, RowStatus } from "@/lib/slots";

type Props = {
  courts: readonly { id: string; name: string }[];
  rows: Record<string, Row[]>;
  value: string | null;
  onChange(id: string): void;
};

const cell: Record<RowStatus, string> = { free: "bg-linen", booked: "bg-clay", past: "bg-linen opacity-40", selected: "bg-olive" };

/** One card per court: court art, hours free, and a mini bar of the day (clay = booked, olive = your hours). */
export default function CourtPicker({ courts, rows, value, onChange }: Props) {
  return (
    <div role="group" aria-label="Court" className="grid grid-cols-2 gap-3">
      {courts.map((c) => {
        const free = rows[c.id].filter((r) => r.status === "free" || r.status === "selected").length;
        const on = c.id === value;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            disabled={free === 0}
            onClick={() => onChange(c.id)}
            className={`rounded-[20px] border p-[11px] text-left transition disabled:cursor-not-allowed disabled:opacity-60 lg:rounded-[18px] lg:p-[10px] ${
              on ? "border-olive bg-olive text-paper" : "border-line bg-paper enabled:hover:border-olive"
            }`}
          >
            <span className={`block rounded-[12px] px-[11px] py-0.5 lg:rounded-[10px] lg:py-px ${on ? "bg-olive-deep" : "bg-sand"}`}>
              <CourtArt tone={on ? "olive" : "linen"} />
            </span>
            <span className="mt-3 flex items-baseline justify-between gap-2 px-1">
              <span className="font-serif text-[20px] leading-tight">{c.name}</span>
              <span className={`shrink-0 text-[12px] ${on ? "text-paper/85" : "text-muted"}`}>
                {free === 0 ? "Fully booked" : `${formatDuration(free * CLUB.slotMinutes)} free`}
              </span>
            </span>
            <span className={`mt-2.5 flex gap-[3px] rounded-full p-[3px] lg:mt-2 ${on ? "bg-paper" : "bg-sand"}`} aria-hidden="true">
              {rows[c.id].map((r) => (
                <span key={r.start} className={`h-[7px] flex-1 rounded-[2px] lg:h-[6px] ${cell[r.status]}`} />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

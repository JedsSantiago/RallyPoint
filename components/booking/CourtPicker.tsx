"use client";

import { CLUB } from "@/lib/config";
import { formatDuration } from "@/lib/format";
import type { Row } from "@/lib/slots";

type Props = {
  courts: readonly { id: string; name: string }[];
  rows: Record<string, Row[]>;
  value: string | null;
  onChange(id: string): void;
};

const cell = { free: "bg-line", booked: "bg-clay", past: "bg-line opacity-40", selected: "bg-olive" } as const;

/** One card per court with how much is free and a mini bar of the day (clay = booked). */
export default function CourtPicker({ courts, rows, value, onChange }: Props) {
  return (
    <div role="group" aria-label="Court" className="grid grid-cols-2 gap-3">
      {courts.map((c) => {
        const free = rows[c.id].filter((r) => r.status === "free").length;
        const on = c.id === value;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            disabled={free === 0}
            onClick={() => onChange(c.id)}
            className={`rounded-2xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
              on ? "border-olive bg-olive text-paper" : "border-line bg-paper enabled:hover:border-olive"
            }`}
          >
            <span className="block font-semibold">{c.name}</span>
            <span className={`block text-sm ${on ? "text-paper/80" : "text-muted"}`}>
              {free === 0 ? "Fully booked" : `${formatDuration(free * CLUB.slotMinutes)} free`}
            </span>
            <span className="mt-3 flex gap-0.5 rounded-md bg-paper p-1" aria-hidden="true">
              {rows[c.id].map((r) => (
                <span key={r.start} className={`h-2 flex-1 rounded-sm ${cell[r.status]}`} />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

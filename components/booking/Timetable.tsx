"use client";

import { formatSlot } from "@/lib/format";
import type { Row, RowStatus } from "@/lib/slots";

type Props = { rows: Row[]; onTap(hourStart: number): void; emptyText: string | null };

const style: Record<RowStatus, string> = {
  free: "bg-paper text-ink hover:bg-sand",
  selected: "bg-olive text-paper font-semibold",
  booked: "bg-clay/25 text-clay line-through",
  past: "bg-line/60 text-muted",
};

/** Hour-by-hour timetable. Each row shows only its time; state is colour (+ line-through for booked). */
export default function Timetable({ rows, onTap, emptyText }: Props) {
  return (
    <div>
      <p className="text-sm text-muted">Tap a start time, then a later time to book up to 3 hours.</p>
      <div className="mt-2 flex gap-4 text-xs text-muted" aria-hidden="true">
        <span className="flex items-center gap-1.5"><i className="size-3 rounded-sm border border-line bg-paper" />Free</span>
        <span className="flex items-center gap-1.5"><i className="size-3 rounded-sm bg-clay/25" />Booked</span>
        <span className="flex items-center gap-1.5"><i className="size-3 rounded-sm bg-olive" />Selected</span>
      </div>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line">
        {rows.map((r) => {
          const slot = formatSlot(r.start, r.end);
          const tappable = r.status === "free" || r.status === "selected";
          return (
            <li key={r.start}>
              <button
                type="button"
                disabled={!tappable}
                aria-pressed={r.status === "selected"}
                aria-label={`${slot}, ${r.status}`}
                onClick={() => onTap(r.start)}
                className={`block min-h-12 w-full px-4 text-left transition disabled:cursor-not-allowed ${style[r.status]}`}
              >
                {slot}
              </button>
            </li>
          );
        })}
      </ul>
      {emptyText && <p className="mt-3 text-sm text-muted">{emptyText}</p>}
    </div>
  );
}

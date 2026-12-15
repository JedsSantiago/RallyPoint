"use client";

import { formatSlot } from "@/lib/format";
import type { Row, RowStatus } from "@/lib/slots";

type Props = { rows: Row[]; onTap(hourStart: number): void; emptyText: string | null };

const style: Record<RowStatus, string> = {
  free: "bg-paper text-ink hover:bg-sand",
  selected: "bg-olive font-semibold text-paper",
  booked: "bg-clay text-paper",
  past: "bg-line/50 text-muted",
};

/** Hour-by-hour timetable. Each row shows only its time; its state is its colour (and its aria-label). */
export default function Timetable({ rows, onTap, emptyText }: Props) {
  return (
    <div>
      <p className="text-[15px] leading-snug text-muted lg:text-[13px]">Tap a start time, then an end time. Tap a selected hour to remove it.</p>
      <div className="mt-3 flex gap-4 text-[13px] text-muted lg:text-[12px]" aria-hidden="true">
        <span className="flex items-center gap-1.5"><i className="size-[11px] rounded-[3px] border border-muted/45 bg-paper" />Free</span>
        <span className="flex items-center gap-1.5"><i className="size-[11px] rounded-[3px] bg-clay" />Booked</span>
        <span className="flex items-center gap-1.5"><i className="size-[11px] rounded-[3px] bg-olive" />Selected</span>
      </div>
      <ul aria-label="Hours" className="mt-4 overflow-hidden rounded-[20px] border border-line lg:mt-3 lg:rounded-[18px]">
        {rows.map((r) => {
          const slot = formatSlot(r.start, r.end);
          const tappable = r.status === "free" || r.status === "selected";
          return (
            <li key={r.start} className="border-t border-line first:border-t-0">
              <button
                type="button"
                disabled={!tappable}
                aria-pressed={r.status === "selected"}
                aria-label={`${slot}, ${r.status}`}
                onClick={() => onTap(r.start)}
                className={`flex h-[53px] w-full items-center justify-center text-[16px] transition disabled:cursor-not-allowed lg:h-12 lg:text-[15px] ${style[r.status]}`}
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

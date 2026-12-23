import { useState } from "react";
import type { Booking } from "@/lib/bookings";
import { formatDuration, formatMoney, formatTime } from "@/lib/format";
import type { Market } from "@/lib/market";
import { amount } from "@/lib/report";

type Entry = Booking & { courtName: string };
type Props = { m: Market; entries: Entry[]; nowMinute: number; onView(b: Booking): void };

const FILTERS = {
  All: () => true,
  Unpaid: (b: Booking) => b.kind !== "block" && !b.paid,
  Paid: (b: Booking) => b.kind !== "block" && !!b.paid,
};
// The same colours as the calendar and its legend.
const mark = (b: Booking) => (b.kind === "block" ? "bg-clay" : b.kind === "event" ? "bg-ball" : b.source ? "border border-olive bg-linen" : "bg-olive");

/** The day's entries under their start times. On today's list, what has finished folds away at the end. */
export default function BookingList({ m, entries, nowMinute, onView }: Props) {
  const [filter, setFilter] = useState<keyof typeof FILTERS>("All");
  const shown = entries.filter(FILTERS[filter]);
  const finished = shown.filter((b) => b.end <= nowMinute);
  const coming = shown.filter((b) => b.end > nowMinute);

  const groups = (list: Entry[]) =>
    [...new Set(list.map((b) => b.start))].map((start) => (
      <section key={start} className="border-t border-line first:border-t-0">
        <h3 className="px-4 pb-1 pt-3 font-serif text-[17px]">{formatTime(start)}</h3>
        <ul className="pb-2">
          {list.filter((b) => b.start === start).sort((a, b) => a.courtName.localeCompare(b.courtName, undefined, { numeric: true })).map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => onView(b)} className="flex min-h-11 w-full items-center gap-3 px-4 py-1.5 text-left hover:bg-sand">
                <i aria-hidden="true" className={`h-8 w-1.5 shrink-0 rounded-full ${mark(b)}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold leading-tight">{b.guest.name}</span>
                  <span className="block truncate text-[13px] text-muted">
                    {b.courtName} · {formatDuration(b.end - b.start)}
                    {b.event && ` · ${b.event.players.length} of ${b.event.spots} joined`}
                    {b.checkedIn && " · Checked in"}
                  </span>
                </span>
                <span className="shrink-0 text-right text-[13px] leading-tight">
                  {b.kind === "block" ? (
                    <span className="text-muted">Blocked</span>
                  ) : (
                    <>
                      <span className="block tabular-nums">{formatMoney(amount(b), m)}</span>
                      <span className={b.paid ? "text-muted" : "font-semibold text-clay"}>{b.paid ? "Paid" : "Unpaid"}</span>
                    </>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    ));

  return (
    <section aria-label="Bookings" className="mt-8 lg:mt-0">
      <h2 className="mb-3 text-[15px] font-semibold">Booking list</h2>
      <div role="group" aria-label="Show" className="mb-3 grid grid-cols-3 gap-1 rounded-full border border-line bg-paper p-1">
        {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((f) => (
          <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)} className={`h-11 rounded-full text-[14px] font-semibold transition lg:h-9 ${f === filter ? "bg-olive text-paper" : "text-muted hover:bg-sand"}`}>
            {f} <span className="font-normal tabular-nums">{entries.filter(FILTERS[f]).length}</span>
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-[20px] border border-line bg-paper">
        <div className="lg:max-h-[730px] lg:overflow-y-auto lg:[scrollbar-color:var(--color-line)_transparent] lg:[scrollbar-width:thin]">
          {coming.length === 0 && (
            <p className="px-4 py-8 text-center text-[14px] text-muted">{shown.length ? "Everything here has finished." : filter === "All" ? "Nothing booked yet." : `No ${filter.toLowerCase()} bookings.`}</p>
          )}
          {groups(coming)}
          {finished.length > 0 && (
            <details className="group border-t border-line">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-[14px] font-semibold text-muted hover:bg-sand [&::-webkit-details-marker]:hidden">
                Finished today ({finished.length})
                <span className="text-olive underline underline-offset-4 group-open:hidden">Show</span>
                <span className="hidden text-olive underline underline-offset-4 group-open:inline">Hide</span>
              </summary>
              {groups(finished)}
            </details>
          )}
        </div>
      </div>
    </section>
  );
}

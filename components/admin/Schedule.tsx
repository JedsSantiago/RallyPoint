import BookingList from "@/components/admin/BookingList";
import type { Open } from "@/components/admin/EntryDialog";
import { primary, Stats } from "@/components/admin/ui";
import DateStrip from "@/components/booking/DateStrip";
import { Plus } from "@/components/icons";
import { blockedDay, dayBookings, type Booking } from "@/lib/bookings";
import { clubNowMinutes } from "@/lib/clock";
import { CLUB } from "@/lib/config";
import { formatLongDate, formatMoney, formatSlot, formatTime } from "@/lib/format";
import type { Market } from "@/lib/market";
import { report } from "@/lib/report";
import type { Settings } from "@/lib/settings";
import { overlaps } from "@/lib/slots";

type Props = { m: Market; s: Settings; now: Date; dates: string[]; date: string; onDate(d: string): void; onOpen(o: Open): void };

const look = (b: Booking) =>
  b.kind === "block" ? "border-clay bg-clay text-paper" : b.kind === "event" ? "border-ball bg-cream text-ink" : b.source ? "border-olive bg-linen text-ink" : "border-olive bg-olive text-paper";

/** What a booking still needs from staff, in words. */
const state = (b: Booking) =>
  b.kind === "block" ? "Blocked" : b.event ? `${b.event.players.length} of ${b.event.spots} joined` : `${b.paid ? "Paid" : "Unpaid"}${b.checkedIn ? " · Checked in" : ""}`;

/** One day across every court, with the day's list beside it. */
export default function Schedule({ m, s, now, dates, date, onDate, onOpen }: Props) {
  const nowMinute = date === dates[0] ? clubNowMinutes(now, m) : -1;
  const byCourt = s.courts.map((c) => ({ ...c, entries: dayBookings(date, c.id, m), blocked: blockedDay(date, c.id, m) }));
  const all = byCourt.flatMap((c) => c.entries.map((b) => ({ ...b, courtName: c.name }))).sort((a, b) => a.start - b.start);
  const bookings = all.filter((b) => !b.kind);
  const totals = report([date], m);

  // Bookings made before the hours changed still show.
  const from = Math.min(s.openMinute, ...all.map((b) => b.start));
  const to = Math.max(s.closeMinute, ...all.map((b) => b.end));
  const rowOf = (t: number) => (t - from) / CLUB.slotMinutes + 2;
  const hours = Array.from({ length: (to - from) / CLUB.slotMinutes }, (_, i) => from + i * CLUB.slotMinutes);
  const view = (b: Booking) => onOpen({ view: b.id, courtId: b.courtId, date: b.date });

  const firstFree = () => {
    for (const c of byCourt) {
      if (!c.open || c.blocked) continue;
      const start = hours.find((t) => t >= s.openMinute && t + 60 <= s.closeMinute && t + 60 > nowMinute && !c.entries.some((b) => overlaps(b, { start: t, end: t + 60 })));
      if (start !== undefined) return { courtId: c.id, start };
    }
    return { courtId: s.courts[0].id, start: s.openMinute };
  };

  return (
    <>
      <DateStrip dates={dates} today={dates[0]} value={date} onChange={onDate} />
      <div className="mb-4 mt-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-serif text-[32px] leading-none tracking-[-0.02em] lg:text-[44px]">{formatLongDate(date)}</h1>
        <button type="button" className={primary} onClick={() => onOpen({ add: "booking", date, ...firstFree() })}>
          <Plus className="size-4" /> Add booking
        </button>
      </div>
      <Stats
        items={[
          ["Bookings", String(bookings.length)],
          ["Court hours used", `${totals.occupancy}%`],
          ["Expected sales", formatMoney(totals.total, m)],
          ["Still to collect", formatMoney(totals.unpaid, m)],
        ]}
      />

      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
        <section aria-label="Calendar">
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
            {[["bg-olive", "Website"], ["bg-linen border border-olive", "Added by staff"], ["bg-cream", "Event"], ["bg-clay", "Blocked"]].map(([c, t]) => (
              <span key={t} className="flex items-center gap-1.5"><i className={`size-[11px] rounded-[3px] ${c}`} />{t}</span>
            ))}
            <span>Tap a free hour to add to it.</span>
          </div>
          <div className="overflow-x-auto rounded-[20px] border border-line bg-paper">
            <div className="grid gap-px p-2" style={{ gridTemplateColumns: `48px repeat(${s.courts.length}, minmax(68px, 1fr))`, gridTemplateRows: `auto repeat(${hours.length}, 46px)` }}>
              {byCourt.map((c, i) => (
                <div key={c.id} style={{ gridColumn: i + 2, gridRow: 1 }} className="truncate px-1 pb-2 pt-1 text-center font-serif text-[16px]">
                  {c.name}
                  {(!c.open || c.blocked) && <span className="block truncate font-sans text-[11px] text-clay">{c.open ? c.blocked?.reason : "Closed"}</span>}
                </div>
              ))}
              {hours.map((t) => (
                <div key={t} style={{ gridColumn: 1, gridRow: rowOf(t) }} className="pr-1 pt-1 text-right text-[11px] text-muted">
                  {formatTime(t).replace(":00", "")}
                </div>
              ))}
              {byCourt.flatMap((c, i) =>
                hours
                  .filter((t) => !c.entries.some((b) => overlaps(b, { start: t, end: t + 60 })))
                  .map((t) => {
                    const off = !c.open || !!c.blocked || t < s.openMinute || t + 60 > s.closeMinute || t + 60 <= nowMinute;
                    return (
                      <button
                        key={`${c.id}${t}`}
                        type="button"
                        disabled={off}
                        aria-label={`${c.name}, ${formatSlot(t, t + 60)}, ${c.blocked ? "blocked" : off ? "not available" : "free"}`}
                        onClick={() => onOpen({ add: "booking", date, courtId: c.id, start: t })}
                        style={{ gridColumn: i + 2, gridRow: rowOf(t) }}
                        className={`m-px rounded-[8px] ${c.blocked ? "bg-clay" : off ? "bg-line/40" : "bg-sand/60 hover:bg-linen"}`}
                      />
                    );
                  }),
              )}
              {byCourt.flatMap((c, i) =>
                c.entries.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    data-entry={b.id}
                    onClick={() => view(b)}
                    aria-label={`${b.guest.name}, ${c.name}, ${formatSlot(b.start, b.end)}, ${state(b)}`}
                    style={{ gridColumn: i + 2, gridRow: `${rowOf(b.start)} / ${rowOf(b.end)}` }}
                    className={`m-px flex min-w-0 flex-col justify-center overflow-hidden rounded-[8px] border px-1.5 text-left text-[12px] leading-tight transition hover:brightness-95 ${look(b)}`}
                  >
                    <span className="truncate font-semibold">{b.guest.name}</span>
                    <span className="truncate">{b.checkedIn ? "Checked in" : state(b)}</span>
                  </button>
                )),
              )}
            </div>
          </div>
        </section>

        <BookingList m={m} entries={all} nowMinute={nowMinute} onView={view} />
      </div>
    </>
  );
}

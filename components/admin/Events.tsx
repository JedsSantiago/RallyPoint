import type { Open } from "@/components/admin/EntryDialog";
import { primary } from "@/components/admin/ui";
import { Plus } from "@/components/icons";
import { dayBookings } from "@/lib/bookings";
import { formatLongDate, formatMoney, formatSlot } from "@/lib/format";
import type { Market } from "@/lib/market";
import type { Settings } from "@/lib/settings";

type Props = { m: Market; s: Settings; now: Date; dates: string[]; onOpen(o: Open): void };

/** Open play, clinics and other events in the booking window. */
export default function Events({ m, s, now, dates, onOpen }: Props) {
  const events = dates.flatMap((d) => s.courts.flatMap((c) => dayBookings(d, c.id, m, undefined, now).flatMap((b) => (b.event ? [{ b, e: b.event, court: c.name }] : []))));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[32px] leading-none lg:text-[44px]">Events</h1>
          <p className="mt-2 text-muted">Open play and clinics. Each one holds its court, so players can’t book over it.</p>
        </div>
        <button type="button" className={primary} onClick={() => onOpen({ add: "event", date: dates[1], courtId: (s.courts.find((c) => c.open) ?? s.courts[0]).id, start: s.openMinute })}>
          <Plus className="size-4" /> Add event
        </button>
      </div>
      {events.length === 0 && <p className="rounded-[16px] border border-dashed border-muted/40 px-4 py-8 text-center text-muted">No events in the next {dates.length} days.</p>}
      <ul className="grid gap-3 lg:grid-cols-2">
        {events.map(({ b, e, court }) => (
          <li key={b.id}>
            <button type="button" onClick={() => onOpen({ view: b.id, date: b.date, courtId: b.courtId })} className="flex w-full items-center justify-between gap-4 rounded-[18px] border border-line bg-paper p-4 text-left transition hover:border-olive">
              <span className="min-w-0">
                <span className="block truncate font-serif text-[20px]">{b.guest.name}</span>
                <span className="block text-[14px] text-muted">{formatLongDate(b.date)}, {formatSlot(b.start, b.end)} · {court}</span>
              </span>
              <span className="shrink-0 text-right text-[14px]">
                <span className="block font-semibold">{e.players.length} of {e.spots}</span>
                <span className="text-muted">{formatMoney(e.fee, m)} each</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useState, useSyncExternalStore } from "react";
import CourtPicker from "@/components/booking/CourtPicker";
import DateStrip from "@/components/booking/DateStrip";
import GuestForm from "@/components/booking/GuestForm";
import Summary from "@/components/booking/Summary";
import Timetable from "@/components/booking/Timetable";
import { saveBooking, takenRanges } from "@/lib/bookings";
import type { Guest } from "@/lib/guest";
import { CLUB } from "@/lib/config";
import { formatDuration, formatLongDate, formatPeso, formatSlot } from "@/lib/format";
import { bookableDates, defaultDate, manilaNowMinutes, manilaToday } from "@/lib/manila";
import { priceCentavos, reconcileSelection, tapHour, timetableRows, type Avail, type Range } from "@/lib/slots";

type Step = "pick" | "details";

function Heading({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 font-semibold">
      <span className="flex size-6 items-center justify-center rounded-full bg-ink text-xs text-paper">{n}</span>
      {children}
    </h2>
  );
}

export function BookingSkeleton() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-6" aria-busy="true">
      <div className="h-6 w-32 animate-pulse rounded bg-line" />
      <div className="mt-6 h-14 animate-pulse rounded-2xl bg-line" />
      <div className="mt-6 h-40 animate-pulse rounded-2xl bg-line" />
    </main>
  );
}


// Minute clock. Next keeps this page alive (hidden) between visits; React re-reads the clock when the page is
// shown again and every 15s while visible, so "today" and past hours stay current. 0 on the server = not mounted.
const subscribeClock = (tick: () => void) => {
  const t = setInterval(tick, 15_000);
  return () => clearInterval(t);
};
const currentMinute = () => Math.floor(Date.now() / 60_000);
const validCourt = (id: string | null) => (CLUB.courts.some((c) => c.id === id) ? id : null);

export default function BookingFlow({ initialCourt }: { initialCourt: string | null }) {
  // The clock and localStorage only exist in the browser: skeleton on the server and during hydration.
  const minute = useSyncExternalStore(subscribeClock, currentMinute, () => 0);
  const [pickedDate, setDate] = useState<string | null>(null);
  const [courtId, setCourtId] = useState<string | null>(validCourt(initialCourt));
  const [courtParam, setCourtParam] = useState(initialCourt);
  const [picked, setSelection] = useState<Range | null>(null);
  const [step, setStep] = useState<Step>("pick");
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  // Because the page is kept alive, a new ?court= (e.g. another "Book this court" link) arrives as a prop change.
  if (initialCourt !== courtParam) {
    setCourtParam(initialCourt);
    if (validCourt(initialCourt)) {
      setCourtId(initialCourt);
      setSelection(null);
      setStep("pick");
    }
  }

  if (!minute) return <BookingSkeleton />;

  const now = new Date(minute * 60_000);
  const today = manilaToday(now);
  const dates = bookableDates(now);
  const date = pickedDate && dates.includes(pickedDate) ? pickedDate : defaultDate(now);
  const availFor = (d: string, id: string): Avail => ({
    taken: takenRanges(d, id),
    nowMinute: d === today ? manilaNowMinutes(now) : null,
  });
  const courtRows = Object.fromEntries(
    CLUB.courts.map((c) => [c.id, timetableRows({ ...availFor(date, c.id), selection: null })]),
  );
  const avail = courtId ? availFor(date, courtId) : null;
  // Re-checked every render: an hour can start, or another tab can book it, while the page is open or hidden.
  const selection = avail ? reconcileSelection(picked, avail) : null;
  const rows = avail ? timetableRows({ ...avail, selection }) : [];
  const court = CLUB.courts.find((c) => c.id === courtId);
  const length = selection ? selection.end - selection.start : 0;

  const changeDayOrCourt = (d: string, id: string | null) => {
    setDate(d);
    setCourtId(id);
    setSelection((s) => (id ? reconcileSelection(s, availFor(d, id)) : null));
  };

  const confirm = (guest: Guest) => {
    if (!courtId || !selection) return;
    setSubmitting(true);
    const res = saveBooking({ courtId, date, ...selection, guest });
    if (res.ok) {
      // Next keeps this page alive (hidden) after navigating away and restores its state on return.
      // Reset in the same transition as the navigation so "Book another court" opens a fresh picker
      // on the same date and court, without flashing the picker before the confirmation shows.
      startTransition(() => {
        router.push(`/book/confirmed?id=${res.booking.id}`);
        setStep("pick");
        setSelection(null);
        setSubmitting(false);
        setNotice(null);
      });
      return;
    }
    // Back to the picker; the timetable re-reads availability on this render.
    setSubmitting(false);
    setSelection(null);
    setStep("pick");
    setNotice(
      res.error === "taken"
        ? "Sorry, that time was just booked. Please choose another."
        : "Something went wrong — please pick your time again.",
    );
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="mx-auto max-w-2xl px-4 pb-36">
      <header className="flex items-center py-5">
        <Link href="/" className="font-semibold tracking-tight">
          <span aria-hidden="true">← </span>
          {CLUB.name}
        </Link>
      </header>

      {notice && (
        <p role="status" className="mb-5 rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay">
          {notice}
        </p>
      )}

      {step === "pick" || !court || !selection ? (
        <>
          <section>
            <Heading n={1}>Pick a date</Heading>
            <DateStrip dates={dates} today={today} value={date} onChange={(d) => changeDayOrCourt(d, courtId)} />
          </section>

          <section className="mt-8">
            <Heading n={2}>Pick a court</Heading>
            <CourtPicker courts={CLUB.courts} rows={courtRows} value={courtId} onChange={(id) => changeDayOrCourt(date, id)} />
          </section>

          <section className="mt-8">
            <Heading n={3}>Pick your time</Heading>
            {avail ? (
              <Timetable
                rows={rows}
                onTap={(h) => setSelection(tapHour(selection, h, avail))}
                emptyText={
                  rows.some((r) => r.status === "free" || r.status === "selected")
                    ? null
                    : "No free hours left on this court. Try another court or another day."
                }
              />
            ) : (
              <p className="rounded-2xl border border-dashed border-line bg-paper px-4 py-6 text-center text-muted">
                Pick a court to see its timetable.
              </p>
            )}
          </section>

          <div className="fixed inset-x-0 bottom-0 border-t border-line bg-paper">
            <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
              {court && selection ? (
                <div className="min-w-0 text-sm">
                  <p className="truncate text-muted">
                    {court.name} · {formatLongDate(date)}
                  </p>
                  <p className="font-semibold">
                    {formatSlot(selection.start, selection.end)} · {formatDuration(length)} · {formatPeso(priceCentavos(length))}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted">Tap a time to start</p>
              )}
              <button
                type="button"
                disabled={!court || !selection}
                onClick={() => {
                  setNotice(null);
                  setStep("details");
                }}
                className="min-h-11 shrink-0 rounded-full bg-olive px-5 font-semibold text-paper transition disabled:opacity-40"
              >
                Continue <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        <section>
          <div className="rounded-2xl border border-line bg-paper px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Your booking</h2>
              <button type="button" onClick={() => setStep("pick")} className="text-sm font-medium text-olive underline">
                Change
              </button>
            </div>
            <Summary courtName={court.name} date={date} start={selection.start} end={selection.end} />
          </div>

          <h2 className="mb-3 mt-8 font-semibold">Your details</h2>
          <GuestForm onSubmit={confirm} submitting={submitting} />

          <button
            type="submit"
            form="guest-form"
            disabled={submitting}
            className="mt-6 min-h-12 w-full rounded-full bg-olive px-6 font-semibold text-paper transition disabled:opacity-40"
          >
            Confirm booking · {formatPeso(priceCentavos(length))}
          </button>
          <p className="mt-3 text-center text-xs text-muted">Demo — no payment is taken.</p>
        </section>
      )}
    </main>
  );
}

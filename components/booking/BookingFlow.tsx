"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useState, useSyncExternalStore } from "react";
import BookingCard from "@/components/booking/BookingCard";
import CourtPicker from "@/components/booking/CourtPicker";
import DateStrip from "@/components/booking/DateStrip";
import GuestForm from "@/components/booking/GuestForm";
import BookingSkeleton from "@/components/booking/Skeleton";
import Timetable from "@/components/booking/Timetable";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import Logo from "@/components/Logo";
import { saveBooking, takenRanges } from "@/lib/bookings";
import { CLUB } from "@/lib/config";
import { formatDuration, formatMoney, formatShortDate, formatSlot } from "@/lib/format";
import type { Guest } from "@/lib/guest";
import { bookableDates, clubNowMinutes, clubToday, defaultDate } from "@/lib/clock";
import type { Market } from "@/lib/market";
import { priceCentavos, reconcileSelection, tapHour, timetableRows, type Avail, type Range } from "@/lib/slots";

export { BookingSkeleton };

type Step = "pick" | "details";

// Minute clock. Next keeps this page alive (hidden) between visits; React re-reads the clock when the page is
// shown again and every 15s while visible, so "today" and past hours stay current. 0 on the server = not mounted.
const subscribeClock = (tick: () => void) => {
  const t = setInterval(tick, 15_000);
  return () => clearInterval(t);
};
const currentMinute = () => Math.floor(Date.now() / 60_000);
const validCourt = (id: string | null) => (CLUB.courts.some((c) => c.id === id) ? id : null);

function StepHeading({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <h2 className="mb-4 flex items-baseline gap-2.5 text-[16px] font-semibold lg:mb-[18px] lg:text-[15px]">
      <span className="font-serif text-[18px] font-normal italic text-muted">{n}</span>
      {children}
    </h2>
  );
}

export default function BookingFlow({ initialCourt, m }: { initialCourt: string | null; m: Market }) {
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
  const today = clubToday(now, m);
  const dates = bookableDates(now, m);
  const date = pickedDate && dates.includes(pickedDate) ? pickedDate : defaultDate(now, m);
  const availFor = (d: string, id: string): Avail => ({
    taken: takenRanges(d, id),
    nowMinute: d === today ? clubNowMinutes(now, m) : null,
  });
  const avail = courtId ? availFor(date, courtId) : null;
  // Re-checked every render: an hour can start, or another tab can book it, while the page is open or hidden.
  const selection = avail ? reconcileSelection(picked, avail) : null;
  const rows = avail ? timetableRows({ ...avail, selection }) : [];
  const courtRows = Object.fromEntries(
    CLUB.courts.map((c) => [c.id, timetableRows({ ...availFor(date, c.id), selection: c.id === courtId ? selection : null })]),
  );
  const court = CLUB.courts.find((c) => c.id === courtId);
  const length = selection ? selection.end - selection.start : 0;
  const price = formatMoney(priceCentavos(length, m), m);

  const changeDayOrCourt = (d: string, id: string | null) => {
    setDate(d);
    setCourtId(id);
    setSelection((s) => (id ? reconcileSelection(s, availFor(d, id)) : null));
  };

  const toDetails = () => {
    setNotice(null);
    setStep("details");
    window.scrollTo({ top: 0 });
  };

  const confirm = (guest: Guest) => {
    if (!courtId || !selection) return;
    setSubmitting(true);
    const res = saveBooking({ courtId, date, ...selection, guest }, undefined, undefined, m);
    if (res.ok) {
      // Next keeps this page alive (hidden) after navigating away and restores its state on return.
      // Reset in the same transition as the navigation so "Book another court" opens a fresh picker
      // on the same date and court, without flashing the picker before the confirmation shows.
      startTransition(() => {
        router.push(`${m.base}/book/confirmed?id=${res.booking.id}`);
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

  const continueButton = (extra: string) => (
    <button
      type="button"
      disabled={!court || !selection}
      onClick={toDetails}
      className={`inline-flex items-center justify-center gap-2.5 rounded-full bg-olive font-semibold text-paper transition hover:bg-olive-deep disabled:opacity-40 ${extra}`}
    >
      Continue <ArrowRight className="size-[18px]" />
    </button>
  );

  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 pb-40 lg:px-6 lg:pb-24">
      <header className="flex h-16 items-center justify-between lg:h-[84px]">
        <Link href={m.base || "/"} className="flex items-center gap-2.5">
          <ArrowLeft className="size-[18px] lg:hidden" />
          <Logo className="text-[20px] lg:text-[26px]" ballClassName="hidden size-5 lg:block" />
        </Link>
        <Link href={m.base || "/"} className="hidden items-center gap-2 text-[15px] hover:text-olive lg:flex">
          <ArrowLeft className="size-4" /> Back to home
        </Link>
      </header>

      {notice && (
        <p role="status" className="mb-5 rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay">
          {notice}
        </p>
      )}

      {step === "pick" || !court || !selection ? (
        <>
          <div className="mt-1 flex items-end justify-between lg:mt-4">
            <h1 className="font-serif text-[38px] leading-none tracking-[-0.02em] lg:text-[60px]">Book a court</h1>
            <p className="hidden pb-1 text-[15px] text-muted lg:block">
              {formatMoney(priceCentavos(60, m), m)} per court, per hour · 1 hour minimum
            </p>
          </div>

          <section className="mt-8 lg:mt-10">
            <StepHeading n="01">Pick a date</StepHeading>
            <DateStrip dates={dates} today={today} value={date} onChange={(d) => changeDayOrCourt(d, courtId)} />
          </section>

          <div className="mt-9 lg:mt-8 lg:grid lg:grid-cols-3 lg:items-start lg:gap-x-[33px]">
            <section>
              <StepHeading n="02">Pick a court</StepHeading>
              <CourtPicker courts={CLUB.courts} rows={courtRows} value={courtId} onChange={(id) => changeDayOrCourt(date, id)} />
            </section>

            <section className="mt-9 lg:mt-0">
              <StepHeading n="03">Pick your time</StepHeading>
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
                <p className="rounded-[20px] border border-dashed border-muted/40 bg-paper px-4 py-8 text-center text-muted">
                  Pick a court to see its timetable.
                </p>
              )}
            </section>

            <aside className="hidden lg:block">
              <h2 className="mb-[18px] text-[15px] font-semibold">Your booking</h2>
              <BookingCard m={m} courtName={court?.name ?? null} date={date} selection={selection} mode="aside">
                {continueButton("mt-5 h-14 w-full text-[16px]")}
              </BookingCard>
            </aside>
          </div>

          {/* Phone: sticky summary bar */}
          <div className="fixed inset-x-0 bottom-0 border-t border-line bg-paper lg:hidden">
            <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-5 py-3">
              {court && selection ? (
                <div className="min-w-0">
                  <p className="truncate text-[14px] text-muted">
                    {court.name} · {formatShortDate(date)} · {formatDuration(length)}
                  </p>
                  <p className="text-[17px] font-semibold">
                    {formatSlot(selection.start, selection.end)} · {price}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted">Tap a time to start</p>
              )}
              {continueButton("h-[47px] shrink-0 px-5 text-[17px]")}
            </div>
          </div>
        </>
      ) : (
        <div className="lg:mt-6 lg:grid lg:grid-cols-[1fr_339px] lg:items-start lg:gap-x-12">
          <div className="lg:col-start-2 lg:row-start-1">
            <h1 className="mb-5 mt-1 font-serif text-[38px] leading-none tracking-[-0.02em] lg:hidden">Your booking</h1>
            <BookingCard m={m} courtName={court.name} date={date} selection={selection} mode="details" onChange={() => setStep("pick")} />
          </div>

          <section className="mt-11 lg:col-start-1 lg:row-start-1 lg:mt-0">
            <button type="button" onClick={() => setStep("pick")} className="hidden min-h-11 items-center gap-2 text-[14px] font-semibold text-olive lg:flex">
              <ArrowLeft className="size-4" /> Change time
            </button>
            <h2 className="font-serif text-[28px] leading-none tracking-[-0.02em] lg:mt-3 lg:text-[56px]">Your details</h2>
            <GuestForm country={m.phone} onSubmit={confirm} submitting={submitting} />
            <div className="mt-7 lg:mt-8 lg:flex lg:items-center lg:gap-5">
              <button
                type="submit"
                form="guest-form"
                disabled={submitting}
                className="h-14 w-full rounded-full bg-olive px-[30px] text-[18px] font-semibold text-paper transition hover:bg-olive-deep disabled:opacity-40 lg:w-auto lg:text-[17px]"
              >
                Confirm booking · {price}
              </button>
              <p className="mt-3 text-center text-[14px] text-muted lg:mt-0 lg:text-left lg:text-[13px]">Demo — no payment is taken.</p>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

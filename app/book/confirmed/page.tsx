"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useSyncExternalStore } from "react";
import Summary from "@/components/booking/Summary";
import { getBooking } from "@/lib/bookings";
import { CLUB } from "@/lib/config";
import { BookingSkeleton } from "../BookingFlow";

const noSubscribe = () => () => {};

function Confirmation() {
  const id = useSearchParams().get("id") ?? "";
  // Bookings live in this browser's localStorage, so read them only after mount.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!mounted) return <BookingSkeleton />;

  const booking = getBooking(id);
  const court = CLUB.courts.find((c) => c.id === booking?.courtId);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16">
      <header className="py-5">
        <Link href="/" className="font-semibold tracking-tight">{CLUB.name}</Link>
      </header>

      {booking && court ? (
        <>
          <div className="flex size-12 items-center justify-center rounded-full bg-olive text-2xl text-paper" aria-hidden="true">✓</div>
          <h1 className="mt-4 text-2xl font-semibold">You&apos;re booked!</h1>
          <p className="mt-1 text-muted">
            Reference <span className="font-mono font-semibold text-ink">{booking.id}</span>
          </p>

          <div className="mt-6 rounded-2xl border border-line bg-paper px-4 py-2">
            <Summary courtName={court.name} date={booking.date} start={booking.start} end={booking.end} />
          </div>

          <p className="mt-4 text-sm">Confirmation sent to {booking.guest.email}</p>
          <p className="mt-1 text-sm text-muted">Demo — no payment taken.</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/book" className="flex min-h-12 items-center justify-center rounded-full bg-olive px-6 font-semibold text-paper">
              Book another court
            </Link>
            <Link href="/" className="flex min-h-12 items-center justify-center rounded-full border border-line px-6 font-semibold">
              Back to home
            </Link>
          </div>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold">We couldn&apos;t find that booking.</h1>
          <Link href="/book" className="mt-4 inline-block text-olive underline">
            Book a court
          </Link>
        </>
      )}
    </main>
  );
}

export default function Page() {
  // useSearchParams is request-time data, so it needs a Suspense boundary (cacheComponents).
  return (
    <Suspense fallback={<BookingSkeleton />}>
      <Confirmation />
    </Suspense>
  );
}

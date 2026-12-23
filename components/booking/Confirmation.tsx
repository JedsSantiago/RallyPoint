"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useSyncExternalStore } from "react";
import BookingSkeleton from "@/components/booking/Skeleton";
import Ticket from "@/components/booking/Ticket";
import { Check } from "@/components/icons";
import Logo from "@/components/Logo";
import { getBooking } from "@/lib/bookings";
import type { Market } from "@/lib/market";
import { loadSettings } from "@/lib/settings";

const noSubscribe = () => () => {};

function Details({ m }: { m: Market }) {
  const id = useSearchParams().get("id") ?? "";
  // Bookings live in this browser's localStorage, so read them only after mount.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!mounted) return <BookingSkeleton />;

  const booking = getBooking(id, undefined, m);
  const court = loadSettings(m).courts.find((c) => c.id === booking?.courtId);

  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 pb-16 lg:px-6">
      <header className="flex h-16 items-center lg:h-[84px]">
        <Link href={m.base || "/"}>
          <Logo />
        </Link>
      </header>

      {booking && court ? (
        <div className="mt-3 lg:mt-10 lg:grid lg:grid-cols-[1fr_440px] lg:gap-x-16">
          <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
            <div className="flex size-14 items-center justify-center rounded-full bg-olive text-paper lg:size-16" aria-hidden="true">
              <Check className="size-6" />
            </div>
            <h1 className="mt-6 font-serif text-[42px] leading-none tracking-[-0.03em] lg:mt-8 lg:text-[64px]">You’re booked!</h1>
            <p className="mt-3 text-[15px] text-muted lg:mt-4 lg:text-[14px]">
              Reference <span className="font-mono font-semibold tracking-[0.06em] text-ink">{booking.id}</span>
            </p>
          </div>

          <div className="mt-7 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
            <Ticket m={m} courtName={court.name} date={booking.date} start={booking.start} end={booking.end} price={booking.priceCentavos} />
          </div>

          <div className="mt-6 lg:col-start-1 lg:row-start-2 lg:mt-6 lg:self-start">
            <p className="text-[16px]">
              Confirmation sent to <span className="font-semibold">{booking.guest.email}</span>
            </p>
            <p className="mt-1.5 text-[14px] text-muted lg:text-[13px]">Demo — no payment taken.</p>
            <div className="mt-7 flex flex-col gap-3 lg:flex-row">
              <Link href={`${m.base}/book`} className="flex h-14 items-center justify-center rounded-full bg-olive px-[26px] text-[17px] font-semibold text-paper transition hover:bg-olive-deep">
                Book another court
              </Link>
              <Link href={m.base || "/"} className="flex h-14 items-center justify-center rounded-full border border-ink px-[26px] text-[17px] font-semibold transition hover:bg-paper">
                Back to home
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          <h1 className="mt-6 font-serif text-[36px] leading-tight">We couldn’t find that booking.</h1>
          <Link href={`${m.base}/book`} className="mt-4 inline-block text-olive underline">
            Book a court
          </Link>
        </>
      )}
    </main>
  );
}

/** The booking confirmation, shared by /book/confirmed and /us/book/confirmed. */
export default function Confirmation({ m }: { m: Market }) {
  // useSearchParams is request-time data, so it needs a Suspense boundary (cacheComponents).
  return (
    <Suspense fallback={<BookingSkeleton />}>
      <Details m={m} />
    </Suspense>
  );
}

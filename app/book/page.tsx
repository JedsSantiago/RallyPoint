import type { Metadata } from "next";
import { Suspense } from "react";
import BookingFlow, { BookingSkeleton } from "@/components/booking/BookingFlow";
import { CLUB } from "@/lib/config";
import { PH } from "@/lib/market";

export const metadata: Metadata = { title: `Book a court · ${CLUB.name}` };

async function Flow({ searchParams }: Pick<PageProps<"/book">, "searchParams">) {
  const { court } = await searchParams;
  return <BookingFlow m={PH} initialCourt={typeof court === "string" ? court : null} />;
}

export default function Page({ searchParams }: PageProps<"/book">) {
  // searchParams is request-time data, so it must sit inside a Suspense boundary (cacheComponents).
  return (
    <Suspense fallback={<BookingSkeleton />}>
      <Flow searchParams={searchParams} />
    </Suspense>
  );
}

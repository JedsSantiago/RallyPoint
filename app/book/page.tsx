import type { Metadata } from "next";
import { Suspense } from "react";
import { CLUB } from "@/lib/config";
import BookingFlow, { BookingSkeleton } from "./BookingFlow";

export const metadata: Metadata = { title: `Book a court · ${CLUB.name}` };

async function Flow({ searchParams }: Pick<PageProps<"/book">, "searchParams">) {
  const { court } = await searchParams;
  return <BookingFlow initialCourt={typeof court === "string" ? court : null} />;
}

export default function Page({ searchParams }: PageProps<"/book">) {
  // searchParams is request-time data, so it must sit inside a Suspense boundary (cacheComponents).
  return (
    <Suspense fallback={<BookingSkeleton />}>
      <Flow searchParams={searchParams} />
    </Suspense>
  );
}

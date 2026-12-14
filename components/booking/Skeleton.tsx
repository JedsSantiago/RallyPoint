/** Placeholder shown on the server and during hydration, before the visitor's clock and bookings are read. */
export default function BookingSkeleton() {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 py-6 lg:px-6" aria-busy="true">
      <div className="h-6 w-36 animate-pulse rounded bg-line" />
      <div className="mt-8 h-10 w-56 animate-pulse rounded bg-line" />
      <div className="mt-8 h-20 animate-pulse rounded-2xl bg-line" />
      <div className="mt-8 h-64 animate-pulse rounded-2xl bg-line" />
    </main>
  );
}

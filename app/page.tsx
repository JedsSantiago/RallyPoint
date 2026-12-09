import Link from "next/link";
import { CLUB } from "@/lib/config";
import { formatPeso, formatTime } from "@/lib/format";
import { priceCentavos } from "@/lib/slots";

const hourly = formatPeso(priceCentavos(60));
const hours = `${formatTime(CLUB.openMinute)} – ${formatTime(CLUB.closeMinute)}`;

const faqs = [
  { q: "How long can I book?", a: `${CLUB.minMinutes / 60} to ${CLUB.maxMinutes / 60} hours per booking.` },
  { q: "How far ahead can I book?", a: `Up to ${CLUB.bookingWindowDays} days.` },
  { q: "How do I pay?", a: "GCash, Maya, QR Ph or card through PayMongo. (This demo does not take payment.)" },
  { q: "Can I cancel?", a: "Cancellation policy to be confirmed by the club." },
];

/** Top-down pickleball court: outline, net and the two non-volley "kitchen" lines. */
function CourtArt() {
  return (
    <svg viewBox="0 0 200 92" className="w-full max-w-xs" aria-hidden="true">
      <g fill="none" className="stroke-paper" strokeWidth="2">
        <rect x="2" y="2" width="196" height="88" rx="2" />
        <line x1="100" y1="2" x2="100" y2="90" strokeWidth="3" />
        <line x1="70" y1="2" x2="70" y2="90" opacity="0.6" />
        <line x1="130" y1="2" x2="130" y2="90" opacity="0.6" />
        <line x1="2" y1="46" x2="70" y2="46" opacity="0.6" />
        <line x1="130" y1="46" x2="198" y2="46" opacity="0.6" />
      </g>
      <circle cx="150" cy="24" r="5" className="fill-paper" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-16">
      <header className="flex items-center justify-between py-5">
        <span className="text-lg font-semibold tracking-tight">{CLUB.name}</span>
        <Link href="/book" className="text-sm font-medium text-olive underline-offset-4 hover:underline">
          Book a court
        </Link>
      </header>

      <section className="rounded-3xl bg-olive px-6 py-10 text-paper">
        <CourtArt />
        <h1 className="mt-8 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          Book a pickleball court in under a minute.
        </h1>
        <p className="mt-3 text-paper/80">
          Pick a day, pick a court, tap your hours. {CLUB.courts.length} courts, open every day.
        </p>
        <Link
          href="/book"
          className="mt-8 inline-flex min-h-12 items-center rounded-full bg-paper px-6 font-semibold text-olive transition hover:bg-sand"
        >
          Book a court
        </Link>
      </section>

      <ul className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          ["Open daily", hours],
          ["Rate", `${hourly} / court / hour`],
          ["Courts", `${CLUB.courts.length} courts`],
        ].map(([label, value]) => (
          <li key={label} className="rounded-2xl border border-line bg-paper px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
            <p className="mt-1 font-medium">{value}</p>
          </li>
        ))}
      </ul>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">Courts</h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {CLUB.courts.map((c) => (
            <Link
              key={c.id}
              href={`/book?court=${c.id}`}
              className="group rounded-2xl border border-line bg-paper p-4 transition hover:border-olive"
            >
              <p className="font-semibold">{c.name}</p>
              <p className="text-sm text-muted">{hourly} / hour</p>
              <p className="mt-4 text-sm font-medium text-olive">
                Book this court <span aria-hidden="true">→</span>
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">Location</h2>
        <div className="mt-4 flex h-40 items-center justify-center rounded-2xl border border-dashed border-line bg-paper text-muted">
          Map and address coming soon
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">FAQ</h2>
        <div className="mt-4 divide-y divide-line rounded-2xl border border-line bg-paper">
          {faqs.map(({ q, a }) => (
            <details key={q} className="group px-4">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-medium">
                {q}
                <span aria-hidden="true" className="text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="pb-4 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">Contact</h2>
        {/* ponytail: placeholder contact details until the client provides theirs */}
        <p className="mt-2 text-muted">
          Call or text <a className="text-ink underline" href="tel:+639170000000">0917 000 0000</a> or email{" "}
          <a className="text-ink underline" href="mailto:hello@example.com">hello@example.com</a>.
        </p>
      </section>

      <footer className="mt-16 border-t border-line pt-6 text-sm text-muted">
        © {CLUB.name} · Demo booking site
      </footer>
    </main>
  );
}

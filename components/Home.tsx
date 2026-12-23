"use client"; // shows the rates, hours and courts saved in the admin demo; the server renders the defaults

import Link from "next/link";
import CourtArt, { COURT_BALL } from "@/components/CourtArt";
import { ArrowRight, Mail, Phone, Pin, Plus } from "@/components/icons";
import Logo from "@/components/Logo";
import { CLUB } from "@/lib/config";
import { formatRate, formatTime } from "@/lib/format";
import type { Market } from "@/lib/market";
import { useDemo } from "@/lib/useDemo";

const faqs = [
  { q: "How long can I book?", a: "As many hours as you like, from 1 hour up to the whole day." },
  { q: "How far ahead can I book?", a: `Up to ${CLUB.bookingWindowDays} days.` },
  { q: "Can I cancel?", a: "Cancellation policy to be confirmed by the club." },
];

// ponytail: placeholder contact details until the client provides theirs
const contacts = [
  { label: "Call or text", value: "[MOBILE NUMBER]", href: "tel:", Icon: Phone },
  { label: "Email", value: "[EMAIL]", href: "mailto:", Icon: Mail },
];

const pill = "inline-flex items-center justify-center gap-3 rounded-full font-semibold transition";
const h2 = "font-serif text-[36px] leading-none tracking-[-0.02em] lg:text-[48px]";

/** The landing page, shared by / (Philippines) and /us. */
export default function Home({ m }: { m: Market }) {
  const { s } = useDemo(m);
  const hourly = formatRate(s, m);
  const hours = `${formatTime(s.openMinute)} – ${formatTime(s.closeMinute)}`;
  const shortHours = hours.replaceAll(":00", "");
  const courts = s.courts.filter((c) => c.open);
  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 pb-10 lg:px-6 lg:pb-12">
      {/* Header */}
      <header className="flex h-16 items-center justify-between lg:h-[88px]">
        <Link href={m.base || "/"}>
          <Logo />
        </Link>
        <nav className="flex items-center gap-7 text-[15px]">
          <a href="#courts" className="hidden hover:text-olive lg:block">Courts</a>
          <a href="#faq" className="hidden hover:text-olive lg:block">FAQ</a>
          <a href="#contact" className="hidden hover:text-olive lg:block">Contact</a>
          <Link
            href={`${m.base}/book`}
            className={`${pill} h-[43px] border border-ink px-[18px] text-[14px] hover:bg-paper lg:h-12 lg:border-0 lg:bg-olive lg:px-[22px] lg:text-[15px] lg:text-paper lg:hover:bg-olive-deep`}
          >
            Book a court
          </Link>
        </nav>
      </header>

      {/* Hero, phone: one olive card */}
      <section className="-mx-2 mt-1 rounded-[26px] bg-olive px-6 pb-7 pt-8 text-paper lg:hidden">
        <CourtArt ball={[0.83, 0.22]} className="mx-auto max-w-[276px]" />
        <p className="mt-7 text-[12px] font-semibold uppercase tracking-[0.16em] text-paper/85">Pickleball · Open daily</p>
        <h1 className="mt-4 font-serif text-[40px] leading-[1.07] tracking-[-0.02em]">
          Book a pickleball court <em className="text-cream">in about 5&nbsp;minutes.</em>
        </h1>
        <p className="mt-5 text-[15px] leading-[1.5] text-paper/85">
          Pick a day, pick a court, tap your hours. {courts.length} courts, open every day.
        </p>
        <Link href={`${m.base}/book`} className={`${pill} mt-7 h-[51px] bg-paper px-[22px] text-[16px] text-olive hover:bg-sand`}>
          Book a court <ArrowRight className="size-[18px]" />
        </Link>
      </section>

      {/* Hero, desktop: text beside an olive court panel */}
      <section className="hidden grid-cols-[1fr_560px] items-center gap-x-12 pt-2 lg:grid">
        <div className="pt-6">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-muted">Pickleball · Open daily, {shortHours}</p>
          <h1 className="mt-6 font-serif text-[76px] leading-[1.06] tracking-[-0.035em]">
            Book a pickleball court <em className="text-olive">in about 5&nbsp;minutes.</em>
          </h1>
          <p className="mt-6 max-w-[400px] text-[18px] leading-[1.55] text-muted">
            Pick a day, pick a court, tap your hours. {courts.length} courts, open every day.
          </p>
          <div className="mt-9 flex items-center gap-7">
            <Link href={`${m.base}/book`} className={`${pill} h-14 bg-olive px-[26px] text-[16px] text-paper hover:bg-olive-deep`}>
              Book a court <ArrowRight className="size-[18px]" />
            </Link>
            <a href="#courts" className="text-[16px] font-semibold underline decoration-1 underline-offset-[5px] hover:text-olive">
              See the courts
            </a>
          </div>
        </div>
        <div className="relative h-[620px] rounded-[32px] bg-olive" aria-hidden="true">
          <div className="absolute left-1/2 top-[82px] w-[221px] -translate-x-1/2">
            <CourtArt vertical ball={[0.75, 0.82]} />
          </div>
          <div className="absolute left-6 top-[418px] w-[236px] rounded-[14px] bg-paper p-[14px] shadow-[0_18px_40px_-12px_rgb(34_26_19/0.35)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Court 2 · Fri, Dec 11</p>
            <div className="mt-3 overflow-hidden rounded-[8px] text-[14px] text-paper">
              <p className="flex h-[41px] items-center justify-center bg-olive font-semibold">6:00 – 7:00 PM</p>
              <p className="flex h-[41px] items-center justify-center border-t border-paper/15 bg-olive font-semibold">7:00 – 8:00 PM</p>
              <p className="flex h-[41px] items-center justify-center bg-clay">8:00 – 9:00 PM</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick facts */}
      <ul className="mt-5 rounded-[20px] border border-line bg-paper px-[18px] lg:mt-14 lg:grid lg:grid-cols-3 lg:rounded-none lg:border-x-0 lg:bg-transparent lg:px-0 lg:py-[22px]">
        {[
          ["Open daily", hours],
          ["Rate", `${hourly} / court / hour`],
          ["Courts", `${courts.length} courts`],
        ].map(([label, value]) => (
          <li key={label} className="flex h-[53px] items-center justify-between border-t border-line first:border-t-0 lg:block lg:h-auto lg:border-t-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
            <p className="font-serif text-[19px] lg:mt-1 lg:text-[28px] lg:leading-tight">{value}</p>
          </li>
        ))}
      </ul>

      {/* Courts */}
      <section id="courts" className="mt-14 scroll-mt-6 lg:mt-28">
        <div className="flex items-end justify-between gap-6">
          <h2 className={h2}>The courts</h2>
          <p className="text-[14px] text-muted lg:hidden">{hourly} / hour each</p>
          <p className="hidden max-w-[380px] text-[15px] leading-[1.6] text-muted lg:block">
            {hourly} per court, per hour. Book any court for as many hours as you like, up to{" "}
            {CLUB.bookingWindowDays} days ahead.
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:mt-6 lg:grid-cols-4 lg:gap-[22px]">
          {courts.map((c) => (
            <Link
              key={c.id}
              href={`${m.base}/book?court=${c.id}`}
              className="rounded-[20px] border border-line bg-paper p-3 transition hover:border-olive lg:p-[14px]"
            >
              <div className="rounded-[10px] bg-olive px-[9px] py-px lg:rounded-[14px] lg:px-4 lg:py-0.5">
                <CourtArt ball={COURT_BALL[c.id]} />
              </div>
              <p className="mt-3 px-1 font-serif text-[22px] leading-tight lg:mt-4 lg:text-[26px]">{c.name}</p>
              <p className="px-1 text-[14px] font-semibold text-olive lg:hidden">Book this court →</p>
              <p className="hidden justify-between px-1 text-[14px] lg:flex">
                <span className="text-muted">{hourly} / hour</span>
                <span className="font-semibold text-olive">Book →</span>
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Find us · Good to know · Say hello (desktop: map + contacts left, FAQ right) */}
      <div className="lg:mt-28 lg:grid lg:grid-cols-2 lg:gap-x-12">
        <section className="mt-14 lg:col-start-1 lg:row-start-1 lg:mt-0">
          <h2 className={h2}>Find us</h2>
          <div className="mt-5 flex h-[179px] flex-col items-center justify-center rounded-[20px] border border-dashed border-muted/40 bg-paper lg:mt-6 lg:h-[300px]">
            <Pin className="size-[22px] text-olive" />
            <p className="mt-2 font-serif text-[19px] lg:text-[21px]">[CLUB ADDRESS]</p>
            <p className="mt-1 text-[13px] text-muted">Map coming soon</p>
          </div>
        </section>

        <section id="faq" className="mt-14 scroll-mt-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <h2 className={h2}>Good to know</h2>
          <div className="mt-5 rounded-[20px] border border-line bg-paper px-[18px] lg:mt-6 lg:rounded-none lg:border-x-0 lg:border-b-0 lg:bg-transparent lg:px-0">
            {faqs.map(({ q, a }, i) => (
              <details key={q} open={i === 0} className="group border-t border-line first:border-t-0">
                <summary className="flex h-[57px] cursor-pointer list-none items-center justify-between text-[15px] lg:h-16 lg:text-[16px] lg:font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus className="size-[18px] text-muted transition group-open:rotate-45" />
                </summary>
                <p className="pb-4 text-[14px] text-muted lg:pb-6">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="contact" className="mt-14 scroll-mt-6 lg:col-start-1 lg:row-start-2 lg:mt-3">
          <h2 className={`${h2} lg:sr-only`}>Say hello</h2>
          <ul className="mt-5 divide-y divide-line rounded-[20px] border border-line bg-paper lg:mt-0 lg:grid lg:grid-cols-2 lg:gap-3 lg:divide-y-0 lg:border-0 lg:bg-transparent">
            {contacts.map(({ label, value, href, Icon }) => (
              <li key={label}>
                <a href={href} className="flex h-16 items-center justify-between px-[18px] lg:h-[72px] lg:rounded-[16px] lg:border lg:border-line lg:bg-paper">
                  <span>
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</span>
                    <span className="block text-[15px]">{value}</span>
                  </span>
                  <Icon className="size-5 text-olive lg:hidden" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Closing call to action */}
      <section className="-mx-2 mt-14 rounded-[26px] bg-olive px-6 pb-8 pt-10 text-paper lg:mx-0 lg:mt-24 lg:flex lg:h-[125px] lg:items-center lg:justify-between lg:rounded-[24px] lg:px-11 lg:py-0">
        <h2 className="font-serif text-[32px] leading-tight tracking-[-0.02em] lg:text-[46px]">
          See you on <em className="text-cream">the court.</em>
        </h2>
        <Link href={`${m.base}/book`} className={`${pill} mt-6 h-[51px] bg-paper px-[22px] text-[16px] text-olive hover:bg-sand lg:mt-0 lg:h-[52px]`}>
          Book a court <ArrowRight className="size-[18px]" />
        </Link>
      </section>

      <footer className="mt-[200px] flex justify-between text-[14px] text-muted lg:mt-16 lg:border-t lg:border-line lg:pt-8 lg:text-[13px]">
        <span>© {CLUB.name}</span>
        <span>Demo booking site</span>
      </footer>
    </main>
  );
}

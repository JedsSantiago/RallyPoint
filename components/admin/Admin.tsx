"use client";

import Link from "next/link";
import { useState } from "react";
import EntryDialog, { type Open } from "@/components/admin/EntryDialog";
import Events from "@/components/admin/Events";
import Members from "@/components/admin/Members";
import Reports from "@/components/admin/Reports";
import Schedule from "@/components/admin/Schedule";
import SettingsTab from "@/components/admin/Settings";
import { textButton } from "@/components/admin/ui";
import BookingSkeleton from "@/components/booking/Skeleton";
import Logo from "@/components/Logo";
import { useRole } from "@/components/ViewSwitch";
import { resetDemo } from "@/lib/bookings";
import { bookableDates } from "@/lib/clock";
import type { Market } from "@/lib/market";
import { useDemo } from "@/lib/useDemo";

const TABS = ["Schedule", "Events", "Members", "Reports", "Settings"] as const;
type Tab = (typeof TABS)[number];
const FRONT_DESK: readonly Tab[] = ["Schedule", "Events"];

/** The staff side of the demo, shared by /admin and /us/admin. Everything it changes stays in this browser. */
export default function Admin({ m }: { m: Market }) {
  const { minute, s } = useDemo(m);
  const role = useRole();
  const [picked, setTab] = useState<Tab>("Schedule");
  const [pickedDate, setDate] = useState<string | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  if (!minute) return <BookingSkeleton />;

  const now = new Date(minute * 60_000);
  const dates = bookableDates(now, m);
  const date = pickedDate && dates.includes(pickedDate) ? pickedDate : dates[0];
  const tabs = role === "Owner" ? TABS : FRONT_DESK;
  const tab = tabs.includes(picked) ? picked : "Schedule";
  const shared = { m, s, now, dates, onOpen: setOpen };

  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 pb-20 lg:px-6">
      <header className="flex h-16 items-center justify-between gap-4 lg:h-[84px]">
        <Link href={m.base || "/"}>
          <Logo className="text-[20px] lg:text-[26px]" />
        </Link>
        <p className="text-[14px] text-muted">Admin · <span className="font-semibold text-ink">{role}</span></p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-x-6 rounded-[14px] border border-line px-4 py-2 text-[13px] text-muted">
        <p className="py-1">
          Admin demo with sample data. Your changes are saved in this browser only. Staff sign in on the real site, and the tools you get depend on your package.
        </p>
        <p className="flex gap-5">
          <button type="button" className={textButton} onClick={() => { if (window.confirm("Clear all your changes and go back to the sample data?")) resetDemo(m); }}>
            Reset demo
          </button>
        </p>
      </div>

      <nav aria-label="Admin sections" className={`-mx-5 mt-5 flex overflow-x-auto border-b border-line px-5 [scrollbar-width:none] lg:mx-0 lg:justify-start lg:gap-1 lg:px-0 ${role === "Owner" ? "justify-between" : "gap-5"}`}>
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            aria-current={t === tab ? "page" : undefined}
            onClick={() => setTab(t)}
            className={`-mb-px h-12 shrink-0 border-b-2 px-1 text-[14px] font-semibold transition lg:px-4 lg:text-[15px] ${t === tab ? "border-olive text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "Schedule" && <Schedule {...shared} date={date} onDate={setDate} />}
        {tab === "Events" && <Events {...shared} />}
        {tab === "Members" && <Members m={m} s={s} />}
        {tab === "Reports" && <Reports m={m} s={s} now={now} />}
        {tab === "Settings" && <SettingsTab m={m} s={s} dates={dates} now={now} />}
      </div>

      {open && <EntryDialog key={JSON.stringify(open)} m={m} s={s} now={now} dates={dates} open={open} onClose={() => setOpen(null)} />}
    </main>
  );
}

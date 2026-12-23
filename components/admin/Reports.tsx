import { useState } from "react";
import { Card, input, secondary, Stats } from "@/components/admin/ui";
import { addDays, clubToday } from "@/lib/clock";
import { formatMoney } from "@/lib/format";
import type { Market } from "@/lib/market";
import { report, toCsv } from "@/lib/report";
import type { Settings } from "@/lib/settings";

const RANGES = { "Last 7 days": [-7, 7], "Last 30 days": [-30, 30], "Next 7 days": [0, 7], "Next 30 days": [0, 30] } as const;

/** One measure, one colour; every bar carries its own number, so no axis or legend is needed. */
function Bars({ rows }: { rows: { label: string; percent: number }[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[76px_1fr_44px] items-center gap-3 text-[14px]">
          <span className="truncate text-muted">{r.label}</span>
          <span className="h-3 rounded-r-[4px] bg-sand"><span className="block h-full rounded-r-[4px] bg-olive" style={{ width: `${r.percent}%` }} /></span>
          <span className="text-right tabular-nums">{r.percent}%</span>
        </li>
      ))}
    </ul>
  );
}

/** Sales, court use and the busiest hours, with an export for Excel. */
export default function Reports({ m, s, now }: { m: Market; s: Settings; now: Date }) {
  const [range, setRange] = useState<keyof typeof RANGES>("Last 7 days");
  const [offset, days] = RANGES[range];
  const today = clubToday(now, m);
  const r = report(Array.from({ length: days }, (_, i) => addDays(today, offset + i)), m);

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(r.list, (id) => s.courts.find((c) => c.id === id)?.name ?? id)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `bookings-${range.toLowerCase().replaceAll(" ", "-")}-${today}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-serif text-[32px] leading-none lg:text-[44px]">Reports</h1>
        <div className="grid grid-cols-[160px_auto] gap-2.5">
          <select aria-label="Period" className={input} value={range} onChange={(e) => setRange(e.target.value as keyof typeof RANGES)}>
            {Object.keys(RANGES).map((k) => <option key={k}>{k}</option>)}
          </select>
          <button type="button" className={secondary} onClick={download}>Export for Excel</button>
        </div>
      </div>
      <Stats
        items={[
          ["Sales", formatMoney(r.total, m)],
          ["Collected", formatMoney(r.collected, m)],
          ["Still to collect", formatMoney(r.unpaid, m)],
          ["Court hours used", `${r.occupancy}%`],
        ]}
      />
      <div className="mt-5 grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card title="Use by court" hint="Share of opening hours that were booked."><Bars rows={r.byCourt} /></Card>
        <Card title="Use by hour" hint="How full the open courts are at each start time."><Bars rows={r.byHour} /></Card>
      </div>
    </>
  );
}

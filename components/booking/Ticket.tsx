import CourtArt from "@/components/CourtArt";
import { CLUB } from "@/lib/config";
import { formatDuration, formatLongDate, formatMoney, formatSlot } from "@/lib/format";
import type { Market } from "@/lib/market";
import { priceCentavos } from "@/lib/slots";

type Props = { m: Market; courtName: string; date: string; start: number; end: number };

/** The "court pass": an olive ticket with a perforation and notches. */
export default function Ticket({ m, courtName, date, start, end }: Props) {
  const facts = [
    ["Time", formatSlot(start, end)],
    ["Length", formatDuration(end - start)],
    ["Total", formatMoney(priceCentavos(end - start, m), m)],
  ];
  return (
    <div className="relative rounded-[20px] bg-olive text-paper lg:rounded-[22px]">
      <div className="px-[22px] pt-[22px] lg:px-6 lg:pt-6">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold uppercase tracking-[0.18em] text-paper/85 lg:text-[11px]">Court pass</span>
          <span className="font-serif text-[18px] italic text-paper/85 lg:text-[17px]">{CLUB.name}</span>
        </div>
        <p className="mt-4 font-serif text-[46px] leading-none tracking-[-0.02em] lg:mt-3 lg:text-[50px]">{courtName}</p>
        <p className="mt-3 text-[15px] text-paper/80 lg:mt-2">{formatLongDate(date)}</p>
        <div className="mx-auto mt-7 max-w-[266px] lg:mt-6 lg:max-w-[338px]">
          <CourtArt ball={[0.18, 0.72]} />
        </div>
      </div>
      <div className="relative mt-8 lg:mt-7" aria-hidden="true">
        <div className="mx-5 border-t-2 border-dashed border-paper/25" />
        <span className="absolute -left-[11px] -top-[11px] size-[22px] rounded-full bg-sand" />
        <span className="absolute -right-[11px] -top-[11px] size-[22px] rounded-full bg-sand" />
      </div>
      <dl className="grid grid-cols-[minmax(0,1.55fr)_1fr_0.9fr] gap-x-3 px-[22px] pb-6 pt-5 lg:grid-cols-[minmax(0,1.6fr)_1fr_1fr] lg:px-6">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[12px] font-semibold uppercase tracking-[0.16em] text-paper/80 lg:text-[11px]">{k}</dt>
            <dd className="mt-1.5 text-[17px] font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

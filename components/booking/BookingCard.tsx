import CourtArt from "@/components/CourtArt";
import { formatDuration, formatLongDate, formatMoney, formatSlot } from "@/lib/format";
import type { Market } from "@/lib/market";
import { priceCentavos, type Range } from "@/lib/slots";

type Props = {
  m: Market;
  courtName: string | null;
  date: string;
  selection: Range | null;
  /** "aside": desktop panel beside the timetable. "details": the guest-details step (thumbnail on phones). */
  mode: "aside" | "details";
  onChange?: () => void;
  children?: React.ReactNode;
};

/** Court art, court and date, then Time / Length / Total. */
export default function BookingCard({ m, courtName, date, selection, mode, onChange, children }: Props) {
  const length = selection ? selection.end - selection.start : 0;
  const details = mode === "details";
  return (
    <div className="rounded-[20px] border border-line bg-paper p-[19px] lg:rounded-[22px] lg:p-[22px]">
      {details && <p className="mb-3 hidden text-[11px] font-semibold uppercase tracking-[0.16em] text-muted lg:block">Your booking</p>}
      <div className={`rounded-[14px] bg-olive px-[22px] py-0.5 ${details ? "hidden lg:block" : ""}`}>
        <CourtArt ball={[0.83, 0.22]} />
      </div>
      <div className="flex items-center gap-4 lg:mt-4">
        {details && (
          <div className="w-[92px] shrink-0 rounded-[8px] bg-olive px-[7px] py-px lg:hidden">
            <CourtArt />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className={`font-serif text-[24px] leading-tight ${details ? "lg:text-[28px]" : "lg:text-[30px]"} ${courtName ? "" : "text-muted"}`}>
            {courtName ?? "Pick a court"}
          </p>
          <p className="whitespace-nowrap text-[14px] text-muted lg:text-[15px]">{formatLongDate(date)}</p>
        </div>
        {onChange && (
          <button type="button" onClick={onChange} className="min-h-11 shrink-0 text-[15px] font-semibold text-olive underline decoration-1 underline-offset-[5px]">
            Change
          </button>
        )}
      </div>
      <dl className="mt-4 border-t border-line text-[15px]">
        <div className="flex h-[45px] items-center justify-between border-b border-line lg:h-[47px]">
          <dt className="text-muted">Time</dt>
          <dd>{selection ? formatSlot(selection.start, selection.end) : "—"}</dd>
        </div>
        <div className="flex h-[45px] items-center justify-between border-b border-line lg:h-[47px]">
          <dt className="text-muted">Length</dt>
          <dd>{selection ? formatDuration(length) : "—"}</dd>
        </div>
        <div className="flex h-[52px] items-center justify-between">
          <dt className="text-muted">Total</dt>
          <dd className="font-serif text-[26px]">{selection ? formatMoney(priceCentavos(length, m), m) : "—"}</dd>
        </div>
      </dl>
      {children}
    </div>
  );
}

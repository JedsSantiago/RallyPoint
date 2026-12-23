import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import { addDays } from "@/lib/clock";
import { formatLongDate } from "@/lib/format";

type Props = { dates: string[]; value: string; onPick(d: string): void; onClose(): void };

const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/** Month calendar for the bookable dates (in order, first one is today). Arrow keys move, Enter picks, Esc closes. */
export default function Calendar({ dates, value, onPick, onClose }: Props) {
  const [month, setMonth] = useState(value.slice(0, 7));
  const [cursor, setCursor] = useState(value); // the day the arrow keys are on
  const cursorRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cursorRef.current?.focus();
  }, [cursor]);

  const first = `${month}-01`;
  const next = addDays(first, 31).slice(0, 7);
  const prev = addDays(first, -1).slice(0, 7);
  const blanks = new Date(`${first}T00:00:00Z`).getUTCDay(); // weeks start on Sunday
  const days = Array.from({ length: 31 }, (_, i) => addDays(first, i)).filter((d) => d.startsWith(month));
  const tabStop = days.includes(cursor) ? cursor : days.find((d) => dates.includes(d));

  const arrow = (label: string, to: string, off: boolean, Icon: typeof ArrowLeft) => (
    <button
      type="button"
      aria-label={label}
      aria-disabled={off}
      onClick={() => !off && setMonth(to)}
      className="flex size-11 items-center justify-center rounded-full transition hover:bg-linen aria-disabled:cursor-not-allowed aria-disabled:opacity-30 aria-disabled:hover:bg-transparent"
    >
      <Icon className="size-[18px]" />
    </button>
  );

  return (
    <div
      role="group"
      aria-label="Choose a date"
      className="col-span-2 rounded-[18px] border border-line bg-sand p-3"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault(); // close the calendar, not the whole pop-up
          onClose();
        }
      }}
    >
      <div className="flex items-center justify-between">
        {arrow("Previous month", prev, prev < dates[0].slice(0, 7), ArrowLeft)}
        <p aria-live="polite" className="font-serif text-[20px]">{monthName.format(new Date(`${first}T00:00:00Z`))}</p>
        {arrow("Next month", next, next > dates[dates.length - 1].slice(0, 7), ArrowRight)}
      </div>
      <div className="mt-1 grid grid-cols-7 justify-items-center gap-y-0.5">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <span key={d} aria-hidden="true" className="py-1.5 text-[12px] font-semibold text-muted">{d}</span>
        ))}
        {days.map((d, i) => {
          const on = d === value;
          const today = d === dates[0];
          return (
            <button
              key={d}
              ref={d === cursor ? cursorRef : undefined}
              type="button"
              disabled={!dates.includes(d)}
              aria-pressed={on}
              aria-label={`${formatLongDate(d)}${today ? ", today" : ""}`}
              tabIndex={d === tabStop ? 0 : -1}
              style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}
              onClick={() => onPick(d)}
              onKeyDown={(e) => {
                if (!STEP[e.key]) return;
                e.preventDefault();
                const to = addDays(d, STEP[e.key]);
                if (!dates.includes(to)) return;
                setCursor(to);
                setMonth(to.slice(0, 7));
              }}
              className={`relative size-10 rounded-full text-[15px] transition outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-offset-2 focus-visible:ring-offset-sand disabled:text-muted/45 ${
                on ? "bg-olive font-semibold text-paper" : "enabled:bg-paper enabled:hover:bg-linen"
              }`}
            >
              {Number(d.slice(8))}
              {today && <i aria-hidden="true" className={`absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full ${on ? "bg-ball" : "bg-olive"}`} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

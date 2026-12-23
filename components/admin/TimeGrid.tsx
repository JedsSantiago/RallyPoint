import { useEffect, useRef } from "react";
import { formatTime } from "@/lib/format";

type Props = { title: string; hint: string; times: number[]; value: number; isFree(t: number): boolean; onPick(t: number): void; onClose(): void };

const COLUMNS = 4;
const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS };

/** Every time of the day at once, no scrolling list. Arrow keys move, Enter picks, Esc closes. */
export default function TimeGrid({ title, hint, times, value, isFree, onPick, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = ref.current!;
    (panel.querySelector<HTMLElement>("[aria-pressed=true]:enabled") ?? panel.querySelector<HTMLElement>("button:enabled"))?.focus();
    panel.scrollIntoView({ block: "nearest" });
  }, []);
  const free = times.filter(isFree);

  return (
    <div
      ref={ref}
      role="group"
      aria-label={title}
      className="col-span-2 rounded-[18px] border border-line bg-sand p-3"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault(); // close the grid, not the whole pop-up
          onClose();
        }
        const step = STEP[e.key];
        if (!step) return;
        e.preventDefault();
        const all = [...ref.current!.querySelectorAll("button")];
        let i = all.indexOf(document.activeElement as HTMLButtonElement) + step;
        while (all[i]?.disabled) i += step;
        all[i]?.focus();
      }}
    >
      <p className="mb-2 text-center font-serif text-[20px]">{title}</p>
      <div className="grid grid-cols-4 gap-1.5">
        {times.map((t) => (
          <button
            key={t}
            type="button"
            disabled={!free.includes(t)}
            aria-pressed={t === value}
            onClick={() => onPick(t)}
            className={`h-11 whitespace-nowrap rounded-full text-[13px] lg:text-[14px] transition outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-offset-2 focus-visible:ring-offset-sand disabled:text-muted/45 disabled:line-through ${
              t === value ? "enabled:bg-olive enabled:font-semibold enabled:text-paper" : "enabled:bg-paper enabled:hover:bg-linen"
            }`}
          >
            {formatTime(t)}
          </button>
        ))}
      </div>
      <p className="mt-2.5 text-center text-[13px] text-muted">
        {free.length ? hint : "Nothing free here. Try another court or date."}
      </p>
    </div>
  );
}

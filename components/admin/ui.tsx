// Small shared pieces of the admin demo.
import { CLUB } from "@/lib/config";
import { formatTime } from "@/lib/format";

export const input =
  "h-11 w-full min-w-0 rounded-[12px] border border-muted/60 bg-paper px-3 text-[16px] outline-none focus:border-olive focus:ring-2 focus:ring-olive/20 disabled:opacity-50 lg:text-[15px]";
const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold transition disabled:opacity-40";
export const primary = `${btn} bg-olive text-paper hover:bg-olive-deep`;
export const secondary = `${btn} border border-ink/70 hover:bg-sand`;
export const danger = `${btn} border border-clay text-clay hover:bg-clay/10`;
export const textButton = "min-h-11 px-1 text-[14px] font-semibold text-olive underline decoration-1 underline-offset-[5px]";

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-[13px] font-semibold">{label}</span>
      {children}
    </label>
  );
}

export function Card({ title, hint, children, className = "" }: { title: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[20px] border border-line bg-paper p-[18px] lg:p-6 ${className}`}>
      <h2 className="font-serif text-[24px] leading-tight">{title}</h2>
      {hint && <p className="mt-1 text-[14px] text-muted">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Stats({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-[16px] border border-line bg-paper px-4 py-3">
          <dt className="text-[13px] text-muted">{label}</dt>
          <dd className="mt-0.5 font-serif text-[26px] leading-tight">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Hour marks from one time to another, both included. */
export const hourMarks = (from: number, to: number) =>
  Array.from({ length: Math.max(0, (to - from) / CLUB.slotMinutes + 1) }, (_, i) => from + i * CLUB.slotMinutes);

export function TimeSelect({ from, to, value, onChange }: { from: number; to: number; value: number; onChange(t: number): void }) {
  return (
    <select className={input} value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {hourMarks(from, to).map((t) => (
        <option key={t} value={t}>{formatTime(t)}</option>
      ))}
    </select>
  );
}

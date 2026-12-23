import { useEffect, useRef, useState } from "react";
import Calendar from "@/components/admin/Calendar";
import TimeGrid from "@/components/admin/TimeGrid";
import { danger, Field, hourMarks, input, primary, secondary, textButton } from "@/components/admin/ui";
import { CalendarIcon, Clock } from "@/components/icons";
import { canPlace, dayBookings, moveBooking, sources, staffAdd, updateBooking, type Booking } from "@/lib/bookings";
import { CLUB } from "@/lib/config";
import { formatLongDate, formatMoney, formatShortDate, formatSlot, formatTime } from "@/lib/format";
import type { Market } from "@/lib/market";
import { amount } from "@/lib/report";
import { priceFor, type Discount, type Settings } from "@/lib/settings";

type Kind = "booking" | "block" | "event";
export type Open = { add: Kind; date: string; courtId: string; start: number } | { view: string; date: string; courtId: string };
type Props = { m: Market; s: Settings; now: Date; dates: string[]; open: Open; onClose(): void };

const ERRORS = {
  taken: "That time is already taken or blocked. Choose another.",
  invalid: "That time isn't available. Check the opening hours and whether it has already passed.",
};
const TYPES: Record<Kind, string> = { booking: "Booking", block: "Block time", event: "Event" };

/** Add or manage one entry on the calendar, in a native modal dialog. */
export default function EntryDialog(props: Props) {
  const { open, m, onClose } = props;
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const b = "view" in open ? dayBookings(open.date, open.courtId, m, undefined, props.now).find((x) => x.id === open.view) : undefined;

  return (
    <dialog
      ref={ref}
      aria-labelledby="entry-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[92dvh] w-[calc(100%-24px)] max-w-[480px] overflow-y-auto [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin] rounded-[22px] bg-paper text-ink backdrop:bg-ink/50"
    >
      <div className="p-5 lg:p-7">
        <button type="button" onClick={onClose} className={`${textButton} float-right -mt-2`}>Close</button>
        {"add" in open ? <Add {...props} open={open} /> : b ? <View {...props} b={b} /> : <h2 id="entry-title">This booking has changed.</h2>}
      </div>
    </dialog>
  );
}

const Title = ({ children }: { children: React.ReactNode }) => <h2 id="entry-title" className="font-serif text-[28px] leading-tight">{children}</h2>;

type Spot = { date: string; courtId: string; start: number };
type SlotProps = {
  s: Settings;
  dates: string[];
  slot: Spot;
  end: number;
  canStart(t: number): boolean;
  canEnd?(t: number): boolean; // left out when the length is fixed
  onChange(x: Partial<Spot>): void;
  onEnd?(t: number): void;
};

/** Date, court, start and end. Tapping date, start or end opens its picker below the row, one at a time. */
function SlotFields({ s, dates, slot, end, canStart, canEnd, onChange, onEnd }: SlotProps) {
  const [picking, setPicking] = useState<"Date" | "Start" | "End" | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const done = () => {
    setPicking(null);
    opener.current?.focus();
  };
  const field = (name: "Date" | "Start" | "End", text: string, spoken: string, Icon: typeof Clock) => (
    <div className="min-w-0">
      <span className="mb-1.5 block text-[13px] font-semibold">{name}</span>
      <button
        type="button"
        aria-expanded={picking === name}
        aria-label={`${name}, ${spoken}`}
        onClick={(e) => {
          opener.current = e.currentTarget;
          setPicking(picking === name ? null : name);
        }}
        className={`${input} flex items-center justify-between gap-2 text-left ${picking === name ? "border-olive ring-2 ring-olive/20" : ""}`}
      >
        <span className="truncate">{text}</span>
        <Icon className="size-[18px] shrink-0 text-olive" />
      </button>
    </div>
  );
  return (
    <>
      {field("Date", formatShortDate(slot.date), formatLongDate(slot.date), CalendarIcon)}
      <Field label="Court">
        <select className={input} value={slot.courtId} onChange={(e) => onChange({ courtId: e.target.value })}>
          {s.courts.map((c) => <option key={c.id} value={c.id} disabled={!c.open}>{c.name}</option>)}
        </select>
      </Field>
      {picking === "Date" && <Calendar dates={dates} value={slot.date} onPick={(date) => { onChange({ date }); done(); }} onClose={done} />}
      {field("Start", formatTime(slot.start), formatTime(slot.start), Clock)}
      {onEnd ? field("End", formatTime(end), formatTime(end), Clock) : <span />}
      {picking === "Start" && (
        <TimeGrid key="start" title="Start time" hint={onEnd ? "Crossed-out times are taken or have passed." : "Crossed-out times don’t have enough free hours."} times={hourMarks(s.openMinute, s.closeMinute - CLUB.slotMinutes)} value={slot.start} isFree={canStart} onPick={(start) => { onChange({ start }); done(); }} onClose={done} />
      )}
      {picking === "End" && onEnd && canEnd && (
        <TimeGrid key="end" title="End time" hint="It has to end before the next booking on this court." times={hourMarks(slot.start + CLUB.slotMinutes, s.closeMinute)} value={end} isFree={canEnd} onPick={(t) => { onEnd(t); done(); }} onClose={done} />
      )}
    </>
  );
}

function Add({ m, s, now, dates, open, onClose }: Props & { open: Extract<Open, { add: Kind }> }) {
  const [kind, setKind] = useState<Kind>(open.add);
  const [slot, setSlot] = useState({ date: open.date, courtId: open.courtId, start: open.start });
  const [length, setLength] = useState<number>(CLUB.slotMinutes);
  const [source, setSource] = useState(sources(m)[0]);
  const [rate, setRate] = useState("standard");
  const [error, setError] = useState<string | null>(null);
  const end = Math.min(slot.start + length, s.closeMinute); // a new start keeps the same length
  const promo = s.promos.find((p) => p.code === rate);
  const discount: Discount = { member: rate === "member", percentOff: promo?.percent };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const name = text("name");
    if (kind !== "block" && name.length < 2) return setError(kind === "event" ? "Enter the event's name." : "Enter the player's name.");
    const r = staffAdd(
      {
        ...slot,
        end,
        guest: { name: name || "Blocked", mobile: text("mobile"), email: "" },
        ...(kind === "booking" && { source, discount, paid: f.get("paid") === "on" }),
        ...(kind === "block" && { kind }),
        ...(kind === "event" && { kind, event: { spots: Math.max(1, Math.round(Number(f.get("spots")))), fee: Math.max(0, Math.round(Number(f.get("fee")) * 100)), players: [] } }),
      },
      m, undefined, now,
    );
    if (r.ok) onClose();
    else setError(ERRORS[r.error]);
  };

  return (
    <form onSubmit={submit} noValidate>
      <Title>Add to the calendar</Title>
      <div role="group" aria-label="Type" className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-sand p-1">
        {(Object.keys(TYPES) as Kind[]).map((k) => (
          <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className={`h-11 rounded-full text-[14px] font-semibold ${k === kind ? "bg-olive text-paper" : "hover:bg-linen"}`}>
            {TYPES[k]}
          </button>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4">
        <SlotFields
          s={s}
          dates={dates}
          slot={slot}
          end={end}
          canStart={(t) => canPlace({ ...slot, start: t, end: t + CLUB.slotMinutes }, m, now)}
          canEnd={(t) => canPlace({ ...slot, end: t }, m, now)}
          onChange={(x) => { setSlot({ ...slot, ...x }); setError(null); }}
          onEnd={(t) => { setLength(t - slot.start); setError(null); }}
        />
        <Field label={kind === "booking" ? "Player's name" : kind === "block" ? "Reason (optional)" : "Event name"} className="col-span-2">
          <input name="name" className={input} placeholder={kind === "block" ? "Maintenance, private group…" : kind === "event" ? "Beginner clinic" : ""} />
        </Field>
        {kind === "booking" && (
          <>
            <Field label="Mobile (optional)">
              <input name="mobile" type="tel" className={input} />
            </Field>
            <Field label="Booked by">
              <select className={input} value={source} onChange={(e) => setSource(e.target.value)}>
                {sources(m).map((x) => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Rate" className="col-span-2">
              <select className={input} value={rate} onChange={(e) => setRate(e.target.value)}>
                <option value="standard">Standard rate</option>
                <option value="member">Member rate</option>
                {s.promos.map((p) => <option key={p.code} value={p.code}>Promo {p.code}, {p.percent}% off</option>)}
              </select>
            </Field>
            <label className="col-span-2 flex min-h-11 items-center gap-3">
              <input name="paid" type="checkbox" className="size-5 accent-olive" /> Already paid
            </label>
          </>
        )}
        {kind === "event" && (
          <>
            <Field label="Spots"><input name="spots" type="number" min="1" defaultValue="16" className={input} /></Field>
            <Field label={`Fee per player (${m.currency === "PHP" ? "₱" : "$"})`}><input name="fee" type="number" min="0" defaultValue={m.currency === "PHP" ? "250" : "10"} className={input} /></Field>
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-4 text-[14px] text-clay">{error}</p>}
      <button type="submit" className={`${primary} mt-6 w-full`}>
        {kind === "booking" ? `Add booking · ${formatMoney(priceFor({ start: slot.start, end }, s, discount), m)}` : kind === "block" ? "Block this time" : "Add event"}
      </button>
    </form>
  );
}

function View({ m, s, now, dates, b, onClose }: Props & { b: Booking }) {
  const [mode, setMode] = useState<"view" | "move" | "cancel">("view");
  const [to, setTo] = useState({ date: b.date, courtId: b.courtId, start: b.start });
  const [error, setError] = useState<string | null>(null);
  const court = s.courts.find((c) => c.id === b.courtId)?.name ?? b.courtId;
  const noun = b.kind === "block" ? "block" : b.kind === "event" ? "event" : "booking";
  const facts: [string, string][] = [
    ["When", `${formatLongDate(b.date)}, ${formatSlot(b.start, b.end)}`],
    ["Court", court],
    ...(b.kind
      ? []
      : ([["Mobile", b.guest.mobile || "Not given"], ["Email", b.guest.email || "Not given"], ["Booked by", b.source ?? "Website"], ["Reference", b.id]] as [string, string][])),
    ...(b.kind === "block" ? [] : ([["Total", formatMoney(amount(b), m)], ["Payment", b.paid ? "Paid" : "Unpaid"]] as [string, string][])),
  ];
  const patch = (p: Partial<Booking>) => updateBooking(b, p, m);
  const move = () => {
    const e = moveBooking(b, to, m, undefined, now);
    if (e) setError(ERRORS[e]);
    else onClose();
  };

  return (
    <>
      <Title>{b.guest.name}</Title>
      <dl className="mt-4 border-t border-line text-[15px]">
        {facts.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5">
            <dt className="shrink-0 text-muted">{k}</dt>
            <dd className="min-w-0 break-words text-right">{v}</dd>
          </div>
        ))}
      </dl>

      {b.event && mode === "view" && <SignUps event={b.event} onChange={(event) => patch({ event })} />}

      {mode === "view" && (
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          {b.kind !== "block" && <button type="button" className={b.paid ? secondary : primary} onClick={() => patch({ paid: !b.paid })}>{b.paid ? "Mark unpaid" : "Mark as paid"}</button>}
          {!b.kind && <button type="button" className={b.checkedIn ? secondary : primary} onClick={() => patch({ checkedIn: !b.checkedIn })}>{b.checkedIn ? "Undo check-in" : "Check in"}</button>}
          <button type="button" className={secondary} onClick={() => setMode("move")}>Move</button>
          <button type="button" className={danger} onClick={() => setMode("cancel")}>{b.kind === "block" ? "Unblock" : `Cancel ${noun}`}</button>
        </div>
      )}
      {mode === "move" && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4">
            <SlotFields
              s={s}
              dates={dates}
              slot={to}
              end={to.start + b.end - b.start}
              canStart={(t) => canPlace({ ...to, start: t, end: t + b.end - b.start }, m, now, b.id)}
              onChange={(x) => { setTo({ ...to, ...x }); setError(null); }}
            />
          </div>
          <p className="mt-3 text-[14px] text-muted">Same length{b.kind ? "" : " and price"}: {formatSlot(to.start, to.start + b.end - b.start)}.</p>
          {error && <p role="alert" className="mt-3 text-[14px] text-clay">{error}</p>}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button type="button" className={secondary} onClick={() => setMode("view")}>Back</button>
            <button type="button" className={primary} onClick={move}>Move here</button>
          </div>
        </>
      )}
      {mode === "cancel" && (
        <>
          <p className="mt-5">Remove this {noun}? The hours go back to free for players.</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button type="button" className={secondary} onClick={() => setMode("view")}>Keep it</button>
            <button type="button" className={danger} onClick={() => { updateBooking(b, null, m); onClose(); }}>Yes, remove</button>
          </div>
        </>
      )}
    </>
  );
}

function SignUps({ event, onChange }: { event: NonNullable<Booking["event"]>; onChange(e: NonNullable<Booking["event"]>): void }) {
  const full = event.players.length >= event.spots;
  return (
    <div className="mt-5">
      <h3 className="text-[15px] font-semibold">Sign-ups, {event.players.length} of {event.spots}</h3>
      <ul className="mt-1 max-h-48 overflow-y-auto">
        {event.players.map((p, i) => (
          <li key={i} className="flex items-center justify-between border-b border-line text-[15px]">
            <span className="min-w-0 truncate">{p}</span>
            <button type="button" aria-label={`Remove ${p}`} className={textButton} onClick={() => onChange({ ...event, players: event.players.filter((_, k) => k !== i) })}>Remove</button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const name = String(new FormData(e.currentTarget).get("player")).trim();
          if (!name || full) return;
          onChange({ ...event, players: [...event.players, name] });
          e.currentTarget.reset();
        }}
      >
        <input name="player" aria-label="Player's name" placeholder={full ? "Event is full" : "Player's name"} disabled={full} className={input} />
        <button type="submit" disabled={full} className={`${secondary} shrink-0`}>Add</button>
      </form>
    </div>
  );
}

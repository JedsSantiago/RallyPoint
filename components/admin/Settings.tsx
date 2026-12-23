import { useState } from "react";
import { Card, Field, input, primary, secondary, textButton, TimeSelect } from "@/components/admin/ui";
import { dayBookings, newId } from "@/lib/bookings";
import { CLUB } from "@/lib/config";
import { formatShortDate } from "@/lib/format";
import type { Market } from "@/lib/market";
import { saveSettings, type Role, type Settings } from "@/lib/settings";

type Props = { m: Market; s: Settings; dates: string[]; now: Date };
const row = "flex items-center justify-between gap-3 border-b border-line py-2";

/** Courts, hours, rates, blocked dates and staff. Every change saves at once and reaches the player side. */
export default function SettingsTab({ m, s, dates, now }: Props) {
  const [saved, setSaved] = useState(0);
  const save = (x: Partial<Settings>) => {
    saveSettings({ ...s, ...x }, m);
    setSaved((n) => n + 1);
  };
  const sign = m.currency === "PHP" ? "₱" : "$";

  // Uncontrolled: saves when you leave the field. The key puts the old amount back if the new one isn't a price.
  const Rate = (label: string, key: "dayRate" | "nightRate" | "memberRate") => (
    <Field label={`${label} (${sign}/hour)`}>
      <input
        key={s[key]}
        type="number"
        min="1"
        defaultValue={s[key] / 100}
        className={input}
        onBlur={(e) => {
          const cents = Math.round(Number(e.target.value) * 100);
          if (cents > 0 && cents !== s[key]) save({ [key]: cents });
          else e.target.value = String(s[key] / 100);
        }}
      />
    </Field>
  );

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[32px] leading-none lg:text-[44px]">Settings</h1>
          <p className="mt-2 text-muted">Changes save right away and show on the player side.</p>
        </div>
        <p role="status" className="text-[14px] font-semibold text-olive">{saved > 0 && "Changes saved"}</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card title="Courts" hint="Turn a court off to hide it from players.">
          <ul>
            {s.courts.map((c) => (
              <li key={c.id} className={row}>
                <input
                  key={c.name}
                  aria-label={`Name of ${c.name}`}
                  defaultValue={c.name}
                  maxLength={30}
                  className={input}
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    if (name && name !== c.name) save({ courts: s.courts.map((x) => (x.id === c.id ? { ...x, name } : x)) });
                    else e.target.value = c.name;
                  }}
                />
                <label className="flex min-h-11 shrink-0 items-center gap-2 text-[14px]">
                  <input
                    type="checkbox"
                    aria-label={`${c.name} is open`}
                    className="size-5 accent-olive"
                    checked={c.open}
                    disabled={c.open && s.courts.filter((x) => x.open).length === 1}
                    onChange={(e) => save({ courts: s.courts.map((x) => (x.id === c.id ? { ...x, open: e.target.checked } : x)) })}
                  />
                  Open
                </label>
              </li>
            ))}
          </ul>
          <button type="button" className={`${secondary} mt-4`} onClick={() => save({ courts: [...s.courts, { id: newId(), name: `Court ${s.courts.length + 1}`, open: true }] })}>Add a court</button>
        </Card>

        <Card title="Hours and rates" hint="The night rate starts at the time you set. Bookings already made keep their price.">
          <div className="grid grid-cols-2 gap-x-3 gap-y-4">
            <Field label="Opens"><TimeSelect from={0} to={s.closeMinute - CLUB.slotMinutes} value={s.openMinute} onChange={(openMinute) => save({ openMinute })} /></Field>
            <Field label="Closes"><TimeSelect from={s.openMinute + CLUB.slotMinutes} to={1440} value={s.closeMinute} onChange={(closeMinute) => save({ closeMinute })} /></Field>
            {Rate("Day rate", "dayRate")}
            {Rate("Night rate", "nightRate")}
            <Field label="Night rate starts"><TimeSelect from={0} to={1440 - CLUB.slotMinutes} value={s.nightFrom} onChange={(nightFrom) => save({ nightFrom })} /></Field>
            {Rate("Member rate", "memberRate")}
          </div>
        </Card>

        <Card title="Blocked dates" hint="Close one court or the whole club for a day. To block a few hours, tap them on the schedule.">
          <ul>
            {s.blocked.map((b) => {
              const courts = b.courtId === "all" ? s.courts : s.courts.filter((c) => c.id === b.courtId);
              const booked = courts.flatMap((c) => dayBookings(b.date, c.id, m, undefined, now)).filter((x) => x.kind !== "block").length;
              return (
                <li key={b.id} className={row}>
                  <span className="min-w-0">
                    <span className="block font-semibold">{formatShortDate(b.date)}, {b.courtId === "all" ? "all courts" : (courts[0]?.name ?? "court")}</span>
                    <span className="block truncate text-[14px] text-muted">{b.reason}</span>
                    {booked > 0 && <span className="block text-[14px] text-clay">{booked} already on this day. Move or cancel {booked === 1 ? "it" : "them"} on the schedule.</span>}
                  </span>
                  <button type="button" aria-label={`Unblock ${formatShortDate(b.date)}`} className={textButton} onClick={() => save({ blocked: s.blocked.filter((x) => x.id !== b.id) })}>Unblock</button>
                </li>
              );
            })}
          </ul>
          <form
            className="mt-4 grid grid-cols-2 gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              save({ blocked: [...s.blocked, { id: newId(), date: String(f.get("date")), courtId: String(f.get("court")), reason: String(f.get("reason")).trim() || "Closed" }] });
              e.currentTarget.reset();
            }}
          >
            <Field label="Date"><select name="date" className={input}>{dates.map((d) => <option key={d} value={d}>{formatShortDate(d)}</option>)}</select></Field>
            <Field label="Court"><select name="court" className={input}><option value="all">All courts</option>{s.courts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Reason" className="col-span-2"><input name="reason" className={input} placeholder="Holiday, tournament…" /></Field>
            <button type="submit" className={`${primary} col-span-2`}>Block this date</button>
          </form>
        </Card>

        <Card title="Staff" hint="Owners see everything. Front desk sees the schedule and events. Switch views at the top of the page.">
          <ul>
            {s.staff.map((x) => (
              <li key={x.id} className={row}>
                <span className="min-w-0 truncate">{x.name}</span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="text-[14px] text-muted">{x.role}</span>
                  <button type="button" aria-label={`Remove ${x.name}`} disabled={x.role === "Owner" && s.staff.filter((y) => y.role === "Owner").length === 1} className={`${textButton} disabled:opacity-40`} onClick={() => save({ staff: s.staff.filter((y) => y.id !== x.id) })}>Remove</button>
                </span>
              </li>
            ))}
          </ul>
          <form
            className="mt-4 grid grid-cols-2 gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const name = String(f.get("name")).trim();
              if (!name) return;
              save({ staff: [...s.staff, { id: newId(), name, role: String(f.get("role")) as Role }] });
              e.currentTarget.reset();
            }}
          >
            <Field label="Name"><input name="name" required className={input} /></Field>
            <Field label="Role"><select name="role" className={input} defaultValue="Front desk"><option>Front desk</option><option>Owner</option></select></Field>
            <button type="submit" className={`${primary} col-span-2`}>Add staff</button>
          </form>
        </Card>
      </div>
    </>
  );
}

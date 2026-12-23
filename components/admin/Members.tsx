import { Card, Field, input, primary, textButton } from "@/components/admin/ui";
import { newId } from "@/lib/bookings";
import { formatMoney } from "@/lib/format";
import type { Market } from "@/lib/market";
import { saveSettings, type Settings } from "@/lib/settings";

const PLANS = ["Monthly", "Yearly", "10-hour pack"];

/** Memberships, packages and promo codes. */
export default function Members({ m, s }: { m: Market; s: Settings }) {
  const save = (x: Partial<Settings>) => saveSettings({ ...s, ...x }, m);
  const onAdd = (add: (text: (k: string) => string) => boolean) => (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (add((k) => String(f.get(k) ?? "").trim())) e.currentTarget.reset();
  };
  const row = "flex items-center justify-between gap-4 border-b border-line py-1.5";

  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      <Card title="Members and packages" hint={`Members pay ${formatMoney(s.memberRate, m)} an hour. Choose “Member rate” when you add their booking.`}>
        <ul>
          {s.members.map((x) => (
            <li key={x.id} className={row}>
              <span className="min-w-0"><span className="block truncate font-semibold">{x.name}</span><span className="text-[14px] text-muted">{x.plan}, until {x.until}</span></span>
              <button type="button" aria-label={`Remove ${x.name}`} className={textButton} onClick={() => save({ members: s.members.filter((y) => y.id !== x.id) })}>Remove</button>
            </li>
          ))}
        </ul>
        <form className="mt-4 grid grid-cols-2 gap-3" onSubmit={onAdd((t) => { if (!t("name") || !t("until")) return false; save({ members: [...s.members, { id: newId(), name: t("name"), plan: t("plan"), until: t("until") }] }); return true; })}>
          <Field label="Name" className="col-span-2"><input name="name" required className={input} /></Field>
          <Field label="Plan"><select name="plan" className={input}>{PLANS.map((p) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Valid until"><input name="until" type="date" required className={input} /></Field>
          <button type="submit" className={`${primary} col-span-2`}>Add member</button>
        </form>
      </Card>
      <Card title="Promo codes" hint="Pick a code when you add a booking to take the discount off.">
        <ul>
          {s.promos.map((p) => (
            <li key={p.code} className={row}>
              <span><span className="font-mono font-semibold">{p.code}</span> <span className="text-muted">{p.percent}% off</span></span>
              <button type="button" aria-label={`Remove ${p.code}`} className={textButton} onClick={() => save({ promos: s.promos.filter((y) => y.code !== p.code) })}>Remove</button>
            </li>
          ))}
        </ul>
        <form className="mt-4 grid grid-cols-2 gap-3" onSubmit={onAdd((t) => { const code = t("code").toUpperCase(); const percent = Number(t("percent")); if (!code || !(percent >= 1 && percent <= 100)) return false; save({ promos: [...s.promos.filter((p) => p.code !== code), { code, percent }] }); return true; })}>
          <Field label="Code"><input name="code" required className={`${input} uppercase`} /></Field>
          <Field label="Percent off"><input name="percent" type="number" min="1" max="100" required className={input} /></Field>
          <button type="submit" className={`${primary} col-span-2`}>Add code</button>
        </form>
      </Card>
    </div>
  );
}

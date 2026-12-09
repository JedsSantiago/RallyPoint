import { formatDuration, formatLongDate, formatPeso, formatSlot } from "@/lib/format";
import { priceCentavos } from "@/lib/slots";

type Props = { courtName: string; date: string; start: number; end: number };

/** Court / date / time / length / total, shared by the details step and the confirmation page. */
export default function Summary({ courtName, date, start, end }: Props) {
  const rows = [
    ["Court", courtName],
    ["Date", formatLongDate(date)],
    ["Time", formatSlot(start, end)],
    ["Length", formatDuration(end - start)],
    ["Total", formatPeso(priceCentavos(end - start))],
  ];
  return (
    <dl className="divide-y divide-line">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between py-2 text-sm">
          <dt className="text-muted">{k}</dt>
          <dd className={k === "Total" ? "font-semibold" : ""}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

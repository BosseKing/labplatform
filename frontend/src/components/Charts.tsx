import { useState } from "react";
import { cn } from "./ui";

/**
 * Graphiques à une seule série : une couleur (vert pin), pas de légende, une infobulle au survol
 * et un tableau lisible par les lecteurs d'écran.
 */

export function ColumnChart({
  data,
  format = (v) => String(v),
  height = 180,
  label,
}: {
  data: { label: string; value: number }[];
  format?: (v: number) => string;
  height?: number;
  label: string;
}) {
  const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 });
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  const ticks = [0, 0.5, 1].map((t) => t * max);

  return (
    <figure className="px-5 pb-4 pt-5">
      <div className="relative flex gap-3" style={{ height }}>
        <div className="flex w-12 shrink-0 flex-col-reverse justify-between text-right text-[11px] text-slate-450 tabular" aria-hidden>
          {ticks.map((t) => <span key={t} className="-translate-y-1/2 whitespace-nowrap first:translate-y-0">{compact.format(Math.round(t))}</span>)}
        </div>
        <div className="relative flex flex-1 items-end gap-[2px] border-b border-ink/20">
          {[0.5, 1].map((t) => (
            <span key={t} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink/[0.08]" style={{ bottom: `${t * 100}%` }} aria-hidden />
          ))}
          {data.map((d, i) => (
            <div
              key={d.label}
              className="relative flex h-full flex-1 items-end justify-center"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              aria-hidden
            >
              <div
                className={cn("w-full max-w-[56px] rounded-t-[4px] transition-colors", hover === i ? "bg-pine-dark" : "bg-pine")}
                style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 2 : 0 }}
              />
              {hover === i && (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-[12px] text-white shadow">
                  <span className="text-white/70">{d.label}</span> · <span className="tabular">{format(d.value)}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="ml-[60px] mt-1.5 flex gap-[2px] text-[11px] text-slate-450" aria-hidden>
        {data.map((d) => <span key={d.label} className="flex-1 truncate text-center">{d.label}</span>)}
      </div>
      <DataTable label={label} rows={data.map((d) => [d.label, format(d.value)])} />
    </figure>
  );
}

export function BarList({
  data,
  format = (v) => String(v),
  label,
}: {
  data: { label: string; value: number; hint?: string }[];
  format?: (v: number) => string;
  label: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <figure className="space-y-3 px-5 py-4">
      {data.map((d) => (
        <div key={d.label} className="group" title={`${d.label} : ${format(d.value)}`}>
          <div className="mb-1 flex justify-between gap-3 text-[13px]">
            <span className="truncate">{d.label}</span>
            <span className="tabular text-ink-soft">{format(d.value)}{d.hint && <span className="ml-1 text-slate-450">{d.hint}</span>}</span>
          </div>
          <div className="h-2 rounded-full bg-ink/[0.06]" aria-hidden>
            <div className="h-full rounded-full bg-pine transition-colors group-hover:bg-pine-dark" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
      <DataTable label={label} rows={data.map((d) => [d.label, format(d.value)])} />
    </figure>
  );
}

function DataTable({ label, rows }: { label: string; rows: string[][] }) {
  return (
    <table className="sr-only">
      <caption>{label}</caption>
      <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody>
    </table>
  );
}

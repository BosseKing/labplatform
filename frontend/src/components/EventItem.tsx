import { EVENT_TYPE, fmtTime } from "@/lib/format";
import type { LabEvent } from "@/lib/types";
import { cn } from "./ui";

const typeColor: Record<string, string> = {
  seminar: "bg-pine",
  defense: "bg-[#7A4E8C]",
  conference: "bg-[#3D5A80]",
  workshop: "bg-amber",
  meeting: "bg-ink-muted",
  other: "bg-ink-muted",
};

/** Un événement présenté comme une page d'agenda : la date en colonne, le reste à droite. */
export function EventItem({ event, compact, onClick }: { event: LabEvent; compact?: boolean; onClick?: () => void }) {
  const d = new Date(event.starts_at);
  const day = d.getDate();
  const month = new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(d).replace(".", "");
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      onClick={onClick}
      className={cn("flex w-full gap-4 text-left", compact ? "px-5 py-3" : "px-5 py-4", onClick && "hover:bg-paper")}
    >
      <div className="w-10 shrink-0 text-center">
        <p className="font-serif text-[24px] leading-none tabular">{day}</p>
        <p className="mt-0.5 text-[12px] text-slate-450">{month}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[12px] text-slate-450">
          <span className={cn("h-2 w-2 rounded-full", typeColor[event.type])} aria-hidden />
          {EVENT_TYPE[event.type]} · {fmtTime(event.starts_at)}–{fmtTime(event.ends_at)}
        </p>
        <p className={cn("mt-0.5 font-medium leading-snug", compact ? "text-[14px]" : "text-[15px]")}>{event.title}</p>
        {!compact && (event.location || event.speaker) && (
          <p className="mt-0.5 text-[13px] text-slate-450">
            {[event.speaker, event.location].filter(Boolean).join(" · ")}
          </p>
        )}
        {compact && event.location && <p className="text-[13px] text-slate-450">{event.location}</p>}
      </div>
    </Wrapper>
  );
}

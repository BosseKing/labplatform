import { Link } from "react-router-dom";
import { fmtDate, PROJECT_STATUS } from "@/lib/format";
import type { Project } from "@/lib/types";
import { Badge, Progress } from "./ui";

export const statusTone = { active: "pine", planned: "amber", completed: "neutral", suspended: "brick" } as const;

export function ProjectLine({ project }: { project: Project }) {
  return (
    <Link to={`/projets/${project.id}`} className="grid gap-3 px-5 py-3.5 hover:bg-paper sm:grid-cols-[minmax(0,1fr)_160px] sm:items-center">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-semibold tracking-wide">{project.acronym}</span>
          <Badge tone={statusTone[project.status]}>{PROJECT_STATUS[project.status]}</Badge>
        </p>
        <p className="truncate text-[14px] text-ink-soft">{project.title}</p>
        <p className="text-[12px] text-slate-450">
          {project.team?.acronym ?? "Sans équipe"} · fin prévue {fmtDate(project.end_date)}
        </p>
      </div>
      <div>
        <div className="mb-1 flex justify-between text-[12px] text-slate-450">
          <span>Avancement</span>
          <span className="tabular">{project.progress} %</span>
        </div>
        <Progress value={project.progress} />
      </div>
    </Link>
  );
}

import Link from "next/link";
import { Trail, TrailStep } from "@/components/trail";
import { moduleStatus, type CourseProgress } from "@/features/progress/progress";
import { StepMark } from "./step-mark";

export function CourseContents({ progress, currentId, tracked }: { progress: CourseProgress; currentId: string; tracked: boolean }) {
  return (
    <nav aria-label="Course contents" className="min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-5 lg:pt-5">
      <Trail>
        {progress.modules.map((module) => (
          <TrailStep key={module.id} number={module.number} small done={tracked && module.finished}>
            <div className="pb-4 pl-9 group-last:pb-0">
              <p className="pt-1 pl-1 font-bold">{module.title}</p>
              {tracked ? <p className="pb-1 pl-1 text-small text-muted">{moduleStatus(module)}</p> : null}
              <ol>
                {module.steps.map((step) => {
                  const current = step.id === currentId;
                  return (
                    <li key={step.id}>
                      <Link
                        href={step.href}
                        aria-current={current ? "page" : undefined}
                        className={`flex min-h-11 items-center gap-2 rounded-control border px-1 py-1 text-small ${
                          current ? "border-primary bg-card font-bold text-foreground" : "border-transparent text-primary hover:underline"
                        }`}
                      >
                        {tracked ? <StepMark done={step.done} /> : <span className="shrink-0 pl-1">{step.number}</span>}
                        <span className="min-w-0">{step.kind === "quiz" ? "Module quiz" : step.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </TrailStep>
        ))}
      </Trail>
    </nav>
  );
}

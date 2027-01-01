import { Badge } from "@/components/badge";
import { LocalDate } from "./local-date";
import type { AttemptSummary } from "./queries";
import { formatDuration } from "./schemas";

export function AttemptTable({ attempts }: { attempts: AttemptSummary[] }) {
  const finished = attempts.filter((attempt) => attempt.submitted_at !== null);
  if (finished.length === 0) return null;
  return (
    <section aria-labelledby="attempts">
      <h2 id="attempts" className="mb-3 text-h2">Your attempts</h2>
      <div tabIndex={0} role="region" aria-label="Table of attempts" className="overflow-x-auto rounded-control border border-border bg-card">
        <table className="w-full text-left [overflow-wrap:normal]">
          <thead>
            <tr className="border-b border-input *:px-4 *:py-2 *:whitespace-nowrap"><th>Date</th><th>Score</th><th>Result</th><th>Time used</th></tr>
          </thead>
          <tbody>
            {finished.map((attempt) => (
              <tr key={attempt.id} className="border-border not-first:border-t *:px-4 *:py-2 *:whitespace-nowrap">
                <td><LocalDate iso={attempt.started_at} /></td>
                <td>{attempt.score}%</td>
                <td><Badge status={attempt.passed ? "Passed" : "Not passed"} /></td>
                <td>{formatDuration(Date.parse(attempt.submitted_at!) - Date.parse(attempt.started_at))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

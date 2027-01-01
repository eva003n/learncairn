import { Button } from "@/components/button";
import { Alert } from "@/components/icons";

/** What went wrong, and a way to try again. Running out of requests isn't an error, so it isn't red. */
export function Problem({ text, limit, onRetry }: { text: string; limit: boolean; onRetry?: () => void }) {
  return (
    <div role="alert" className={`flex gap-2 rounded-control border px-4 py-3 ${limit ? "border-primary text-primary" : "border-destructive text-destructive"}`}>
      <Alert className="mt-0.5 size-5" />
      <div>
        <p>{text}</p>
        {onRetry ? <Button className="mt-3" onClick={onRetry}>Try again</Button> : null}
      </div>
    </div>
  );
}

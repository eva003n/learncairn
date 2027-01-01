import { Alert, Check } from "./icons";

export type NoticeContent = { kind: "success" | "error" | "info"; text: string } | null;

/**
 * The live region stays on the page while its content changes, because screen
 * readers often miss a region that appears together with its message.
 */
export function Notice({ notice, className = "" }: { notice: NoticeContent; className?: string }) {
  return (
    <div role="status" className={notice ? className : "sr-only"}>
      {notice ? (
        <p
          className={`fade-in flex gap-2 rounded-control border bg-card px-4 py-3 ${
            { success: "border-success text-success", error: "border-destructive text-destructive", info: "border-primary text-primary" }[notice.kind]
          }`}
        >
          {notice.kind === "success" ? <Check className="mt-0.5 size-5" /> : <Alert className="mt-0.5 size-5" />}
          <span>{notice.text}</span>
        </p>
      ) : null}
    </div>
  );
}

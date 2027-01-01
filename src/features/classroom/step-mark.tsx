import { Check, Ring } from "@/components/icons";

export function StepMark({ done }: { done: boolean }) {
  return (
    <span className={`flex shrink-0 ${done ? "text-primary" : "text-input"}`}>
      {done ? <Check /> : <Ring />}
      <span className="sr-only">{done ? "Complete." : "Not complete."}</span>
    </span>
  );
}

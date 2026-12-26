const styles = {
  Draft: "border-muted text-muted",
  Published: "border-success text-success",
  Enrolled: "border-transparent bg-highlight text-highlight-foreground",
};

export function Badge({ status }: { status: keyof typeof styles }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-3 py-px text-small ${styles[status]}`}>
      {status}
    </span>
  );
}

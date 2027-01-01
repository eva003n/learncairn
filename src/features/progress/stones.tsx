const HEIGHT = 16;
const GAP = 3;
const WIDTH = 88;
const OFFSETS = [0, -4, 5, -3, 4, -2];

/** One stone for each module, stacked from the bottom. Always shown beside the same facts in text. */
export function Stones({ done, total }: { done: number; total: number }) {
  const height = total * (HEIGHT + GAP);
  return (
    <svg aria-hidden="true" width={WIDTH} height={height} viewBox={`0 0 ${WIDTH} ${height}`} className="block shrink-0">
      {Array.from({ length: total }, (_, index) => {
        const width = WIDTH - 8 - index * ((WIDTH - 40) / Math.max(total, 2));
        const placed = index < done;
        return (
          <rect
            key={index}
            x={(WIDTH - width) / 2 + OFFSETS[index % OFFSETS.length]}
            y={(total - 1 - index) * (HEIGHT + GAP) + 1}
            width={width} height={HEIGHT - 2} rx="7"
            fill={placed ? "var(--highlight)" : "none"}
            stroke={placed ? "var(--foreground)" : "var(--input)"}
            strokeWidth={placed ? 2 : 1.5}
            strokeDasharray={placed ? undefined : "4 4"}
          />
        );
      })}
    </svg>
  );
}

/** Decorative: the percentage is always written next to it. */
export function ProgressBar({ percent, className = "" }: { percent: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`block h-3 overflow-hidden rounded-full border border-foreground bg-card ${className}`}>
      <span
        className={`block h-full bg-highlight ${percent > 0 && percent < 100 ? "border-r border-foreground" : ""}`}
        style={{ width: `${percent}%` }}
      />
    </span>
  );
}

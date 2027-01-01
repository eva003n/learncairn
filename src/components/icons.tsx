import type { ReactNode } from "react";

function Icon({ children, className = "size-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

type Props = { className?: string };

export const ArrowUp = (p: Props) => <Icon {...p}><path d="M10 16V4M5 9l5-5 5 5" /></Icon>;
export const ArrowDown = (p: Props) => <Icon {...p}><path d="M10 4v12M5 11l5 5 5-5" /></Icon>;
export const More = (p: Props) => <Icon {...p}><path d="M4 10h.01M10 10h.01M16 10h.01" strokeWidth="3" /></Icon>;
export const MenuIcon = (p: Props) => <Icon {...p}><path d="M3 5h14M3 10h14M3 15h14" /></Icon>;
export const Close = (p: Props) => <Icon {...p}><path d="M5 5l10 10M15 5L5 15" /></Icon>;
export const Chevron = (p: Props) => <Icon {...p}><path d="M5 7.5l5 5 5-5" /></Icon>;
export const Lock = (p: Props) => <Icon {...p}><rect x="4" y="9" width="12" height="8" rx="2" /><path d="M7 9V6a3 3 0 0 1 6 0v3" /></Icon>;
export const Alert = (p: Props) => <Icon {...p}><circle cx="10" cy="10" r="7.5" /><path d="M10 6v4.5M10 13.5h.01" /></Icon>;
export const Back = (p: Props) => <Icon {...p}><path d="M12 5l-5 5 5 5" /></Icon>;
export const Clock = (p: Props) => <Icon {...p}><circle cx="10" cy="10" r="7" /><path d="M10 6v4l2.5 2" /></Icon>;
export const Ring = (p: Props) => <Icon {...p}><circle cx="10" cy="10" r="7.5" /></Icon>;
export const Tick = (p: Props) => <Icon {...p}><path d="M4 10.5l4 4 8-9" /></Icon>;
export const Quiz = (p: Props) => <Icon {...p}><rect x="3.5" y="3.5" width="13" height="13" rx="3" /><path d="M7 10.2l2.2 2.2L13.2 8" /></Icon>;
export const Chat = (p: Props) => <Icon {...p}><path d="M3.5 4.5h13v9h-7l-4 3v-3h-2z" /></Icon>;
export const Pencil = (p: Props) => <Icon {...p}><path d="M4 16l1-4 8-8 3 3-8 8zM11.5 5.5l3 3" /></Icon>;
export const Bookmark = ({ filled, ...p }: Props & { filled?: boolean }) => (
  <Icon {...p}><path d="M5.5 3.5h9v13L10 13l-4.5 3.5z" fill={filled ? "currentColor" : "none"} /></Icon>
);
export const Check = (p: Props) => <Icon {...p}><circle cx="10" cy="10" r="7.5" /><path d="M7 10.2l2 2 4-4.2" /></Icon>;

export function Mark({ mono = false, className = "size-9" }: { mono?: boolean; className?: string }) {
  const stone = mono ? "var(--foreground)" : "var(--primary)";
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect
        x="22" y="8" width="22" height="14" rx="7"
        fill={mono ? stone : "var(--highlight)"}
        stroke={mono ? undefined : "var(--foreground)"}
        strokeWidth={mono ? undefined : 2}
      />
      <rect x="12" y="25" width="35" height="14" rx="7" fill={stone} />
      <rect x="8" y="42" width="48" height="14" rx="7" fill={stone} />
    </svg>
  );
}

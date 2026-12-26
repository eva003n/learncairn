// Shared class names. Kept out of "use client" files, because Server Components
// can't read plain values exported from those.

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-4 py-2 text-center font-bold";
const variants = {
  primary:
    "border-transparent bg-primary text-primary-foreground hover:bg-primary-hover aria-disabled:hover:bg-primary",
  secondary:
    "border-input bg-card text-primary hover:border-primary hover:bg-background aria-disabled:hover:border-input aria-disabled:hover:bg-card",
  destructive:
    "border-transparent bg-destructive text-destructive-foreground hover:underline aria-disabled:hover:no-underline",
};
export type Variant = keyof typeof variants;

export const buttonClass = (variant: Variant = "secondary", className = "") =>
  `${base} ${variants[variant]} ${className}`;

export const menuPanel =
  "absolute right-0 top-full z-10 mt-1 min-w-48 rounded-card border border-border bg-card p-1 shadow-lg";
export const menuItem =
  "flex min-h-11 w-full items-center rounded-control px-3 text-left text-foreground hover:bg-background";

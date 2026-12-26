"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * A button that shows and hides a panel. Closes on Escape, on a click outside
 * and after anything inside is chosen.
 */
export function Disclosure({
  label, triggerId, trigger, triggerClassName, panelClassName, className = "relative", children,
}: {
  label?: string;
  triggerId?: string;
  trigger: ReactNode;
  triggerClassName: string;
  panelClassName: string;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className={className}
      onBlur={(event) => {
        // Tabbing past the end closes the panel. A null target is a click or a window switch.
        if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        id={triggerId}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={`group/trigger ${triggerClassName}`}
      >
        {trigger}
      </button>
      <div
        id={id}
        hidden={!open}
        className={open ? `fade-in ${panelClassName}` : undefined}
        onClick={(event) => {
          if ((event.target as Element).closest("a, button")) setOpen(false);
        }}
      >
        {children}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { IconButton } from "@/components/button";
import { Back, Chat, Close, MenuIcon, Pencil } from "@/components/icons";
import { buttonClass } from "@/components/styles";
import { useMediaQuery } from "@/components/use-media-query";
import { ProgressBar } from "@/features/progress/stones";

type PanelName = "contents" | "tutor" | "notes";
const LABELS: Record<PanelName, string> = { contents: "Course contents", tutor: "Study tutor", notes: "Notes" };
const TOOLS = [
  { name: "contents", label: "Contents", icon: <MenuIcon /> },
  { name: "tutor", label: "Tutor", icon: <Chat /> },
  { name: "notes", label: "Notes", icon: <Pencil /> },
] as const;

const focusLater = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());

/**
 * The lesson player. From 1024px the lesson sits between the contents and one
 * side panel. Below that, each panel opens over the lesson like a dialog.
 */
export function ClassroomShell({
  courseTitle, courseHref, percent, contents, tutor, notes, footer, children,
}: {
  courseTitle: string;
  courseHref: string;
  /** Null when no progress is recorded, as for the course owner. */
  percent: number | null;
  contents: ReactNode;
  tutor?: ReactNode;
  notes?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const [panel, setPanel] = useState<PanelName | null>(null);
  const wide = useMediaQuery("(min-width: 64rem)");
  const covered = panel !== null && !wide;
  const panels = { contents, tutor, notes };

  useEffect(() => {
    if (!covered) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [covered]);

  const open = (name: PanelName) => {
    setPanel(name);
    focusLater(`panel-${name}-title`);
  };
  const close = (name: PanelName) => {
    setPanel(null);
    focusLater(`open-${name}`);
  };

  const renderPanel = (name: PanelName, className: string) => (
    <div
      key={name}
      id={`panel-${name}`}
      role={covered ? "dialog" : "region"}
      aria-modal={covered || undefined}
      aria-labelledby={`panel-${name}-title`}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === "Escape" && panel === name) close(name);
      }}
      className={`${panel === name ? "flex max-lg:fixed max-lg:inset-0 max-lg:z-10" : name === "contents" ? "hidden lg:flex" : "hidden"} min-h-0 shrink-0 flex-col ${className}`}
    >
      <div className={`flex items-center justify-between gap-3 py-3 pr-4 pl-5 ${name === "contents" ? "lg:sr-only" : ""}`}>
        <h2 id={`panel-${name}-title`} tabIndex={-1} className="text-h3 outline-none">{LABELS[name]}</h2>
        <IconButton label={`Close ${LABELS[name].toLowerCase()}`} className={name === "contents" ? "lg:hidden" : ""} onClick={() => close(name)}><Close /></IconButton>
      </div>
      {panels[name]}
    </div>
  );

  return (
    <div className="flex flex-1 flex-col lg:h-dvh lg:flex-none">
      <header inert={covered} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border bg-card px-4 py-2.5 sm:px-6">
        <Link href={courseHref} className="flex min-h-11 shrink-0 items-center gap-1 font-bold text-primary hover:underline">
          <Back /> Back to course
        </Link>
        <div className="min-w-0 max-lg:order-last max-lg:w-full lg:max-w-120 lg:flex-1">
          <p className="truncate text-small font-bold">{courseTitle}</p>
          {percent === null ? null : (
            <p className="flex items-center gap-3 text-small">
              <ProgressBar percent={percent} className="flex-1" />
              <span>{percent}% complete</span>
            </p>
          )}
        </div>
        <div className="flex gap-2 max-sm:order-last max-sm:w-full">
          {TOOLS.filter((tool) => panels[tool.name]).map(({ name, label, icon }) => (
            <button
              key={name}
              id={`open-${name}`}
              type="button"
              aria-expanded={panel === name}
              aria-controls={`panel-${name}`}
              onClick={() => (panel === name ? close(name) : open(name))}
              className={buttonClass("secondary", `aria-expanded:border-primary max-sm:flex-1 ${name === "contents" ? "lg:hidden" : ""}`)}
            >
              <span className="max-sm:hidden">{icon}</span>{label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {renderPanel("contents", "bg-background lg:w-68 lg:border-r lg:border-border")}
        <div inert={covered} className="flex min-w-0 flex-1 flex-col">
          <main id="main" tabIndex={-1} className="flex-1 px-4 py-8 outline-none sm:px-8 lg:min-h-0 lg:overflow-y-auto">
            <div className="mx-auto max-w-180">{children}</div>
          </main>
          {footer}
        </div>
        {tutor ? renderPanel("tutor", "bg-card lg:w-92 lg:border-l lg:border-border") : null}
        {notes ? renderPanel("notes", "bg-card lg:w-92 lg:border-l lg:border-border") : null}
      </div>
    </div>
  );
}

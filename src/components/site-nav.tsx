"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./button";
import { Close, MenuIcon } from "./icons";

export function NavLink({
  href, label, last = false, stacked = false,
}: { href: string; label: string; last?: boolean; stacked?: boolean }) {
  const pathname = usePathname();
  // Lesson pages and the profile page aren't part of the section they sit under.
  const current =
    (pathname === href || pathname.startsWith(`${href}/`)) &&
    !/^\/courses\/[^/]+\/lessons\/|^\/studio\/profile$/.test(pathname);
  return (
    <Link
      href={href}
      aria-current={current ? (pathname === href ? "page" : "true") : undefined}
      className={`flex min-h-11 items-center font-bold ${
        stacked
          ? current ? "text-foreground underline underline-offset-4" : "text-primary"
          : `border-b-2 px-3 ${last ? "-mr-3" : ""} ${
              current ? "border-primary text-foreground" : "border-transparent text-primary hover:border-border"
            }`
      }`}
    >
      {label}
    </Link>
  );
}

/** The panel opens under the header and pushes the page down, so it covers nothing. */
export function PhoneMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="sm:hidden">
      <IconButton
        ref={button}
        label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="phone-menu"
        onClick={() => {
          setSlot(document.getElementById("phone-menu"));
          setOpen(!open);
        }}
      >
        {open ? <Close /> : <MenuIcon />}
      </IconButton>
      {open && slot
        ? createPortal(
            <div
              className="fade-in border-b border-border bg-card sm:hidden"
              onClick={(event) => {
                if ((event.target as Element).closest("a")) setOpen(false);
              }}
            >
              {children}
            </div>,
            slot,
          )
        : null}
    </div>
  );
}

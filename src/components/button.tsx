"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { buttonClass, type Variant } from "./styles";

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  /** Shown while working. The button keeps focus but ignores clicks. */
  pendingLabel?: string;
  pending?: boolean;
};

export function Button({
  variant,
  pending = false,
  pendingLabel,
  className,
  children,
  onClick,
  type = "button",
  "aria-disabled": ariaDisabled,
  ...props
}: ButtonProps) {
  const inactive = pending || ariaDisabled === true || ariaDisabled === "true";
  return (
    <button
      {...props}
      type={type}
      aria-disabled={inactive || undefined}
      className={buttonClass(variant, className)}
      onClick={(event) => {
        if (inactive) event.preventDefault();
        else onClick?.(event);
      }}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

export function ButtonLink({
  variant,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; className?: string }) {
  return <Link {...props} className={buttonClass(variant, className)} />;
}

export function IconButton({
  label,
  className = "",
  onClick,
  "aria-disabled": ariaDisabled,
  ...props
}: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      aria-disabled={ariaDisabled || undefined}
      onClick={(event) => {
        if (!ariaDisabled) onClick?.(event);
      }}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-input bg-card text-primary hover:border-primary hover:bg-background aria-disabled:text-input aria-disabled:hover:border-input aria-disabled:hover:bg-card ${className}`}
    />
  );
}

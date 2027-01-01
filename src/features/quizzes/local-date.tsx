"use client";

import { useSyncExternalStore } from "react";

const format = (iso: string, timeZone?: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone });
const never = () => () => {};

/** The date where the learner is. The server doesn't know their time zone, so it starts from UTC. */
export function LocalDate({ iso }: { iso: string }) {
  const text = useSyncExternalStore(never, () => format(iso), () => format(iso, "UTC"));
  return <time dateTime={iso}>{text}</time>;
}

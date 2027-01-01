"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { Notice, type NoticeContent } from "@/components/notice";
import { failure, SAVE_FAILED } from "@/lib/form-state";
import { setBookmark } from "./actions";

type Bookmark = { lessonId: string; title: string; course: string; href: string };

export function BookmarkList({ bookmarks }: { bookmarks: Bookmark[] }) {
  const [notice, setNotice] = useState<NoticeContent>(null);
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);

  const remove = (lessonId: string) =>
    start(async () => {
      const result = await setBookmark({ lessonId, on: false }).catch(() => failure(SAVE_FAILED));
      const removed = result.status === "success";
      setNotice({ kind: removed ? "success" : "error", text: removed ? "Bookmark removed." : result.message ?? SAVE_FAILED });
      if (removed) heading.current?.focus();
    });

  return (
    <section className="mt-12" aria-labelledby="bookmarks">
      <h2 id="bookmarks" ref={heading} tabIndex={-1} className="mb-3 text-h2">Bookmarks</h2>
      <Notice notice={notice} className="mb-3" />
      <div className="card">
        {bookmarks.length === 0 ? (
          <p>You haven&apos;t bookmarked a lesson yet. Use Bookmark at the top of any lesson.</p>
        ) : (
          <ul className="-my-3">
            {bookmarks.map((bookmark) => (
              <li key={bookmark.lessonId} className="flex flex-col items-start gap-2 border-t border-border py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <Link href={bookmark.href} className="link inline-flex min-h-11 items-center font-bold">{bookmark.title}</Link>
                  <p className="text-small text-muted">{bookmark.course}</p>
                </div>
                <Button aria-disabled={pending} aria-label={`Remove bookmark: ${bookmark.title}`} onClick={() => remove(bookmark.lessonId)}>Remove</Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

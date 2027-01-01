"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Chat } from "./chat";
import { Flashcards } from "./flashcards";
import type { Flashcard, TutorMessage } from "./schemas";

const TABS = ["Chat", "Flashcards"] as const;

export function TutorPanel({
  lessonId, lessonTitle, hasText, messages, cards,
}: { lessonId: string; lessonTitle: string; hasText: boolean; messages: TutorMessage[]; cards: Flashcard[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Chat");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  if (!hasText) {
    return <p className="px-5">This lesson has no text, so the tutor has nothing to work from. You can still take notes.</p>;
  }

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: TABS.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = (next + TABS.length) % TABS.length;
    setTab(TABS[target]);
    buttons.current[target]?.focus();
  };
  // Both stay mounted, so switching tabs doesn't interrupt an answer.
  const panel = (name: (typeof TABS)[number], children: ReactNode) => (
    <div role="tabpanel" id={`tutor-${name}`} aria-labelledby={`tutor-tab-${name}`} className={tab === name ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
      {children}
    </div>
  );

  return (
    <>
      <div role="tablist" aria-label="Study tutor" className="flex border-b border-border">
        {TABS.map((name, index) => (
          <button
            key={name}
            ref={(node) => { buttons.current[index] = node; }}
            type="button"
            role="tab"
            id={`tutor-tab-${name}`}
            aria-selected={tab === name}
            aria-controls={`tutor-${name}`}
            tabIndex={tab === name ? 0 : -1}
            onClick={() => setTab(name)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`-mb-px min-h-11 flex-1 border-b-3 font-bold ${tab === name ? "border-primary" : "border-transparent hover:border-border"}`}
          >
            {name}
          </button>
        ))}
      </div>
      {panel("Chat", <Chat lessonId={lessonId} lessonTitle={lessonTitle} initial={messages} />)}
      {panel("Flashcards", <Flashcards lessonId={lessonId} initial={cards} />)}
    </>
  );
}

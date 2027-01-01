"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { Problem } from "./problem";
import type { Flashcard } from "./schemas";

const PROBLEMS = {
  limit: "The tutor has reached its limit for now. Try again in a few minutes.",
  timeout: "The flashcards took too long to make. Try again.",
  failed: "We couldn't make your flashcards. Try again.",
};

export function Flashcards({ lessonId, initial }: { lessonId: string; initial: Flashcard[] }) {
  const [cards, setCards] = useState(initial);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);
  const card = cards[index];

  const show = (next: number) => {
    setIndex(next);
    setFlipped(false);
  };

  async function make() {
    setPending(true);
    setProblem(null);
    try {
      const response = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId }),
      });
      const reply = (await response.json()) as { cards?: Flashcard[]; error?: keyof typeof PROBLEMS };
      if (reply.cards) {
        setCards(reply.cards);
        show(0);
      } else {
        setProblem(reply.error ?? "failed");
      }
    } catch {
      setProblem("failed");
    }
    setPending(false);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
      {problem ? <Problem text={PROBLEMS[problem]} limit={problem === "limit"} /> : null}
      {card ? (
        <>
          <p role="status" className="flex items-center justify-between gap-2">
            <strong>Card {index + 1} of {cards.length}</strong>
            <span className="text-small text-muted">{flipped ? "Answer" : "Question"}</span>
          </p>
          <div
            aria-live="polite"
            className={`flex min-h-54 items-center justify-center rounded-card border-2 border-primary p-6 text-center text-xl leading-[1.875rem] ${flipped ? "bg-card" : "bg-background"}`}
          >
            <p>{flipped ? card.back : card.front}</p>
          </div>
          <Button onClick={() => setFlipped(!flipped)}>{flipped ? "Show question" : "Show answer"}</Button>
          <div className="flex gap-3">
            <Button className="flex-1" aria-label="Previous card" aria-disabled={index === 0} onClick={() => show(index - 1)}>Previous</Button>
            <Button className="flex-1" aria-label="Next card" aria-disabled={index === cards.length - 1} onClick={() => show(index + 1)}>Next</Button>
          </div>
        </>
      ) : (
        <p>Turn this lesson into a short set of cards to test yourself.</p>
      )}
      <Button className="self-start" pending={pending} pendingLabel="Making your flashcards…" onClick={() => void make()}>
        {card ? "Make a new set" : "Make flashcards"}
      </Button>
      {card ? <p className="text-small text-muted">A new set replaces this one. Cards come from an AI, so check them against the lesson.</p> : null}
    </div>
  );
}

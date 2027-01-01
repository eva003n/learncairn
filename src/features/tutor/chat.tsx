"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { ChatMarkdown } from "@/components/markdown";
import { failure } from "@/lib/form-state";
import { clearChat } from "./actions";
import { Problem } from "./problem";
import { MAX_QUESTION, type TutorEvent, type TutorMessage } from "./schemas";

const SUGGESTIONS = ["Explain the main idea of this lesson", "Show me another example", "Give me a practice question"];
const PROBLEMS = {
  timeout: "The tutor didn't answer in time. Your question is still here.",
  limit: "The tutor has reached its limit for now. Try again in a few minutes. Your lesson and notes still work.",
  failed: "The tutor couldn't answer. Your question is still here.",
  clear: "The chat wasn't cleared. Try again.",
};

/** Calls onEvent for each line of the reply, as it arrives. */
async function readEvents(response: Response, onEvent: (event: TutorEvent) => void) {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) if (line) onEvent(JSON.parse(line) as TutorEvent);
  }
}

export function Chat({ lessonId, lessonTitle, initial }: { lessonId: string; lessonTitle: string; initial: TutorMessage[] }) {
  const [messages, setMessages] = useState(initial);
  const [question, setQuestion] = useState("");
  /** The answer so far, or null when nothing is being written. */
  const [answer, setAnswer] = useState<string | null>(null);
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);
  const [spoken, setSpoken] = useState("");
  const request = useRef<AbortController | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const busy = answer !== null;

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (messages.length > 0) list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages, answer, problem]);

  async function ask(text: string, history = messages) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const asked: TutorMessage[] = [...history, { role: "user", content: text, source: null }];
    setMessages(asked);
    setQuestion("");
    setProblem(null);
    setAnswer("");
    setSpoken("Tutor is answering…");
    input.current?.focus();

    let full = "";
    let source: string | null = null;
    let failed: "timeout" | "limit" | "failed" | null = "failed";
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, question: text }),
        signal: controller.signal,
      });
      if (!response.ok) {
        failed = response.status === 429 ? "limit" : "failed";
      } else {
        await readEvents(response, (event) => {
          if ("text" in event) setAnswer((full += event.text));
          else if ("error" in event) failed = event.error;
          else {
            failed = null;
            source = event.source;
          }
        });
      }
    } catch {
      // Stop was pressed, or the connection dropped. What arrived is still shown.
      if (controller.signal.aborted) failed = null;
    }
    request.current = null;
    setAnswer(null);
    if (failed) {
      setProblem(failed);
      setSpoken("");
    } else {
      const content = full.trim();
      if (content) setMessages([...asked, { role: "assistant", content, source }]);
      setSpoken(content ? `Tutor: ${content}` : "Stopped.");
    }
  }

  /** The failed question is the last message. Ask it again without showing it twice. */
  const retry = () => {
    const last = messages.at(-1);
    if (last?.role === "user") void ask(last.content, messages.slice(0, -1));
  };

  async function clear() {
    const result = await clearChat(lessonId).catch(() => failure(""));
    if (result.status === "error") return setProblem("clear");
    setMessages([]);
    setProblem(null);
    setSpoken("Chat cleared.");
    input.current?.focus();
  }

  const canSend = question.trim() !== "" && !busy;
  return (
    <>
      <div ref={list} tabIndex={0} role="group" aria-label="Chat with the tutor" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        {messages.length === 0 && !busy ? (
          <>
            <p>Ask about anything in this lesson. I use only <strong>{lessonTitle}</strong> to answer.</p>
            <p className="text-small text-muted">Not sure where to start?</p>
            {SUGGESTIONS.map((text) => (
              <button
                key={text} type="button" onClick={() => void ask(text)}
                className="min-h-11 rounded-control border border-input bg-card px-4 py-2 text-left text-primary hover:border-primary hover:bg-background"
              >
                {text}
              </button>
            ))}
          </>
        ) : null}
        {messages.map((message, index) =>
          message.role === "user" ? (
            <div key={index} className="max-w-[88%] self-end rounded-card border border-border bg-background px-4 py-3">
              <span className="sr-only">You asked: </span>
              <span className="whitespace-pre-line">{message.content}</span>
            </div>
          ) : (
            <div key={index}>
              <p className="mb-2 text-small font-bold">Tutor</p>
              <ChatMarkdown>{message.content}</ChatMarkdown>
              {message.source ? <p className="mt-2 text-small text-muted">From this lesson: {message.source}</p> : null}
            </div>
          ))}
        {busy ? (
          <div aria-hidden="true">
            {answer ? <><p className="mb-2 text-small font-bold">Tutor</p><ChatMarkdown>{answer}</ChatMarkdown></> : null}
            <p className="mt-2 text-small text-muted">Tutor is answering…</p>
          </div>
        ) : null}
        {problem ? <Problem text={PROBLEMS[problem]} limit={problem === "limit"} onRetry={problem === "clear" ? undefined : retry} /> : null}
      </div>
      {/* Read out once at the start and once at the end, not word by word. */}
      <p role="status" className="sr-only">{spoken}</p>
      <form
        className="flex flex-col gap-2 border-t border-border px-5 pt-3 pb-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) void ask(question.trim());
        }}
      >
        <label htmlFor="tutor-question" className="self-start font-bold">Ask about this lesson</label>
        <textarea
          ref={input} id="tutor-question" rows={2} maxLength={MAX_QUESTION} className="control resize-y"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }}
        />
        <div className="flex items-center justify-between gap-2">
          {messages.length > 0 && !busy
            ? <button type="button" onClick={() => void clear()} className="link min-h-11 px-1">Clear chat</button>
            : <span />}
          {busy
            ? <Button key="stop" onClick={() => request.current?.abort()}>Stop</Button>
            : <Button key="send" type="submit" aria-disabled={!canSend}>Send</Button>}
        </div>
        <p className="text-small text-muted">The tutor is an AI and can make mistakes. Check its answers against the lesson.</p>
      </form>
    </>
  );
}

"use client";

import Link from "next/link";
import { startTransition, useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import { Badge } from "@/components/badge";
import { Button, ButtonLink, IconButton } from "@/components/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Disclosure } from "@/components/disclosure";
import { TextField } from "@/components/field";
import { ArrowDown, ArrowUp, More, Quiz } from "@/components/icons";
import { Notice, type NoticeContent } from "@/components/notice";
import { menuItem, menuPanel } from "@/components/styles";
import { Trail, TrailStep } from "@/components/trail";
import { addQuiz } from "@/features/quizzes/actions";
import { failure, SAVE_FAILED, type FormState } from "@/lib/form-state";
import { plural } from "@/lib/text";
import { addItem, deleteItem, renameModule, reorder, setPublished } from "./actions";
import type { OwnModule } from "./queries";

type Kind = "module" | "lesson";
type Item = { id: string; title: string; is_published: boolean };
type Move = { kind: Kind; parentId: string; ids: string[] };

const sortByIds = <T extends { id: string }>(items: T[], ids: string[]) =>
  [...items].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

const focusLater = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());

/** One field for adding or renaming. Keeps the text when saving fails. */
function TitleForm({
  id, label, value = "", action, pendingLabel, onSave, onDone,
}: {
  id: string;
  label: string;
  value?: string;
  action: string;
  pendingLabel: string;
  onSave: (title: string) => Promise<FormState>;
  onDone: (saved: FormState | null) => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const input = event.currentTarget.elements.namedItem("title") as HTMLInputElement;
    start(async () => {
      const result = await onSave(input.value).catch(() => failure(SAVE_FAILED));
      if (result.status === "success") return onDone(result);
      setError(result.fieldErrors?.title ?? result.message ?? SAVE_FAILED);
      input.focus();
    });
  };
  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-3 py-3"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !pending) onDone(null);
      }}
    >
      <TextField id={id} name="title" label={label} defaultValue={value} error={error} autoFocus autoComplete="off" />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" pending={pending} pendingLabel={pendingLabel}>{action}</Button>
        <Button aria-disabled={pending} onClick={() => onDone(null)}>Cancel</Button>
      </div>
    </form>
  );
}

export function ModuleEditor({ courseId, modules: saved }: { courseId: string; modules: OwnModule[] }) {
  // On failure React drops the optimistic order and the saved one comes back.
  const [modules, applyMove] = useOptimistic(saved, (current, move: Move) =>
    move.kind === "module"
      ? sortByIds(current, move.ids)
      : current.map((module) =>
          module.id === move.parentId ? { ...module, lessons: sortByIds(module.lessons, move.ids) } : module));
  const [notice, setNotice] = useState<NoticeContent>(null);
  const [announcement, setAnnouncement] = useState("");
  /** Which inline form is open: "add", "add:<module>" or "rename:<module>". */
  const [form, setForm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<{ kind: Kind; item: Item } | null>(null);
  const [deletePending, startDelete] = useTransition();
  const [quizPending, startQuiz] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);

  const show = (result: FormState) =>
    setNotice({ kind: result.status === "success" ? "success" : "error", text: result.message ?? SAVE_FAILED });

  function move(kind: Kind, parentId: string, items: Item[], index: number, step: -1 | 1) {
    const ids = items.map((item) => item.id);
    const target = index + step;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    const button = document.activeElement as HTMLElement | null;
    setNotice(null);
    startTransition(async () => {
      applyMove({ kind, parentId, ids });
      const result = await reorder({ kind, parentId, ids }).catch(() => failure(SAVE_FAILED));
      if (result.status === "success") {
        setAnnouncement(`${items[index].title} moved to position ${target + 1} of ${items.length}.`);
      } else {
        setNotice({ kind: "error", text: "The new order wasn't saved, so the old order is back. Try again." });
      }
    });
    // Reordering moves the row in the page, which can drop focus.
    requestAnimationFrame(() => button?.focus());
  }

  function togglePublished(kind: Kind, item: Item) {
    focusLater(`more-${item.id}`);
    startTransition(async () => {
      show(await setPublished({ kind, id: item.id, published: !item.is_published }).catch(() => failure(SAVE_FAILED)));
    });
  }

  function confirmDelete() {
    if (!deleting) return;
    startDelete(async () => {
      const result = await deleteItem({ kind: deleting.kind, id: deleting.item.id }).catch(() => failure(SAVE_FAILED));
      setDeleting(null);
      show(result);
      if (result.status === "success") requestAnimationFrame(() => heading.current?.focus());
      else focusLater(`more-${deleting.item.id}`);
    });
  }

  const closeForm = (returnTo: string) => (result: FormState | null) => {
    setForm(null);
    if (result) show(result);
    focusLater(returnTo);
  };

  const controls = (kind: Kind, parentId: string, items: Item[], index: number) => {
    const item = items[index];
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1"><Badge status={item.is_published ? "Published" : "Draft"} /></span>
        <IconButton label={`Move ${item.title} up`} aria-disabled={index === 0} onClick={() => move(kind, parentId, items, index, -1)}>
          <ArrowUp />
        </IconButton>
        <IconButton label={`Move ${item.title} down`} aria-disabled={index === items.length - 1} onClick={() => move(kind, parentId, items, index, 1)}>
          <ArrowDown />
        </IconButton>
        <Disclosure
          label={`More actions for ${item.title}`}
          triggerId={`more-${item.id}`}
          trigger={<More />}
          triggerClassName="inline-flex size-11 items-center justify-center rounded-control border border-input bg-card text-primary hover:border-primary hover:bg-background"
          panelClassName={`${menuPanel} max-sm:right-auto max-sm:left-0`}
        >
          {kind === "module" ? (
            <button type="button" className={menuItem} onClick={() => setForm(`rename:${item.id}`)}>Rename</button>
          ) : (
            <Link href={`/studio/lessons/${item.id}`} className={menuItem}>Edit</Link>
          )}
          <button type="button" className={menuItem} onClick={() => togglePublished(kind, item)}>
            {item.is_published ? "Unpublish" : "Publish"}
          </button>
          <button type="button" className={`${menuItem} text-destructive`} onClick={() => setDeleting({ kind, item })}>
            Delete
          </button>
        </Disclosure>
      </div>
    );
  };

  const row = "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between";

  return (
    <section className="card mt-6" aria-labelledby="modules">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="modules" ref={heading} tabIndex={-1} className="text-h2">Modules</h2>
        <Button id="add-module" onClick={() => setForm("add")}>Add module</Button>
      </div>
      <Notice notice={notice} className="mt-4" />
      <p role="status" className="sr-only">{announcement}</p>

      {form === "add" ? (
        <TitleForm
          id="new-module" label="Module title" action="Add module" pendingLabel="Adding…"
          onSave={(title) => addItem({ kind: "module", parentId: courseId, title })}
          onDone={closeForm("add-module")}
        />
      ) : null}

      {modules.length === 0 ? (
        <p className="mt-6 mb-8">Add your first module to start building the path.</p>
      ) : (
        <Trail className="mt-6">
          {modules.map((module, index) => (
            <TrailStep key={module.id} number={index + 1} line="max-sm:hidden">
              <div className="pb-8 group-last:pb-4 sm:pl-13">
                {form === `rename:${module.id}` ? (
                  <div className="pl-13 sm:pl-0">
                    <TitleForm
                      id={`rename-${module.id}`} label="Module title" value={module.title} action="Save title" pendingLabel="Saving…"
                      onSave={(title) => renameModule({ id: module.id, title })}
                      onDone={closeForm(`more-${module.id}`)}
                    />
                  </div>
                ) : (
                  <div className={row}>
                    <h3 className="flex min-h-10 min-w-0 items-center text-h3 max-sm:pl-13">{module.title}</h3>
                    {controls("module", courseId, modules, index)}
                  </div>
                )}
                {module.lessons.length > 0 ? (
                  <ol className="mt-2">
                    {module.lessons.map((lesson, lessonIndex) => (
                      <li key={lesson.id} className={`${row} border-t border-border py-3`}>
                        <div className="min-w-0">
                          <p>
                            <span className="mr-3 text-muted">{index + 1}.{lessonIndex + 1}</span>
                            {lesson.title}
                          </p>
                          {lesson.is_published && !module.is_published ? (
                            <p className="text-small text-muted">Hidden because its module is a draft.</p>
                          ) : null}
                        </div>
                        {controls("lesson", module.id, module.lessons, lessonIndex)}
                      </li>
                    ))}
                  </ol>
                ) : null}
                {module.quizzes ? (
                  <div className={`${row} border-t border-border py-3`}>
                    <div className="flex min-w-0 items-center gap-3">
                      <Quiz className="size-5 text-primary" />
                      <div>
                        <p className="font-bold">Module quiz</p>
                        <p className="text-small text-muted">{plural(module.quizzes.quiz_questions.length, "question")} in the bank</p>
                        {module.quizzes.is_published && !module.is_published ? (
                          <p className="text-small text-muted">Hidden because its module is a draft.</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge status={module.quizzes.is_published ? "Published" : "Draft"} />
                      <ButtonLink href={`/studio/quizzes/${module.quizzes.id}`} aria-label={`Edit quiz for ${module.title}`}>Edit quiz</ButtonLink>
                    </div>
                  </div>
                ) : null}
                {form === `add:${module.id}` ? (
                  <TitleForm
                    id={`new-lesson-${module.id}`} label="Lesson title" action="Add lesson" pendingLabel="Adding…"
                    onSave={(title) => addItem({ kind: "lesson", parentId: module.id, title })}
                    onDone={closeForm(`add-lesson-${module.id}`)}
                  />
                ) : (
                  <div className="mt-2 flex flex-wrap gap-3">
                    <Button
                      id={`add-lesson-${module.id}`}
                      aria-label={`Add lesson to ${module.title}`} onClick={() => setForm(`add:${module.id}`)}
                    >
                      Add lesson
                    </Button>
                    {module.quizzes ? null : (
                      <Button
                        aria-label={`Add quiz to ${module.title}`} pending={quizPending}
                        onClick={() => startQuiz(async () => {
                          const result = await addQuiz(module.id);
                          if (result) show(result);
                        })}
                      >
                        Add quiz
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </TrailStep>
          ))}
        </Trail>
      )}

      {deleting ? (
        <ConfirmDialog
          title={`Delete ${deleting.kind}?`}
          body={
            deleting.kind === "lesson"
              ? `"${deleting.item.title}" and its files will be deleted. You can't undo this.`
              : `"${deleting.item.title}", its lessons, quiz and files will be deleted. You can't undo this.`
          }
          action={`Delete ${deleting.kind}`}
          pendingLabel="Deleting…"
          pending={deletePending}
          onConfirm={confirmDelete}
          onClose={() => {
            focusLater(`more-${deleting.item.id}`);
            setDeleting(null);
          }}
        />
      ) : null}
    </section>
  );
}

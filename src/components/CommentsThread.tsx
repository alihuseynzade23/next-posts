"use client";

import { useActionState, useEffect, useOptimistic, useRef } from "react";
import { submitComment } from "@/app/posts/[id]/comments/actions";
import {
  COMMENT_LIMITS,
  EMPTY_COMMENT_DRAFT,
  readCommentDraft,
  validateComment,
  type CommentDraft,
  type CommentField,
  type CommentFieldErrors,
  type SubmitCommentResult,
} from "@/lib/comment-form";
import type { Comment } from "@/lib/jsonplaceholder";
import { pluralize } from "@/lib/text";
import { CommentCard, type CommentStatus } from "./CommentCard";
import { primaryButton } from "./ui";

type LocalComment = Comment & { key: string; status: Exclude<CommentStatus, "published"> };

type ThreadState = {
  created: LocalComment[];
  outcome: "idle" | "published" | "rejected";
  message: string;
  fieldErrors: CommentFieldErrors;
  draft: CommentDraft;
  attempt: number;
};

const initialState: ThreadState = {
  created: [],
  outcome: "idle",
  message: "",
  fieldErrors: {},
  draft: EMPTY_COMMENT_DRAFT,
  attempt: 0,
};

const FIELD_ORDER: CommentField[] = ["name", "email", "body"];

const inputClass =
  "mt-1.5 block w-full rounded-lg border border-border bg-background px-3 py-2 text-base outline-none transition read-only:opacity-60 focus:border-accent focus:ring-2 focus:ring-accent/30 aria-[invalid=true]:border-danger";

function appendComment(list: LocalComment[], comment: LocalComment): LocalComment[] {
  return [...list, comment];
}

export function CommentsThread({
  postId,
  initialComments,
}: {
  postId: number;
  initialComments: Comment[];
}) {
  const [state, formAction, isPending] = useActionState(publish, initialState);
  const [visibleCreated, addPendingComment] = useOptimistic(state.created, appendComment);
  const nextLocalKey = useRef(0);
  const focusedAttempt = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  async function publish(previous: ThreadState, formData: FormData): Promise<ThreadState> {
    const draft = readCommentDraft(formData);
    const rejected = (message: string, fieldErrors: CommentFieldErrors): ThreadState => ({
      ...previous,
      outcome: "rejected",
      message,
      fieldErrors,
      draft,
      attempt: previous.attempt + 1,
    });

    const validation = validateComment(draft);
    if (!validation.ok) {
      return rejected("Please fix the highlighted fields.", validation.fieldErrors);
    }

    nextLocalKey.current += 1;
    const key = `local-${nextLocalKey.current}`;
    addPendingComment({ ...validation.data, id: 0, postId, key, status: "pending" });

    let result: SubmitCommentResult;
    try {
      result = await submitComment(postId, validation.data);
    } catch {
      return rejected("We couldn't reach the server. Check your connection and try again.", {});
    }
    if (!result.ok) {
      return rejected(result.message, result.fieldErrors);
    }

    const created = [...previous.created, { ...result.comment, key, status: "new" as const }];
    return {
      created,
      outcome: "published",
      message: `Comment published. The post now has ${pluralize(
        initialComments.length + created.length,
        "comment",
      )}.`,
      fieldErrors: {},
      draft: { ...EMPTY_COMMENT_DRAFT, name: validation.data.name, email: validation.data.email },
      attempt: previous.attempt + 1,
    };
  }

  useEffect(() => {
    if (state.outcome !== "rejected" || state.attempt === focusedAttempt.current) {
      return;
    }
    focusedAttempt.current = state.attempt;
    const firstInvalid = FIELD_ORDER.find((field) => state.fieldErrors[field]);
    const element = firstInvalid ? formRef.current?.elements.namedItem(firstInvalid) : null;
    if (element instanceof HTMLElement) {
      element.focus();
    }
  }, [state.attempt, state.outcome, state.fieldErrors]);

  const totalComments = initialComments.length + visibleCreated.length;

  const fieldProps = (field: CommentField) => ({
    id: `comment-${field}`,
    name: field,
    defaultValue: state.draft[field],
    readOnly: isPending,
    "aria-invalid": Boolean(state.fieldErrors[field]),
    "aria-describedby": state.fieldErrors[field] ? `comment-${field}-error` : undefined,
    className: inputClass,
  });

  const fieldError = (field: CommentField) =>
    state.fieldErrors[field] && (
      <p id={`comment-${field}-error`} className="mt-1.5 text-sm text-danger">
        {state.fieldErrors[field]}
      </p>
    );

  return (
    <section aria-labelledby="comments-heading" className="mt-10">
      <h2 id="comments-heading" className="text-xl font-semibold">
        {pluralize(totalComments, "comment")}
      </h2>

      {totalComments === 0 ? (
        <p className="mt-4 text-muted">No comments yet. Be the first to share your thoughts.</p>
      ) : (
        <ol role="list" className="mt-4 space-y-4">
          {initialComments.map((comment) => (
            <li key={`comment-${comment.id}`}>
              <CommentCard comment={comment} />
            </li>
          ))}
          {visibleCreated.map((comment) => (
            <li key={comment.key}>
              <CommentCard comment={comment} status={comment.status} />
            </li>
          ))}
        </ol>
      )}

      <form
        ref={formRef}
        action={formAction}
        noValidate
        aria-labelledby="comment-form-heading"
        className="mt-10 rounded-xl border border-border bg-surface p-5 sm:p-6"
      >
        <h2 id="comment-form-heading" className="text-lg font-semibold">
          Leave a comment
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="comment-name" className="text-sm font-medium">
              Name
            </label>
            <input
              {...fieldProps("name")}
              type="text"
              autoComplete="name"
              required
              minLength={COMMENT_LIMITS.name.min}
              maxLength={COMMENT_LIMITS.name.max}
            />
            {fieldError("name")}
          </div>
          <div>
            <label htmlFor="comment-email" className="text-sm font-medium">
              Email
            </label>
            <input
              {...fieldProps("email")}
              type="email"
              autoComplete="email"
              required
              maxLength={COMMENT_LIMITS.email.max}
            />
            {fieldError("email")}
          </div>
        </div>
        <div className="mt-4">
          <label htmlFor="comment-body" className="text-sm font-medium">
            Comment
          </label>
          <textarea
            {...fieldProps("body")}
            rows={4}
            required
            minLength={COMMENT_LIMITS.body.min}
            maxLength={COMMENT_LIMITS.body.max}
          />
          {fieldError("body")}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            JSONPlaceholder accepts the request but doesn&apos;t store it, so your comment
            stays on this page until you reload.
          </p>
          <button type="submit" className={`${primaryButton} shrink-0`} disabled={isPending}>
            {isPending ? "Publishing…" : "Post comment"}
          </button>
        </div>

        <p role="status" className="mt-3 text-sm text-success empty:mt-0">
          {state.outcome === "published" ? state.message : ""}
        </p>
        <p role="alert" className="mt-3 text-sm text-danger empty:mt-0">
          {state.outcome === "rejected" ? state.message : ""}
        </p>
      </form>
    </section>
  );
}

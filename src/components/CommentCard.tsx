import type { Comment } from "@/lib/jsonplaceholder";
import { toSentenceCase } from "@/lib/text";

export type CommentStatus = "published" | "pending" | "new";

const statusLabel: Record<CommentStatus, string | null> = {
  published: null,
  pending: "Publishing…",
  new: "Just published",
};

export function CommentCard({
  comment,
  status = "published",
}: {
  comment: Pick<Comment, "name" | "email" | "body">;
  status?: CommentStatus;
}) {
  const label = statusLabel[status];

  return (
    <article
      aria-busy={status === "pending"}
      className={`rounded-xl border border-border bg-surface p-5 ${
        status === "pending" ? "opacity-60" : ""
      } ${status === "new" ? "animate-arrive motion-reduce:animate-none" : ""}`}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-accent/15 text-sm font-semibold text-accent uppercase"
        >
          {comment.name.trim().charAt(0) || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold break-words">{toSentenceCase(comment.name)}</h3>
          <p className="truncate text-sm text-muted">{comment.email}</p>
        </div>
        {label && (
          <span
            className={`shrink-0 text-xs font-medium ${
              status === "new" ? "text-success" : "text-muted"
            }`}
          >
            {label}
          </span>
        )}
      </header>
      <p className="mt-3 leading-relaxed break-words whitespace-pre-line">
        {toSentenceCase(comment.body)}
      </p>
    </article>
  );
}

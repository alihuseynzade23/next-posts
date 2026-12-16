import Link from "next/link";
import type { PostPreview } from "@/lib/feed";
import { routes } from "@/lib/routes";
import { toSentenceCase } from "@/lib/text";

export function postLinkId(postId: number): string {
  return `post-link-${postId}`;
}

export function PostCard({ post }: { post: PostPreview }) {
  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-lg hover:shadow-accent/5 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <p className="font-mono text-xs text-muted">#{post.id}</p>
      <h2 className="mt-2 text-lg leading-snug font-semibold">
        <Link
          id={postLinkId(post.id)}
          href={routes.post(post.id)}
          className="outline-none after:absolute after:inset-0 after:rounded-xl"
        >
          {toSentenceCase(post.title)}
        </Link>
      </h2>
      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">
        {toSentenceCase(post.excerpt)}
      </p>
      <span
        aria-hidden="true"
        className="mt-4 text-sm font-medium text-accent transition group-hover:translate-x-0.5 motion-reduce:transition-none"
      >
        Read post →
      </span>
    </article>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { primaryButton, textLink } from "@/components/ui";
import { findPostByRouteParam, getAdjacentPostIds, getPostComments } from "@/lib/posts";
import { routes } from "@/lib/routes";
import { pluralize, toExcerpt, toSentenceCase } from "@/lib/text";

const META_DESCRIPTION_LENGTH = 160;

export async function generateMetadata({ params }: PageProps<"/posts/[id]">): Promise<Metadata> {
  const post = await findPostByRouteParam((await params).id);
  if (!post) {
    return { title: "Post not found" };
  }
  const title = toSentenceCase(post.title);
  const description = toSentenceCase(toExcerpt(post.body, META_DESCRIPTION_LENGTH));
  return {
    title,
    description,
    alternates: { canonical: routes.post(post.id) },
    openGraph: { type: "article", title, description, url: routes.post(post.id) },
  };
}

export default async function PostPage({ params }: PageProps<"/posts/[id]">) {
  const post = await findPostByRouteParam((await params).id);
  if (!post) {
    notFound();
  }
  const [comments, adjacent] = await Promise.all([
    getPostComments(post.id),
    getAdjacentPostIds(post.id),
  ]);

  return (
    <article className="mx-auto max-w-2xl">
      <BackLink href={routes.home}>All posts</BackLink>

      <header className="mt-6">
        <p className="font-mono text-sm text-muted">Post #{post.id}</p>
        <h1 className="mt-2 text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">
          {toSentenceCase(post.title)}
        </h1>
      </header>

      <div className="mt-6 text-lg leading-relaxed whitespace-pre-line">
        {toSentenceCase(post.body)}
      </div>

      <div className="mt-10 border-t border-border pt-8">
        <Link href={routes.postComments(post.id)} className={primaryButton}>
          Read {pluralize(comments.length, "comment")}
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      <nav aria-label="Adjacent posts" className="mt-10 flex justify-between gap-4 text-sm">
        {adjacent.previous !== null ? (
          <Link href={routes.post(adjacent.previous)} className={textLink}>
            ← Post #{adjacent.previous}
          </Link>
        ) : (
          <span />
        )}
        {adjacent.next !== null && (
          <Link href={routes.post(adjacent.next)} className={textLink}>
            Post #{adjacent.next} →
          </Link>
        )}
      </nav>
    </article>
  );
}

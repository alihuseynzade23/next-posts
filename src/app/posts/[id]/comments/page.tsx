import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { CommentsThread } from "@/components/CommentsThread";
import { findPostByRouteParam, getPostComments } from "@/lib/posts";
import { routes } from "@/lib/routes";
import { toSentenceCase } from "@/lib/text";

export async function generateMetadata({
  params,
}: PageProps<"/posts/[id]/comments">): Promise<Metadata> {
  const post = await findPostByRouteParam((await params).id);
  if (!post) {
    return { title: "Post not found" };
  }
  const title = toSentenceCase(post.title);
  return {
    title: `Comments: ${title}`,
    description: `Read the discussion of “${title}” and leave your own comment.`,
    alternates: { canonical: routes.postComments(post.id) },
  };
}

export default async function PostCommentsPage({ params }: PageProps<"/posts/[id]/comments">) {
  const post = await findPostByRouteParam((await params).id);
  if (!post) {
    notFound();
  }
  const comments = await getPostComments(post.id);

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink href={routes.post(post.id)}>Back to the post</BackLink>
      <header className="mt-6">
        <p className="font-mono text-sm text-muted">Discussion · Post #{post.id}</p>
        <h1 className="mt-2 text-3xl leading-tight font-bold tracking-tight text-balance">
          {toSentenceCase(post.title)}
        </h1>
      </header>
      <CommentsThread postId={post.id} initialComments={comments} />
    </div>
  );
}

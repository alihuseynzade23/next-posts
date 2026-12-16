import { PostFeed } from "@/components/PostFeed";
import { getPostsPage } from "@/lib/posts";

export default async function HomePage() {
  const firstPage = await getPostsPage(1);

  return (
    <>
      <header className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Latest posts</h1>
        <p className="mt-3 text-muted">
          {firstPage.total} posts from JSONPlaceholder. Open a post to read it in full and join the
          discussion.
        </p>
      </header>
      <PostFeed initialPage={firstPage} />
    </>
  );
}

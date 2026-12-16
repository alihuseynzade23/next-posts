"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { postsPageApiPath, postsPageSchema, type PostPreview, type PostsPage } from "@/lib/feed";
import { PostCard, postLinkId } from "./PostCard";
import { secondaryButton } from "./ui";

const LOAD_TIMEOUT_MS = 10_000;

type FeedState = {
  posts: PostPreview[];
  total: number;
  nextPage: number | null;
  firstNewPostId: number | null;
  error: string | null;
};

async function fetchPostsPage(page: number): Promise<PostsPage> {
  const response = await fetch(postsPageApiPath(page), {
    signal: AbortSignal.timeout(LOAD_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`GET ${postsPageApiPath(page)} failed with ${response.status}`);
  }
  return postsPageSchema.parse(await response.json());
}

async function loadNextPage(state: FeedState): Promise<FeedState> {
  if (state.nextPage === null) {
    return state;
  }
  try {
    const page = await fetchPostsPage(state.nextPage);
    const knownIds = new Set(state.posts.map((post) => post.id));
    const freshPosts = page.posts.filter((post) => !knownIds.has(post.id));
    return {
      posts: [...state.posts, ...freshPosts],
      total: page.total,
      nextPage: page.nextPage,
      firstNewPostId: freshPosts[0]?.id ?? null,
      error: null,
    };
  } catch {
    return {
      ...state,
      firstNewPostId: null,
      error: "Couldn't load more posts. Check your connection and try again.",
    };
  }
}

export function PostFeed({ initialPage }: { initialPage: PostsPage }) {
  const [state, loadMore, isPending] = useActionState(loadNextPage, {
    posts: initialPage.posts,
    total: initialPage.total,
    nextPage: initialPage.nextPage,
    firstNewPostId: null,
    error: null,
  });
  const focusedPostId = useRef<number | null>(null);

  useEffect(() => {
    if (state.firstNewPostId === null || state.firstNewPostId === focusedPostId.current) {
      return;
    }
    focusedPostId.current = state.firstNewPostId;
    document.getElementById(postLinkId(state.firstNewPostId))?.focus();
  }, [state.firstNewPostId]);

  const hasMore = state.nextPage !== null;

  return (
    <section aria-label="Posts">
      <ol role="list" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.posts.map((post) => (
          <li key={post.id}>
            <PostCard post={post} />
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-col items-center gap-3 text-center">
        <p role="status" className="text-sm text-muted">
          {hasMore
            ? `Showing ${state.posts.length} of ${state.total} posts`
            : `That's all ${state.total} posts.`}
        </p>
        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        {hasMore && (
          <button
            type="button"
            className={secondaryButton}
            disabled={isPending}
            onClick={() => startTransition(loadMore)}
          >
            {isPending ? "Loading…" : state.error ? "Try again" : "Show More"}
          </button>
        )}
      </div>
    </section>
  );
}

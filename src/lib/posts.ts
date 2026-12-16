import { cacheLife } from "next/cache";
import { POSTS_PAGE_SIZE, type PostsPage } from "./feed";
import {
  fetchAllPosts,
  fetchPost,
  fetchPostComments,
  fetchPostsPage,
  type Comment,
  type Post,
} from "./jsonplaceholder";
import { parsePositiveInteger } from "./routes";
import { toExcerpt } from "./text";

export async function getPostsPage(page: number): Promise<PostsPage> {
  "use cache";
  cacheLife("days");

  const { posts, total } = await fetchPostsPage(page, POSTS_PAGE_SIZE);
  const totalPages = Math.ceil(total / POSTS_PAGE_SIZE);
  return {
    posts: posts.map((post) => ({
      id: post.id,
      title: post.title,
      excerpt: toExcerpt(post.body),
    })),
    page,
    total,
    nextPage: page < totalPages ? page + 1 : null,
  };
}

export async function getPostIds(): Promise<number[]> {
  "use cache";
  cacheLife("days");

  const posts = await fetchAllPosts();
  return posts.map((post) => post.id);
}

export async function getPost(postId: number): Promise<Post | null> {
  "use cache";
  cacheLife("days");

  return fetchPost(postId);
}

export async function getPostComments(postId: number): Promise<Comment[]> {
  "use cache";
  cacheLife("hours");

  return fetchPostComments(postId);
}

export async function findPostByRouteParam(rawId: string): Promise<Post | null> {
  const postId = parsePositiveInteger(rawId);
  return postId === null ? null : getPost(postId);
}

export async function getAdjacentPostIds(
  postId: number,
): Promise<{ previous: number | null; next: number | null }> {
  const ids = await getPostIds();
  const index = ids.indexOf(postId);
  if (index === -1) {
    return { previous: null, next: null };
  }
  return {
    previous: ids[index - 1] ?? null,
    next: ids[index + 1] ?? null,
  };
}

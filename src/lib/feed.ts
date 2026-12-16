export const POSTS_PAGE_SIZE = 12;

export type PostPreview = {
  id: number;
  title: string;
  excerpt: string;
};

export type PostsPage = {
  posts: PostPreview[];
  page: number;
  total: number;
  nextPage: number | null;
};

export function postsPageApiPath(page: number): string {
  return `/api/posts?page=${page}`;
}

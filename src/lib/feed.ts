import { z } from "zod";

export const POSTS_PAGE_SIZE = 12;

export const postPreviewSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  excerpt: z.string(),
});

export const postsPageSchema = z.object({
  posts: z.array(postPreviewSchema),
  page: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  nextPage: z.number().int().positive().nullable(),
});

export type PostPreview = z.infer<typeof postPreviewSchema>;
export type PostsPage = z.infer<typeof postsPageSchema>;

export function postsPageApiPath(page: number): string {
  return `/api/posts?page=${page}`;
}

import { z } from "zod";

const API_BASE_URL =
  process.env.JSONPLACEHOLDER_URL ?? "https://jsonplaceholder.typicode.com";
const REQUEST_TIMEOUT_MS = 10_000;
const GET_RETRY_DELAYS_MS = [300, 1_000];
const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

const postSchema = z.object({
  userId: z.number().int(),
  id: z.number().int().positive(),
  title: z.string(),
  body: z.string(),
});

const commentSchema = z.object({
  postId: z.coerce.number().int().positive(),
  id: z.number().int(),
  name: z.string(),
  email: z.string(),
  body: z.string(),
});

export type Post = z.infer<typeof postSchema>;
export type Comment = z.infer<typeof commentSchema>;
type NewComment = Pick<Comment, "name" | "email" | "body">;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function send(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { Accept: "application/json", ...init?.headers },
    signal: init?.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new ApiError(
      `${init?.method ?? "GET"} ${path} failed with ${response.status}`,
      response.status,
    );
  }
  return response;
}

function isTemporaryFailure(error: unknown): boolean {
  if (error instanceof ApiError) {
    return RETRYABLE_STATUSES.has(error.status);
  }
  return (
    error instanceof TypeError || (error instanceof DOMException && error.name === "TimeoutError")
  );
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const retryDelays = (init?.method ?? "GET") === "GET" ? GET_RETRY_DELAYS_MS : [];
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await send(path, init);
    } catch (error) {
      const delay = retryDelays[attempt];
      if (delay === undefined || !isTemporaryFailure(error)) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

export async function fetchAllPosts(): Promise<Post[]> {
  const response = await request("/posts");
  return z.array(postSchema).parse(await response.json());
}

export async function fetchPostsPage(
  page: number,
  limit: number,
): Promise<{ posts: Post[]; total: number }> {
  const response = await request(`/posts?_page=${page}&_limit=${limit}`);
  const posts = z.array(postSchema).parse(await response.json());
  const totalHeader = response.headers.get("x-total-count") ?? "";
  if (!/^\d+$/.test(totalHeader)) {
    throw new ApiError("Missing or invalid x-total-count header", 502);
  }
  return { posts, total: Number(totalHeader) };
}

export async function fetchPost(postId: number): Promise<Post | null> {
  try {
    const response = await request(`/posts/${postId}`);
    return postSchema.parse(await response.json());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function fetchPostComments(postId: number): Promise<Comment[]> {
  const response = await request(`/posts/${postId}/comments`);
  return z.array(commentSchema).parse(await response.json());
}

export async function createPostComment(
  postId: number,
  comment: NewComment,
): Promise<Comment> {
  const response = await request(`/posts/${postId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify(comment),
  });
  return commentSchema.parse(await response.json());
}

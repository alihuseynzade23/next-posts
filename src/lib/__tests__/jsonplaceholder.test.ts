import { afterEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import {
  ApiError,
  createPostComment,
  fetchPost,
  fetchPostComments,
  fetchPostsPage,
} from "../jsonplaceholder";

const post = { userId: 1, id: 1, title: "title", body: "body" };

function mockFetch(body: unknown, init: ResponseInit = {}) {
  const fetchMock = vi.fn(async () => Response.json(body, init));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("retries", () => {
  function mockResponses(...responses: Array<() => Response | Promise<Response>>) {
    const fetchMock = vi.fn();
    for (const respond of responses) fetchMock.mockImplementationOnce(async () => respond());
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("retries a GET after a temporary failure", async () => {
    vi.useFakeTimers();
    const fetchMock = mockResponses(
      () => Response.json({}, { status: 503 }),
      () => Promise.reject(new TypeError("fetch failed")),
      () => Response.json(post),
    );

    const result = fetchPost(1);
    await vi.runAllTimersAsync();

    await expect(result).resolves.toEqual(post);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("gives up after the last retry", async () => {
    vi.useFakeTimers();
    const fetchMock = mockResponses(
      ...Array.from({ length: 3 }, () => () => Response.json({}, { status: 429 })),
    );

    const result = fetchPost(1);
    const assertion = expect(result).rejects.toMatchObject({ status: 429 });
    await vi.runAllTimersAsync();

    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("doesn't retry a client error or a POST", async () => {
    const getMock = mockFetch({}, { status: 404 });
    await expect(fetchPost(101)).resolves.toBeNull();
    expect(getMock).toHaveBeenCalledTimes(1);

    const postMock = mockFetch({}, { status: 503 });
    await expect(
      createPostComment(1, { name: "Ada", email: "ada@example.com", body: "Hello" }),
    ).rejects.toMatchObject({ status: 503 });
    expect(postMock).toHaveBeenCalledTimes(1);
  });
});

describe("fetchPostsPage", () => {
  it("requests one page and reads the total from x-total-count", async () => {
    const fetchMock = mockFetch([post], { headers: { "x-total-count": "100" } });
    await expect(fetchPostsPage(2, 12)).resolves.toEqual({ posts: [post], total: 100 });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://jsonplaceholder.typicode.com/posts?_page=2&_limit=12",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("fails loudly when the total is missing", async () => {
    mockFetch([post]);
    await expect(fetchPostsPage(1, 12)).rejects.toBeInstanceOf(ApiError);
  });
});

describe("fetchPost", () => {
  it("returns null for an unknown post", async () => {
    mockFetch({}, { status: 404 });
    await expect(fetchPost(101)).resolves.toBeNull();
  });

  it("rethrows server errors", async () => {
    mockFetch({}, { status: 503 });
    await expect(fetchPost(1)).rejects.toMatchObject({ status: 503 });
  });

  it("rejects a response that doesn't match the schema", async () => {
    mockFetch({ id: "1", title: 42 });
    await expect(fetchPost(1)).rejects.toBeInstanceOf(ZodError);
  });
});

describe("comments", () => {
  it("parses the comment list", async () => {
    const comment = { postId: 1, id: 1, name: "name", email: "a@b.co", body: "body" };
    mockFetch([comment]);
    await expect(fetchPostComments(1)).resolves.toEqual([comment]);
  });

  it("posts JSON and normalizes the string postId JSONPlaceholder echoes back", async () => {
    const input = { name: "Ada", email: "ada@example.com", body: "Hello" };
    const fetchMock = mockFetch({ ...input, postId: "3", id: 501 }, { status: 201 });

    await expect(createPostComment(3, input)).resolves.toEqual({ ...input, postId: 3, id: 501 });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://jsonplaceholder.typicode.com/posts/3/comments",
      expect.objectContaining({ method: "POST", body: JSON.stringify(input) }),
    );
  });
});

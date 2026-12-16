import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { describe, expect, it } from "vitest";
import {
  internalRouteRedirects,
  parsePositiveInteger,
  publicRouteRewrites,
  routes,
} from "../routes";

type RouteRule = { source: string; destination: string };

function resolve(rules: RouteRule[], pathname: string): string | null {
  for (const rule of rules) {
    const params = getPathMatch(rule.source, { strict: true })(pathname);
    if (params) {
      return rule.destination.replace(":id", String(params.id));
    }
  }
  return null;
}

describe("routes", () => {
  it("builds the public URLs required by the spec", () => {
    expect(routes.home).toBe("/");
    expect(routes.post(7)).toBe("/post-7");
    expect(routes.postComments(7)).toBe("/post-7-comments");
  });

  it("rewrites public URLs to the internal App Router segments", () => {
    expect(resolve(publicRouteRewrites, "/post-1")).toBe("/posts/1");
    expect(resolve(publicRouteRewrites, "/post-100")).toBe("/posts/100");
    expect(resolve(publicRouteRewrites, "/post-1-comments")).toBe("/posts/1/comments");
    expect(resolve(publicRouteRewrites, "/post-42-comments")).toBe("/posts/42/comments");
  });

  it("round-trips every URL the app links to", () => {
    for (const postId of [1, 9, 10, 99, 100, 12345]) {
      expect(resolve(publicRouteRewrites, routes.post(postId))).toBe(`/posts/${postId}`);
      expect(resolve(publicRouteRewrites, routes.postComments(postId))).toBe(
        `/posts/${postId}/comments`,
      );
    }
  });

  it.each([
    "/post-0",
    "/post-01",
    "/post-abc",
    "/post--1",
    "/post-1a",
    "/post-1.5",
    "/post-1/comments",
    "/post-1-comments/extra",
    "/post-1-commentsx",
    "/posts-1",
    "/post-",
  ])("does not rewrite %s", (pathname) => {
    expect(resolve(publicRouteRewrites, pathname)).toBeNull();
  });

  it("redirects internal URLs to their public form", () => {
    expect(resolve(internalRouteRedirects, "/posts/5")).toBe("/post-5");
    expect(resolve(internalRouteRedirects, "/posts/5/comments")).toBe("/post-5-comments");
  });

  it("doesn't redirect internal URLs that can't be a post", () => {
    expect(resolve(internalRouteRedirects, "/posts/abc")).toBeNull();
    expect(resolve(internalRouteRedirects, "/posts/01/comments")).toBeNull();
  });
});

describe("parsePositiveInteger", () => {
  it.each([
    ["1", 1],
    ["42", 42],
    ["9007199254740991", 9007199254740991],
  ])("parses %s", (value, expected) => {
    expect(parsePositiveInteger(value)).toBe(expected);
  });

  it.each(["0", "01", "-1", "1.5", "1e3", " 1", "abc", "", "9007199254740993"])(
    "rejects %j",
    (value) => {
      expect(parsePositiveInteger(value)).toBeNull();
    },
  );

  it("rejects missing values", () => {
    expect(parsePositiveInteger(null)).toBeNull();
    expect(parsePositiveInteger(undefined)).toBeNull();
  });
});

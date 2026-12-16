import { expect, test } from "./fixtures";

test.describe("custom URL scheme", () => {
  for (const path of ["/", "/post-1", "/post-1-comments", "/post-100", "/post-100-comments"]) {
    test(`serves ${path}`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(200);
    });
  }

  for (const [internal, canonical] of [
    ["/posts/7", "/post-7"],
    ["/posts/7/comments", "/post-7-comments"],
  ]) {
    test(`redirects internal ${internal} to ${canonical}`, async ({ request }) => {
      const response = await request.get(internal, { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(new URL(response.headers().location, "http://localhost").pathname).toBe(canonical);
    });
  }

  for (const path of [
    "/post-0",
    "/post-01",
    "/post-abc",
    "/post-1/comments",
    "/post-1-comment",
    "/post-101",
    "/post-101-comments",
    "/posts/abc",
  ]) {
    test(`returns 404 for ${path}`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(404);
    });
  }

  test("serves Show More pages and rejects pages past the end", async ({ request }) => {
    const lastPage = await request.get("/api/posts?page=9");
    expect(lastPage.status()).toBe(200);
    expect(await lastPage.json()).toMatchObject({ page: 9, total: 100, nextPage: null });

    for (const [query, status] of [
      ["page=10", 404],
      ["page=999999", 404],
      ["page=0", 400],
      ["page=abc", 400],
    ] as const) {
      expect((await request.get(`/api/posts?${query}`)).status(), query).toBe(status);
    }
  });

  test("points canonical URLs at the public scheme", async ({ page }) => {
    await page.goto("/post-3");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/post-3$/);
    await page.goto("/post-3-comments");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/post-3-comments$/,
    );
  });

  test.describe("unknown post", () => {
    test.use({ expectedConsoleErrors: [/status of 404/] });

    test("shows the post not-found page", async ({ page }) => {
      const response = await page.goto("/post-101");
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { name: "This post doesn't exist" })).toBeVisible();
    });
  });
});

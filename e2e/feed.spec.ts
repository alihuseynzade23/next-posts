import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const PAGE_SIZE = 12;
const TOTAL_POSTS = 100;

function postCards(page: Page) {
  return page.getByRole("region", { name: "Posts" }).getByRole("listitem");
}

test("starts with 12 posts and loads 12 more on Show More", async ({ page }) => {
  await page.goto("/");
  await expect(postCards(page)).toHaveCount(PAGE_SIZE);
  await expect(page.getByRole("status")).toHaveText(`Showing ${PAGE_SIZE} of ${TOTAL_POSTS} posts`);

  await page.getByRole("button", { name: "Show More" }).click();

  await expect(postCards(page)).toHaveCount(PAGE_SIZE * 2);
  await expect(page.getByRole("status")).toHaveText(
    `Showing ${PAGE_SIZE * 2} of ${TOTAL_POSTS} posts`,
  );
  await expect(page.locator("#post-link-13")).toBeFocused();
});

test("hides Show More once every post is loaded", async ({ page }) => {
  await page.goto("/");
  const showMore = page.getByRole("button", { name: "Show More" });
  const clicksNeeded = Math.ceil(TOTAL_POSTS / PAGE_SIZE) - 1;

  for (let click = 1; click <= clicksNeeded; click += 1) {
    await showMore.click();
    await expect(postCards(page)).toHaveCount(Math.min(PAGE_SIZE * (click + 1), TOTAL_POSTS));
  }

  await expect(showMore).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(`That's all ${TOTAL_POSTS} posts.`);
});

test("navigates post → comments with the custom URLs and keeps the feed on back", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Show More" }).click();
  await expect(postCards(page)).toHaveCount(PAGE_SIZE * 2);

  await page.locator("#post-link-13").click();
  await expect(page).toHaveURL("/post-13");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.getByRole("link", { name: /Read \d+ comments?/ }).click();
  await expect(page).toHaveURL("/post-13-comments");
  await expect(page.getByRole("heading", { name: /\d+ comments?/ })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL("/post-13");
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(postCards(page)).toHaveCount(PAGE_SIZE * 2);
});

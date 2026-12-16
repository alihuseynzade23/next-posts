import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

function commentForm(page: Page) {
  return page.getByRole("form", { name: "Leave a comment" });
}

test("validates the form before sending anything", async ({ page }) => {
  await page.goto("/post-2-comments");
  const postRequests: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST") postRequests.push(request.url());
  });

  await page.getByLabel("Email", { exact: true }).fill("not-an-email");
  await page.getByRole("button", { name: "Post comment" }).click();

  await expect(commentForm(page).getByRole("alert")).toHaveText("Please fix the highlighted fields.");
  await expect(page.getByText("Name must be at least 2 characters.")).toBeVisible();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toBeFocused();
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue("not-an-email");
  expect(postRequests).toEqual([]);
});

test("publishes comments and shows them on the page", async ({ page }) => {
  await page.goto("/post-2-comments");
  const comments = page.getByRole("list").getByRole("article");
  const initialCount = await comments.count();
  await expect(page.getByRole("heading", { name: `${initialCount} comments` })).toBeVisible();

  for (const [index, text] of ["First test comment", "Second test comment"].entries()) {
    await page.getByLabel("Name", { exact: true }).fill(`Tester ${index + 1}`);
    await page.getByLabel("Email", { exact: true }).fill(`tester${index + 1}@example.com`);
    await page.getByLabel("Comment", { exact: true }).fill(text);
    await page.getByRole("button", { name: "Post comment" }).click();

    await expect(commentForm(page).getByRole("status")).toHaveText("Your comment was published.");
    await expect(comments).toHaveCount(initialCount + index + 1);
    await expect(comments.last()).toContainText(text);
    await expect(comments.last()).toContainText("Just published");
    await expect(page.getByLabel("Comment", { exact: true })).toHaveValue("");
  }

  await expect(page.getByRole("heading", { name: `${initialCount + 2} comments` })).toBeVisible();
});

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const ACTION_DELAY_MS = 1_000;

function commentForm(page: Page) {
  return page.getByRole("form", { name: "Leave a comment" });
}

function field(page: Page, label: "Name" | "Email" | "Comment") {
  return page.getByLabel(label, { exact: true });
}

async function fillComment(page: Page, name: string, email: string, body: string) {
  await field(page, "Name").fill(name);
  await field(page, "Email").fill(email);
  await field(page, "Comment").fill(body);
}

test("validates the form before sending anything", async ({ page }) => {
  await page.goto("/post-2-comments");
  const postRequests: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST") postRequests.push(request.url());
  });

  await field(page, "Email").fill("not-an-email");
  await page.getByRole("button", { name: "Post comment" }).click();

  await expect(commentForm(page).getByRole("alert")).toHaveText(
    "Please fix the highlighted fields.",
  );
  await expect(page.getByText("Name must be at least 2 characters.")).toBeVisible();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(field(page, "Name")).toBeFocused();
  await expect(field(page, "Email")).toHaveValue("not-an-email");
  expect(postRequests).toEqual([]);
});

test("publishes comments and shows them on the page", async ({ page }) => {
  await page.goto("/post-2-comments");
  const comments = page.getByRole("list").getByRole("article");
  const initialCount = await comments.count();
  await expect(page.getByRole("heading", { name: `${initialCount} comments` })).toBeVisible();
  const announcements: string[] = [];

  for (const [index, text] of ["First test comment", "Second test comment"].entries()) {
    await fillComment(page, "Tester", "tester@example.com", text);
    await page.getByRole("button", { name: "Post comment" }).click();

    const status = commentForm(page).getByRole("status");
    await expect(status).toHaveText(`Comment published. The post now has ${initialCount + index + 1} comments.`);
    announcements.push(await status.innerText());
    await expect(comments).toHaveCount(initialCount + index + 1);
    await expect(comments.last()).toContainText(text);
    await expect(comments.last()).toContainText("Just published");
    await expect(field(page, "Comment")).toHaveValue("");
    await expect(field(page, "Name")).toHaveValue("Tester");
    await expect(field(page, "Email")).toHaveValue("tester@example.com");
  }

  expect(new Set(announcements).size).toBe(2);
  await expect(page.getByRole("heading", { name: `${initialCount + 2} comments` })).toBeVisible();
});

test("locks the fields while a comment is being published", async ({ page }) => {
  await page.route("**/post-2-comments", async (route) => {
    if (route.request().method() === "POST") {
      await new Promise((resolve) => setTimeout(resolve, ACTION_DELAY_MS));
    }
    await route.continue();
  });
  await page.goto("/post-2-comments");
  await fillComment(page, "Tester", "tester@example.com", "Slow comment");
  await page.getByRole("button", { name: "Post comment" }).click();

  await expect(page.getByRole("button", { name: "Publishing…" })).toBeDisabled();
  await expect(field(page, "Comment")).toHaveAttribute("readonly");
  await expect(page.getByText("Publishing…").first()).toBeVisible();
  await expect(commentForm(page).getByRole("status")).toHaveText(/^Comment published/);
  await expect(field(page, "Comment")).not.toHaveAttribute("readonly");
});

test.describe("when the network fails", () => {
  test.use({ expectedConsoleErrors: [/Failed to load resource|Failed to fetch/] });

  test("keeps the draft and explains what happened", async ({ page }) => {
    await page.route("**/post-2-comments", (route) =>
      route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
    );
    await page.goto("/post-2-comments");
    const comments = page.getByRole("list").getByRole("article");
    const initialCount = await comments.count();

    await fillComment(page, "Tester", "tester@example.com", "Draft that must survive");
    await page.getByRole("button", { name: "Post comment" }).click();

    await expect(commentForm(page).getByRole("alert")).toHaveText(
      "We couldn't reach the server. Check your connection and try again.",
    );
    await expect(field(page, "Comment")).toHaveValue("Draft that must survive");
    await expect(comments).toHaveCount(initialCount);
  });
});

test("doesn't steal focus when the user comes back to the page", async ({ page }) => {
  await page.goto("/post-2-comments");
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(field(page, "Name")).toBeFocused();

  await page.getByRole("link", { name: "Back to the post" }).click();
  await expect(page).toHaveURL("/post-2");
  await page.getByRole("link", { name: /Read \d+ comments?/ }).click();
  await expect(page).toHaveURL("/post-2-comments");

  await expect(field(page, "Name")).not.toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

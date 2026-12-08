import { randomBytes } from "node:crypto";
import { expect, type Page } from "@playwright/test";

export interface PostInput {
  title: string;
  model: string;
  prompt: string;
  description: string;
}

export function newPostInput(overrides: Partial<PostInput> = {}): PostInput {
  const id = randomBytes(4).toString("hex");
  return {
    title: `E2E prompt ${id}`,
    model: "Claude",
    prompt: `Summarise this text in three bullets. (${id})`,
    description: "Made by the e2e suite.",
    ...overrides,
  };
}

/** Fills the New post form and publishes it; ends on the post page. Returns the post's own
 *  response, so a test can look at the request that made it. */
export async function publishPost(page: Page, post: PostInput) {
  await page.goto("/posts/new");
  await page.getByLabel("Title").fill(post.title);
  await page.getByLabel("Model (optional)").fill(post.model);
  await page.getByLabel("Prompt", { exact: true }).fill(post.prompt);
  await page.getByLabel("Description (optional)").fill(post.description);
  const created = page.waitForResponse(
    (res) =>
      res.request().method() === "POST" && res.url().endsWith("/api/v1/posts"),
  );
  await page.getByRole("button", { name: "Publish" }).click();
  const response = await created;
  // Without attachments the app goes straight to the new post's page.
  await expect(
    page.getByRole("heading", { name: post.title, level: 1 }),
  ).toBeVisible();
  return response;
}

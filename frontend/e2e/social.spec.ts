import { expect, test } from "@playwright/test";
import { newMember, registerMember } from "./support/member";
import { newPostInput, publishPost } from "./support/post";

test("like, unlike and comment on a post", async ({ page }) => {
  await registerMember(page, newMember());
  const post = newPostInput();
  await publishPost(page, post);

  await expect(page.getByText("0 likes", { exact: true })).toBeVisible();
  await expect(page.getByText("0 comments", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Like", exact: true }).click();
  await expect(page.getByRole("button", { name: "Liked" })).toBeVisible();
  await expect(page.getByText("1 like", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Liked" }).click();
  await expect(
    page.getByRole("button", { name: "Like", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("0 likes", { exact: true })).toBeVisible();

  const body = `Works well, thanks! (${post.title})`;
  await page.getByLabel("Add a comment").fill(body);
  const added = page.waitForResponse(
    (res) =>
      res.request().method() === "POST" && res.url().includes("/comments"),
  );
  await page.getByRole("button", { name: "Add comment" }).click();
  expect((await added).status()).toBe(201);
  await expect(page.getByText(body, { exact: true })).toBeVisible();
  await expect(page.getByText("1 comment", { exact: true })).toBeVisible();
});

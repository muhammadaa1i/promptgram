import { expect, test } from "@playwright/test";
import { feedHeading, newMember, registerMember } from "./support/member";
import { newPostInput, publishPost } from "./support/post";

test("a new post is created with the CSRF header and shows in the feed", async ({
  page,
}) => {
  await registerMember(page, newMember());
  const post = newPostInput();

  const response = await publishPost(page, post);

  expect(response.status()).toBe(201);
  const headers = await response.request().allHeaders();
  expect(headers["x-csrftoken"]).toBeTruthy();

  await page.getByRole("link", { name: "PromptGram" }).click();
  await expect(feedHeading(page)).toBeVisible();
  await expect(
    page.getByRole("link", { name: post.title, exact: true }),
  ).toBeVisible();
});

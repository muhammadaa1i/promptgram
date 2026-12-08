import { expect, test } from "@playwright/test";
import { feedHeading, newMember, registerMember } from "./support/member";
import { newPostInput, publishPost } from "./support/post";

test.use({ viewport: { width: 375, height: 812 } });

test("the feed does not scroll sideways at 375 px", async ({ page }) => {
  await registerMember(page, newMember());
  // One long word is what pushes a card wider than the screen.
  const unique = newPostInput().title.replaceAll(" ", "");
  const post = newPostInput({ title: `${unique}${"x".repeat(90)}` });
  await publishPost(page, post);

  await page.goto("/");
  await expect(feedHeading(page)).toBeVisible();
  await expect(
    page.getByRole("link", { name: post.title, exact: true }),
  ).toBeVisible();

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
});

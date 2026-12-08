import { expect, test } from "@playwright/test";
import {
  feedHeading,
  logIn,
  logOut,
  mainNav,
  newMember,
  registerMember,
} from "./support/member";

test("register, log out, then log in again", async ({ page }) => {
  const member = newMember();

  await registerMember(page, member);
  await expect(
    mainNav(page).getByRole("link", { name: member.username }),
  ).toBeVisible();

  await logOut(page);
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();

  await logIn(page, member.username, member.password);
  await expect(feedHeading(page)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    mainNav(page).getByRole("link", { name: member.username }),
  ).toBeVisible();
});

test("a wrong password shows the error and does not log in", async ({
  page,
}) => {
  const member = newMember();
  await registerMember(page, member);
  await logOut(page);

  await logIn(page, member.username, `${member.password}-wrong`);

  await expect(page.getByRole("alert").first()).toHaveText(
    "Wrong username, email or password.",
  );
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
});

test("a guest on a members-only page goes to the login", async ({ page }) => {
  for (const path of ["/", "/posts/new", "/u/someone"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
    const next = path === "/" ? "" : `?next=${encodeURIComponent(path)}`;
    await expect(page).toHaveURL(`/login${next}`);
  }
});

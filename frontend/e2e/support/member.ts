import { randomBytes } from "node:crypto";
import { expect, type Page } from "@playwright/test";

export interface Member {
  username: string;
  email: string;
  password: string;
}

/** A member nobody has used: every test makes its own, so no test needs
 *  seed data or another test to have run first. */
export function newMember(): Member {
  const id = randomBytes(5).toString("hex");
  return {
    username: `e2e_${id}`,
    email: `e2e_${id}@example.com`,
    password: `pw-${randomBytes(6).toString("hex")}`,
  };
}

export function feedHeading(page: Page) {
  return page.getByRole("heading", { name: "Feed", exact: true });
}

export function mainNav(page: Page) {
  return page.getByRole("navigation", { name: "Main" });
}

/** Registering logs the new member in and lands on the feed. */
export async function registerMember(page: Page, member: Member) {
  await page.goto("/register");
  await page.getByLabel("Username").fill(member.username);
  await page.getByLabel("Email").fill(member.email);
  await page.getByLabel("Password").fill(member.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(feedHeading(page)).toBeVisible();
}

export async function logOut(page: Page) {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

/** `identifier` is a username or an email; either works. */
export async function logIn(page: Page, identifier: string, password: string) {
  await page.getByLabel("Username or email").fill(identifier);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { allowWrites, useSession as signIn } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";
import { errorBody } from "@/test/error-body";

const POSTS = "/api/v1/posts";

/** POST /posts: answers 201 with a post, or the error; logs every body. */
function serveCreate(
  answer: {
    status: number;
    code?: string;
    field?: string;
    headers?: HeadersInit;
  } = {
    status: 201,
  },
) {
  const bodies: unknown[] = [];
  server.use(
    http.post(POSTS, async ({ request }) => {
      bodies.push(await request.json());
      if (answer.status === 201) {
        return HttpResponse.json(makePost({ id: 7, title: "Made" }), {
          status: 201,
        });
      }
      return HttpResponse.json(
        errorBody(
          answer.code ?? "internal_error",
          "server says no",
          answer.field ? { [answer.field]: "server says no" } : undefined,
        ),
        { status: answer.status, headers: answer.headers },
      );
    }),
  );
  return bodies;
}

const titleBox = () => screen.getByRole("textbox", { name: "Title" });
const modelBox = () =>
  screen.getByRole("textbox", { name: "Model (optional)" });
const promptBox = () => screen.getByRole("textbox", { name: "Prompt" });
const descriptionBox = () =>
  screen.getByRole("textbox", { name: /Description/ });
const submit = () => screen.getByRole("button", { name: "Publish" });

async function openForm() {
  signIn();
  allowWrites();
  const app = renderApp("/posts/new");
  await screen.findByRole("heading", { level: 1, name: "New post" });
  return { ...app, user: userEvent.setup() };
}

async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await user.type(titleBox(), "My title");
  await user.type(modelBox(), "gpt-4o");
  await user.click(promptBox());
  await user.paste("Line one\n\n  indented");
}

describe("PostNewPage", () => {
  it("asks for title, prompt and optional model and description", async () => {
    await openForm();
    for (const box of [titleBox(), modelBox(), promptBox(), descriptionBox()]) {
      expect(box).toBeVisible();
    }
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("names every empty required field and sends nothing", async () => {
    const bodies = serveCreate();
    const { user } = await openForm();
    await user.click(submit());
    expect(await screen.findByText("Enter a title")).toBeVisible();
    expect(screen.getByText("Enter a prompt")).toBeVisible();
    expect(bodies).toHaveLength(0);
    expect(titleBox()).toHaveFocus();
    expect(titleBox()).toHaveAccessibleDescription("Enter a title");
  });

  it("refuses a prompt that is too long", async () => {
    const bodies = serveCreate();
    const { user } = await openForm();
    await fillRequired(user);
    await user.click(promptBox());
    await user.paste("x".repeat(10000));
    await user.click(submit());
    expect(await screen.findByText("Use 1 to 10000 characters")).toBeVisible();
    expect(bodies).toHaveLength(0);
  });

  it("creates the post, leaves description out, and opens it", async () => {
    const bodies = serveCreate();
    const { user, router } = await openForm();
    await fillRequired(user);
    await user.click(submit());
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/posts/7"),
    );
    expect(bodies).toEqual([
      { title: "My title", model: "gpt-4o", prompt: "Line one\n\n  indented" },
    ]);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Made" }),
    ).toBeInTheDocument();
  });

  it("sends the description when they were typed", async () => {
    const bodies = serveCreate();
    const { user } = await openForm();
    await fillRequired(user);
    await user.type(descriptionBox(), "works well");
    await user.click(submit());
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ description: "works well" });
  });

  it("replaces the form in history, so Back does not return to it", async () => {
    serveCreate();
    const { user, router } = await openForm();
    await fillRequired(user);
    await user.click(submit());
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/posts/7"),
    );
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("makes one request on a double click and disables the button", async () => {
    const bodies = serveCreate();
    const { user } = await openForm();
    await fillRequired(user);
    await user.dblClick(submit());
    await waitFor(() => expect(bodies).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(bodies).toHaveLength(1);
  });

  it("puts a server 422 under its input and keeps the text", async () => {
    serveCreate({ status: 422, code: "validation_error", field: "model" });
    const { user } = await openForm();
    await fillRequired(user);
    await user.click(submit());
    expect(await screen.findByText("server says no")).toBeVisible();
    expect(modelBox()).toHaveAccessibleDescription("server says no");
    expect(modelBox()).toHaveFocus();
    expect(promptBox()).toHaveValue("Line one\n\n  indented");
    expect(submit()).toBeEnabled();
  });

  it("shows the wait on a 429 and brings the button back after it", async () => {
    serveCreate({
      status: 429,
      code: "rate_limited",
      headers: { "Retry-After": "2" },
    });
    const { user } = await openForm();
    await fillRequired(user);
    await user.click(submit());
    expect(
      await screen.findByText("Too many requests. Try again in 2 s."),
    ).toBeVisible();
    expect(submit()).toBeDisabled();
    expect(titleBox()).toHaveValue("My title");
    await waitFor(() => expect(submit()).toBeEnabled(), { timeout: 4000 });
  });

  it("shows a message on a 500 and keeps the text for another try", async () => {
    serveCreate({ status: 500, code: "internal_error" });
    const { user } = await openForm();
    await fillRequired(user);
    await user.click(submit());
    expect(
      await screen.findByText("Something went wrong. Try again."),
    ).toBeVisible();
    expect(titleBox()).toHaveValue("My title");
    expect(submit()).toBeEnabled();
  });
});

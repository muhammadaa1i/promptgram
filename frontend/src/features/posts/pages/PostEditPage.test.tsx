import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import type { Post } from "../api/post-schemas";
import { allowWrites, useSession as signIn } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";
import { errorBody } from "@/test/error-body";

const POST = "/api/v1/posts/1";

const mine = makePost({
  title: "Old title",
  prompt: "Old prompt\n  indented",
  model: "gpt-4o",
  description: "old description",
});

/** The post to load, and PATCH answers; logs every request made. */
function serve(
  post: Post,
  patch: {
    status: number;
    code?: string;
    field?: string;
    clearsModel?: boolean;
  } = { status: 200 },
) {
  const log = { patches: [] as unknown[], gets: 0 };
  let current = post;
  server.use(
    http.get(POST, () => {
      log.gets += 1;
      return HttpResponse.json(current);
    }),
    http.patch(POST, async ({ request }) => {
      log.patches.push(await request.json());
      if (patch.status === 200) {
        if (patch.clearsModel) current = { ...post, model: null };
        return HttpResponse.json(
          patch.clearsModel ? current : { ...post, title: "Saved" },
        );
      }
      return HttpResponse.json(
        errorBody(
          patch.code ?? "internal_error",
          "server says no",
          patch.field ? { [patch.field]: "server says no" } : undefined,
        ),
        { status: patch.status },
      );
    }),
  );
  return log;
}

const titleBox = () => screen.getByRole("textbox", { name: "Title" });
const descriptionBox = () =>
  screen.getByRole("textbox", { name: /Description/ });
const modelBox = () =>
  screen.getByRole("textbox", { name: "Model (optional)" });
const promptBox = () => screen.getByRole("textbox", { name: "Prompt" });
const save = () => screen.getByRole("button", { name: "Save changes" });

async function openEditor() {
  signIn();
  allowWrites();
  const app = renderApp("/posts/1/edit");
  await screen.findByRole("textbox", { name: "Title" });
  return { ...app, user: userEvent.setup() };
}

describe("PostEditPage", () => {
  it("shows a skeleton, then the form filled with the post", async () => {
    signIn();
    serve(mine);
    renderApp("/posts/1/edit");
    expect(await screen.findByTestId("post-skeleton")).toBeInTheDocument();
    expect(await screen.findByRole("textbox", { name: "Title" })).toHaveValue(
      "Old title",
    );
    expect(promptBox()).toHaveValue("Old prompt\n  indented");
    expect(
      screen.getByRole("textbox", { name: "Model (optional)" }),
    ).toHaveValue("gpt-4o");
    expect(descriptionBox()).toHaveValue("old description");
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      "/posts/1",
    );
  });

  it("starts with empty description when the post has none", async () => {
    serve(makePost({ description: null }));
    await openEditor();
    expect(descriptionBox()).toHaveValue("");
  });

  it("sends only the changed field and opens the post", async () => {
    const log = serve(mine);
    const { user, router } = await openEditor();
    await user.clear(titleBox());
    await user.type(titleBox(), "New title");
    await user.click(save());
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/posts/1"),
    );
    expect(log.patches).toEqual([{ title: "New title" }]);
  });

  it("sends nothing and says so when nothing changed", async () => {
    const log = serve(mine);
    const { user } = await openEditor();
    await user.click(save());
    expect(await screen.findByText("Nothing to save.")).toBeVisible();
    expect(log.patches).toHaveLength(0);
  });

  it("does not count spaces around the title as a change", async () => {
    const log = serve(mine);
    const { user } = await openEditor();
    await user.type(titleBox(), "  ");
    await user.click(save());
    expect(await screen.findByText("Nothing to save.")).toBeVisible();
    expect(log.patches).toHaveLength(0);
  });

  it("sends the prompt exactly as typed, spaces included", async () => {
    const log = serve(mine);
    const { user } = await openEditor();
    await user.type(promptBox(), "  ");
    await user.click(save());
    await waitFor(() => expect(log.patches).toHaveLength(1));
    expect(log.patches[0]).toEqual({ prompt: "Old prompt\n  indented  " });
  });

  it("clears the description with an empty string", async () => {
    const log = serve(mine);
    const { user } = await openEditor();
    await user.clear(descriptionBox());
    await user.click(save());
    await waitFor(() => expect(log.patches).toHaveLength(1));
    expect(log.patches[0]).toEqual({ description: "" });
  });

  it("clears the model with an empty string; the saved post shows none", async () => {
    const log = serve(mine, { status: 200, clearsModel: true });
    const { user, router } = await openEditor();
    await user.clear(modelBox());
    await user.click(save());
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/posts/1"),
    );
    expect(log.patches).toEqual([{ model: "" }]);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Old title" }),
    ).toBeVisible();
    expect(screen.queryByText("gpt-4o")).not.toBeInTheDocument();
  });

  it("leaves the model out of the patch when it was not touched", async () => {
    const log = serve(mine);
    const { user } = await openEditor();
    await user.type(titleBox(), "!");
    await user.click(save());
    await waitFor(() => expect(log.patches).toHaveLength(1));
    expect(log.patches[0]).not.toHaveProperty("model");
  });

  it("does not send a blank model when the post has none", async () => {
    const log = serve(makePost({ model: null }));
    const { user } = await openEditor();
    expect(modelBox()).toHaveValue("");
    await user.type(modelBox(), "  ");
    await user.click(save());
    expect(await screen.findByText("Nothing to save.")).toBeVisible();
    expect(log.patches).toHaveLength(0);
  });

  it("checks the limits before sending", async () => {
    const log = serve(mine);
    const { user } = await openEditor();
    await user.clear(titleBox());
    await user.click(save());
    expect(await screen.findByText("Enter a title")).toBeVisible();
    expect(log.patches).toHaveLength(0);
  });

  it("makes one request on a double click", async () => {
    const log = serve(mine);
    const { user } = await openEditor();
    await user.type(titleBox(), "!");
    await user.dblClick(save());
    await waitFor(() => expect(log.patches).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(log.patches).toHaveLength(1);
  });

  it("puts a server 422 under its input and keeps the text", async () => {
    serve(mine, { status: 422, code: "validation_error", field: "title" });
    const { user } = await openEditor();
    await user.type(titleBox(), "!");
    await user.click(save());
    expect(await screen.findByText("server says no")).toBeVisible();
    expect(titleBox()).toHaveAccessibleDescription("server says no");
    expect(titleBox()).toHaveValue("Old title!");
  });

  it("shows a message on a 500 and keeps the text", async () => {
    serve(mine, { status: 500, code: "internal_error" });
    const { user } = await openEditor();
    await user.type(titleBox(), "!");
    await user.click(save());
    expect(
      await screen.findByText("Something went wrong. Try again."),
    ).toBeVisible();
    expect(titleBox()).toHaveValue("Old title!");
    expect(save()).toBeEnabled();
  });

  describe("somebody else's post", () => {
    const theirs = makePost({ author: { id: 2, username: "boris" } });

    it("shows no form, only the 403 view with a link to the post", async () => {
      signIn();
      serve(theirs);
      renderApp("/posts/1/edit");
      expect(
        await screen.findByText("You can only edit your own posts"),
      ).toBeVisible();
      expect(
        screen.getByRole("link", { name: "Back to the post" }),
      ).toHaveAttribute("href", "/posts/1");
      expect(screen.queryByRole("textbox")).toBeNull();
    });

    it("never draws the form while it decides", async () => {
      signIn();
      serve(theirs);
      const seen: string[] = [];
      const watcher = new MutationObserver(() => {
        if (document.querySelector("textarea")) seen.push("form");
      });
      watcher.observe(document.body, { childList: true, subtree: true });
      renderApp("/posts/1/edit");
      await screen.findByText("You can only edit your own posts");
      watcher.disconnect();
      expect(seen).toEqual([]);
    });
  });

  it("switches to the 403 view when the save answers 403", async () => {
    serve(mine, { status: 403, code: "forbidden" });
    const { user } = await openEditor();
    await user.type(titleBox(), "!");
    await user.click(save());
    expect(
      await screen.findByText("You can only edit your own posts"),
    ).toBeVisible();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("switches to the 404 view when the post was deleted meanwhile", async () => {
    serve(mine, { status: 404, code: "not_found" });
    const { user } = await openEditor();
    await user.type(titleBox(), "!");
    await user.click(save());
    expect(
      await screen.findByText("This post does not exist or was removed"),
    ).toBeVisible();
  });

  it("says the post does not exist on a 404 load", async () => {
    signIn();
    server.use(
      http.get(POST, () =>
        HttpResponse.json(errorBody("not_found", "x"), { status: 404 }),
      ),
    );
    renderApp("/posts/1/edit");
    expect(
      await screen.findByText("This post does not exist or was removed"),
    ).toBeVisible();
  });

  it("shows an error with Try again when the load fails", async () => {
    signIn();
    server.use(
      http.get(POST, () =>
        HttpResponse.json(errorBody("internal_error", "x"), { status: 500 }),
      ),
    );
    renderApp("/posts/1/edit");
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });

  it("sends a bad id to the 404 page", async () => {
    signIn();
    renderApp("/posts/abc/edit");
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});

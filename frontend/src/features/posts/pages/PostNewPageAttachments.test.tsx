import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { allowWrites, useSession as signIn } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makeAttachment, makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";
import { errorBody } from "@/test/error-body";

const png = (name: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type: "image/png" });

type Answer = (n: number, name: string) => Response;

/** POST /posts makes post 7; uploads go to it and are logged by name. */
function serve(answer: Answer = (n) => ok(n), createStatus = 201) {
  const log = { posts: 0, uploads: [] as string[] };
  server.use(
    http.get("/api/v1/posts/7", () => HttpResponse.json(makePost({ id: 7 }))),
    http.post("/api/v1/posts", () => {
      log.posts += 1;
      if (createStatus !== 201) {
        return HttpResponse.json(
          errorBody("validation_error", "bad", { title: "bad" }),
          { status: createStatus },
        );
      }
      return HttpResponse.json(makePost({ id: 7 }), { status: 201 });
    }),
    http.post("/api/v1/posts/7/attachments", async ({ request }) => {
      const raw = await request.text();
      log.uploads.push(/filename="([^"]*)"/.exec(raw)?.[1] ?? "?");
      return answer(log.uploads.length, log.uploads.at(-1) ?? "?");
    }),
  );
  return log;
}

const ok = (n: number) =>
  HttpResponse.json(makeAttachment({ id: 100 + n }), { status: 201 });
const boom = () =>
  HttpResponse.json(errorBody("internal_error", "x"), { status: 500 });

const body = () => within(screen.getByRole("main"));
const picker = () => body().getByLabelText("Add files");

async function openForm() {
  signIn();
  allowWrites();
  const app = renderApp("/posts/new");
  await screen.findByRole("heading", { level: 1, name: "New post" });
  const user = userEvent.setup();
  return { ...app, user };
}

async function fillAndPublish(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole("textbox", { name: "Title" }), "T");
  await user.type(
    screen.getByRole("textbox", { name: "Model (optional)" }),
    "gpt-4o",
  );
  await user.click(screen.getByRole("textbox", { name: "Prompt" }));
  await user.paste("Do it");
  await user.click(screen.getByRole("button", { name: "Publish" }));
}

describe("PostNewPage attachments", () => {
  it("lists picked files as waiting and sends nothing before Publish", async () => {
    const log = serve();
    const { user } = await openForm();
    await user.upload(picker(), [png("a.png"), png("b.png")]);
    expect(body().getByRole("listitem", { name: "a.png" })).toBeVisible();
    expect(body().getAllByText("Waiting")).toHaveLength(2);
    expect(log).toEqual({ posts: 0, uploads: [] });
  });

  it("drops a file the member removes before publishing", async () => {
    const log = serve();
    const { user, router } = await openForm();
    await user.upload(picker(), [png("a.png"), png("b.png")]);
    await user.click(body().getByRole("button", { name: "Remove a.png" }));
    await fillAndPublish(user);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/posts/7"),
    );
    expect(log.uploads).toEqual(["b.png"]);
  });

  it("creates the post first, then sends the files in order, then opens it", async () => {
    const log = serve();
    const { user, router } = await openForm();
    await user.upload(picker(), [png("a.png"), png("b.png")]);
    await fillAndPublish(user);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/posts/7"),
    );
    expect(log.posts).toBe(1);
    expect(log.uploads).toEqual(["a.png", "b.png"]);
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("refuses bad files and takes only 4", async () => {
    serve();
    const { user } = await openForm();
    await user.upload(picker(), [
      png("empty.png", 0),
      ...["1", "2", "3", "4", "5"].map((n) => png(`f${n}.png`)),
    ]);
    expect(body().getByText("empty.png is empty")).toBeVisible();
    expect(
      body().getByText("f5.png was not added: limit of 4 files reached"),
    ).toBeVisible();
    expect(body().getAllByText("Waiting")).toHaveLength(4);
    expect(picker()).toBeDisabled();
  });

  it("keeps the files when the post itself is refused", async () => {
    const log = serve(ok, 422);
    const { user } = await openForm();
    await user.upload(picker(), png("a.png"));
    await fillAndPublish(user);
    expect(await screen.findByText("bad")).toBeVisible();
    expect(body().getByRole("listitem", { name: "a.png" })).toBeVisible();
    expect(log.uploads).toEqual([]);
  });

  describe("when a file fails after the post was made", () => {
    async function publishWithFailure() {
      let failed = false;
      const log = serve((n, name) => {
        const fail = name === "bad.png" && !failed;
        if (fail) failed = true;
        return fail ? boom() : ok(n);
      });
      const app = await openForm();
      await app.user.upload(picker(), [png("a.png"), png("bad.png")]);
      await fillAndPublish(app.user);
      await body().findByRole("button", { name: "Retry bad.png" });
      return { ...app, log };
    }

    it("stays on a posted step with Retry and links to the post", async () => {
      const { router, log } = await publishWithFailure();
      expect(router.state.location.pathname).toBe("/posts/new");
      expect(
        screen.getByRole("heading", { level: 1, name: "Post created" }),
      ).toBeVisible();
      expect(body().getByRole("link", { name: "Edit post" })).toHaveAttribute(
        "href",
        "/posts/7/edit",
      );
      expect(body().getByRole("link", { name: "View post" })).toHaveAttribute(
        "href",
        "/posts/7",
      );
      expect(
        screen.queryByRole("button", { name: "Publish" }),
      ).not.toBeInTheDocument();
      expect(log.posts).toBe(1);
    });

    it("retries the file without a second post, then opens the post", async () => {
      const { user, router, log } = await publishWithFailure();
      await user.click(body().getByRole("button", { name: "Retry bad.png" }));
      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/posts/7"),
      );
      expect(log.posts).toBe(1);
      expect(log.uploads).toEqual(["a.png", "bad.png", "bad.png"]);
    });
  });

  it("shows the not-found view when the new post vanishes under the upload", async () => {
    serve(() =>
      HttpResponse.json(errorBody("not_found", "x"), { status: 404 }),
    );
    const { user } = await openForm();
    await user.upload(picker(), png("a.png"));
    await fillAndPublish(user);
    expect(
      await screen.findByText("This post does not exist or was removed"),
    ).toBeVisible();
  });
});

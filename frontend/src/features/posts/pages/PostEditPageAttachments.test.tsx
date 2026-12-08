import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import type { Attachment } from "@/features/attachments/api/attachment-schema";
import type { Post } from "../api/post-schemas";
import { MAX_BYTES } from "@/features/attachments/lib/attachment-rules";
import { allowWrites, useSession as signIn } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makeAttachment, makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";
import { errorBody } from "@/test/error-body";

const POST = "/api/v1/posts/1";
const UPLOAD = "/api/v1/posts/1/attachments";

const png = (name = "pic.png", size = 10) =>
  new File([new Uint8Array(size)], name, { type: "image/png" });

/** The post as stored: uploads add to `stored`, so a refetch agrees. */
function serve(
  existing: Attachment[] = [],
  upload: (n: number, name: string) => Response | Promise<Response> = (n) =>
    HttpResponse.json(makeAttachment({ id: 100 + n }), { status: 201 }),
) {
  const log = { uploads: [] as string[], running: 0, maxRunning: 0 };
  const stored: Attachment[] = [...existing];
  server.use(
    http.get(POST, () =>
      HttpResponse.json(makePost({ attachments: stored } as Partial<Post>)),
    ),
    http.post(UPLOAD, async ({ request }) => {
      const raw = await request.text();
      const name = /filename="([^"]*)"/.exec(raw)?.[1] ?? "?";
      log.uploads.push(name);
      log.running += 1;
      log.maxRunning = Math.max(log.maxRunning, log.running);
      try {
        const res = await upload(log.uploads.length, name);
        if (res.status === 201) {
          const made = (await res.clone().json()) as Attachment;
          stored.push({ ...made, original_name: name });
        }
        return res;
      } finally {
        log.running -= 1;
      }
    }),
  );
  return log;
}

const failWith = (
  status: number,
  code: string,
  fields?: Record<string, string>,
  headers = {},
) =>
  HttpResponse.json(errorBody(code, "server says no", fields), {
    status,
    headers,
  });

const body = () => within(screen.getByRole("main"));
const picker = () => body().getByLabelText("Add files");

async function openEditor(options: { applyAccept?: boolean } = {}) {
  const user = userEvent.setup(options);
  renderApp("/posts/1/edit");
  await screen.findByRole("heading", { level: 1, name: "Edit post" });
  return user;
}

describe("PostEditPage attachments", () => {
  it("shows the files of the post with delete, and the picker with its limits", async () => {
    signIn();
    serve([makeAttachment({ id: 5, original_name: "diagram.png" })]);
    await openEditor();
    expect(
      await body().findByRole("img", { name: "diagram.png" }),
    ).toBeVisible();
    expect(
      body().getByRole("button", { name: "Delete diagram.png" }),
    ).toBeVisible();
    expect(picker()).toBeEnabled();
    expect(body().getByText(/Up to 4 files, 5 MB each/)).toBeVisible();
  });

  it("uploads a picked file at once and shows it on the post", async () => {
    signIn();
    allowWrites();
    const log = serve();
    const user = await openEditor();
    await user.upload(picker(), png("pic.png"));
    expect(await body().findByRole("img", { name: "pic.png" })).toBeVisible();
    expect(log.uploads).toEqual(["pic.png"]);
    expect(body().queryByRole("progressbar")).toBeNull();
    expect(body().queryByRole("button", { name: /Retry|Cancel/ })).toBeNull();
  });

  it("shows progress while a file is on its way", async () => {
    signIn();
    allowWrites();
    serve([], async () => {
      await delay(150);
      return HttpResponse.json(makeAttachment({ id: 100 }), { status: 201 });
    });
    const user = await openEditor();
    await user.upload(picker(), png("slow.png"));
    expect(
      await body().findByRole("progressbar", { name: "Uploading slow.png" }),
    ).toBeVisible();
    await body().findByRole("img", { name: "slow.png" });
  });

  it("sends several files one after the other, in the order picked", async () => {
    signIn();
    allowWrites();
    const log = serve([], async () => {
      await delay(30);
      return HttpResponse.json(makeAttachment({ id: 100 }), { status: 201 });
    });
    const user = await openEditor();
    await user.upload(picker(), [png("a.png"), png("b.png"), png("c.png")]);
    await waitFor(() => expect(log.uploads).toHaveLength(3));
    await body().findByRole("img", { name: "c.png" });
    expect(log.uploads).toEqual(["a.png", "b.png", "c.png"]);
    expect(log.maxRunning).toBe(1);
  });

  describe("checks in the browser", () => {
    it("sends nothing for a file of a type that is not allowed", async () => {
      signIn();
      const log = serve();
      const user = await openEditor({ applyAccept: false });
      await user.upload(picker(), new File(["x"], "virus.exe"));
      expect(
        body().getByText(/virus\.exe is not an allowed type/),
      ).toBeVisible();
      expect(log.uploads).toEqual([]);
    });

    it("refuses an empty file and one over 5 MB, and still sends the good one", async () => {
      signIn();
      allowWrites();
      const log = serve();
      const user = await openEditor();
      await user.upload(picker(), [
        png("empty.png", 0),
        png("big.png", MAX_BYTES + 1),
        png("ok.png"),
      ]);
      await body().findByRole("img", { name: "ok.png" });
      expect(body().getByText("empty.png is empty")).toBeVisible();
      expect(body().getByText("big.png is over 5 MB")).toBeVisible();
      expect(log.uploads).toEqual(["ok.png"]);
    });

    it("forgets the old refusals on the next pick", async () => {
      signIn();
      allowWrites();
      serve();
      const user = await openEditor();
      await user.upload(picker(), png("empty.png", 0));
      await body().findByText("empty.png is empty");
      await user.upload(picker(), png("ok.png"));
      await body().findByRole("img", { name: "ok.png" });
      expect(body().queryByText("empty.png is empty")).toBeNull();
    });

    it("forgets an old refusal when a file is removed", async () => {
      signIn();
      allowWrites();
      serve([], () => failWith(500, "internal_error"));
      const user = await openEditor();
      await user.upload(picker(), [png("a.png"), png("empty.png", 0)]);
      await body().findByText("empty.png is empty");
      await user.click(
        await body().findByRole("button", { name: "Remove a.png" }),
      );
      expect(body().queryByText("empty.png is empty")).toBeNull();
    });

    it("takes only the files that fit under the limit of 4", async () => {
      signIn();
      allowWrites();
      const three = [1, 2, 3].map((id) =>
        makeAttachment({ id, original_name: `old${id}.png` }),
      );
      const log = serve(three);
      const user = await openEditor();
      await user.upload(picker(), [png("new1.png"), png("new2.png")]);
      await body().findByRole("img", { name: "new1.png" });
      expect(
        body().getByText("new2.png was not added: limit of 4 files reached"),
      ).toBeVisible();
      expect(log.uploads).toEqual(["new1.png"]);
    });

    it("disables the picker when the post has 4 files", async () => {
      signIn();
      serve(
        [1, 2, 3, 4].map((id) =>
          makeAttachment({ id, original_name: `old${id}.png` }),
        ),
      );
      await openEditor();
      expect(picker()).toBeDisabled();
      expect(body().getByText("Limit of 4 files reached.")).toBeVisible();
    });

    it("disables the picker again after the 4th upload", async () => {
      signIn();
      allowWrites();
      serve(
        [1, 2, 3].map((id) =>
          makeAttachment({ id, original_name: `old${id}.png` }),
        ),
      );
      const user = await openEditor();
      await user.upload(picker(), png("last.png"));
      await body().findByRole("img", { name: "last.png" });
      await waitFor(() => expect(picker()).toBeDisabled());
    });
  });

  describe("when the server says no", () => {
    const row = (name: string) =>
      body().getByRole("listitem", { name: new RegExp(name) });

    it("shows the server's words on the row of a refused file (422)", async () => {
      signIn();
      allowWrites();
      serve([], () =>
        failWith(422, "validation_error", { file: "server says no" }),
      );
      const user = await openEditor();
      await user.upload(picker(), png("bad.png"));
      const item = await body().findByRole("listitem", { name: /bad\.png/ });
      expect(await within(item).findByText("server says no")).toBeVisible();
      expect(
        within(item).getByRole("button", { name: "Retry bad.png" }),
      ).toBeEnabled();
      expect(row("bad.png")).toBe(item);
    });

    it("says the file is too large on a 413", async () => {
      signIn();
      allowWrites();
      serve([], () => failWith(413, "payload_too_large"));
      const user = await openEditor();
      await user.upload(picker(), png("a.png"));
      expect(
        await body().findByText("File too large (max 5 MB)."),
      ).toBeVisible();
    });

    it("says the type is not allowed on a 415", async () => {
      signIn();
      allowWrites();
      serve([], () => failWith(415, "unsupported_file_type"));
      const user = await openEditor();
      await user.upload(picker(), png("a.png"));
      const item = await body().findByRole("listitem", { name: /a\.png/ });
      expect(
        await within(item).findByText(/Not an allowed file type/),
      ).toBeVisible();
      expect(
        within(item).getByRole("button", { name: "Retry a.png" }),
      ).toBeEnabled();
    });

    it("says the post is full on a 409", async () => {
      signIn();
      allowWrites();
      serve([], () => failWith(409, "attachment_limit"));
      const user = await openEditor();
      await user.upload(picker(), png("a.png"));
      expect(
        await body().findByText(/already has the most files it can hold/),
      ).toBeVisible();
    });

    it("says the server cannot be reached", async () => {
      signIn();
      allowWrites();
      serve([], () => HttpResponse.error());
      const user = await openEditor();
      await user.upload(picker(), png("a.png"));
      expect(
        await body().findByText("Could not reach the server. Try again."),
      ).toBeVisible();
    });

    it("makes a 429 wait before Retry works", async () => {
      signIn();
      allowWrites();
      serve([], () =>
        failWith(429, "rate_limited", {}, { "Retry-After": "2" }),
      );
      const user = await openEditor();
      await user.upload(picker(), png("a.png"));
      const retry = await body().findByRole("button", {
        name: /Retry a\.png/,
      });
      expect(retry).toBeDisabled();
      expect(retry).toHaveTextContent("Retry in 2 s");
      await waitFor(() => expect(retry).toBeEnabled(), { timeout: 4000 });
    });

    it("retries one failed file and keeps the others", async () => {
      signIn();
      allowWrites();
      let calls = 0;
      const log = serve([], (_n, name) => {
        calls += 1;
        return name === "bad.png" && calls === 1
          ? failWith(500, "internal_error")
          : HttpResponse.json(makeAttachment({ id: 100 + calls }), {
              status: 201,
            });
      });
      const user = await openEditor();
      await user.upload(picker(), [png("bad.png"), png("good.png")]);
      await body().findByRole("img", { name: "good.png" });
      await user.click(
        await body().findByRole("button", { name: "Retry bad.png" }),
      );
      await body().findByRole("img", { name: "bad.png" });
      expect(body().getByRole("img", { name: "good.png" })).toBeVisible();
      expect(log.uploads).toEqual(["bad.png", "good.png", "bad.png"]);
    });

    it("sends one request on a double click of Retry", async () => {
      signIn();
      allowWrites();
      let calls = 0;
      const log = serve([], async () => {
        calls += 1;
        if (calls === 1) return failWith(500, "internal_error");
        await delay(50);
        return HttpResponse.json(makeAttachment({ id: 100 + calls }), {
          status: 201,
        });
      });
      const user = await openEditor();
      await user.upload(picker(), png("a.png"));
      const retry = await body().findByRole("button", { name: "Retry a.png" });
      await user.dblClick(retry);
      await body().findByRole("img", { name: "a.png" });
      expect(log.uploads).toEqual(["a.png", "a.png"]);
    });

    it("removes a failed row without sending anything", async () => {
      signIn();
      allowWrites();
      const log = serve([], () => failWith(500, "internal_error"));
      const user = await openEditor();
      await user.upload(picker(), png("a.png"));
      await user.click(
        await body().findByRole("button", { name: "Remove a.png" }),
      );
      expect(body().queryByText("a.png (10 B)")).toBeNull();
      expect(log.uploads).toEqual(["a.png"]);
      expect(picker()).toBeEnabled();
    });

    it("shows the 404 view when the post is gone, and stops sending", async () => {
      signIn();
      allowWrites();
      const log = serve([], () => failWith(404, "not_found"));
      const user = await openEditor();
      await user.upload(picker(), [png("a.png"), png("b.png")]);
      expect(
        await screen.findByText("This post does not exist or was removed"),
      ).toBeVisible();
      expect(log.uploads).toEqual(["a.png"]);
    });

    it("shows the 403 view when the post is not the member's", async () => {
      signIn();
      allowWrites();
      serve([], () => failWith(403, "forbidden"));
      const user = await openEditor();
      await user.upload(picker(), png("a.png"));
      expect(
        await screen.findByText("You can only edit your own posts"),
      ).toBeVisible();
    });
  });

  describe("cancelling", () => {
    it("cancels the file on its way, goes on with the next, and can retry it", async () => {
      signIn();
      allowWrites();
      let calls = 0;
      const log = serve([], async (_n, name) => {
        calls += 1;
        if (name === "slow.png" && calls === 1) await delay(500);
        return HttpResponse.json(makeAttachment({ id: 100 + calls }), {
          status: 201,
        });
      });
      const user = await openEditor();
      await user.upload(picker(), [png("slow.png"), png("quick.png")]);
      await user.click(
        await body().findByRole("button", { name: "Cancel slow.png" }),
      );
      expect(await body().findByText("Cancelled.")).toBeVisible();
      await body().findByRole("img", { name: "quick.png" });
      await user.click(body().getByRole("button", { name: "Retry slow.png" }));
      await body().findByRole("img", { name: "slow.png" });
      expect(log.uploads).toEqual(["slow.png", "quick.png", "slow.png"]);
    });

    it("lets a file that has not started be removed before it goes", async () => {
      signIn();
      allowWrites();
      const log = serve([], async () => {
        await delay(100);
        return HttpResponse.json(makeAttachment({ id: 100 }), { status: 201 });
      });
      const user = await openEditor();
      await user.upload(picker(), [png("first.png"), png("second.png")]);
      await user.click(
        await body().findByRole("button", { name: "Remove second.png" }),
      );
      await body().findByRole("img", { name: "first.png" });
      expect(log.uploads).toEqual(["first.png"]);
    });
  });
});

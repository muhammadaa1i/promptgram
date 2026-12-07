import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import type { Attachment } from "@/features/attachments/api/attachment-schema";
import { allowWrites, useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makeAttachment, makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";

const IMAGE = makeAttachment({ id: 5, original_name: "diagram.png" });
const FILE = makeAttachment({
  id: 6,
  kind: "file",
  content_type: "application/pdf",
  original_name: "report.pdf",
  size_bytes: 1234567,
});

// the header keeps an empty live region: look inside the page body only
const body = () => within(screen.getByRole("main"));
const loaded = () => screen.findByRole("heading", { level: 1 });

function servePost(attachments: Attachment[], author = "anna") {
  server.use(
    http.get("/api/v1/posts/1", () =>
      HttpResponse.json(
        makePost({ author: { id: 2, username: author }, attachments }),
      ),
    ),
  );
}

/** The post keeps its attachments until a DELETE succeeds, then loses them. */
function serveDelete(status: number, code = "internal_error") {
  const log = { deletes: 0, deleted: [] as string[] };
  server.use(
    http.get("/api/v1/posts/1", () =>
      HttpResponse.json(
        makePost({
          attachments:
            log.deletes > 0 && (status === 204 || status === 404)
              ? []
              : [IMAGE],
        }),
      ),
    ),
    http.delete("/api/v1/attachments/:id", ({ params }) => {
      log.deletes += 1;
      log.deleted.push(String(params["id"]));
      return status === 204
        ? new HttpResponse(null, { status })
        : HttpResponse.json({ code, message: "x" }, { status });
    }),
  );
  return log;
}

describe("PostPage attachments", () => {
  it("shows no section when there are none", async () => {
    useSession();
    servePost([]);
    renderApp("/posts/1");
    await loaded();
    expect(body().queryByRole("heading", { name: "Attachments" })).toBeNull();
  });

  it("shows an image inline with its name as alt text", async () => {
    useSession();
    servePost([{ ...IMAGE, url: "https://evil.example/x.png" }]);
    renderApp("/posts/1");
    await loaded();
    const img = await body().findByRole("img", { name: "diagram.png" });
    // built from the id: the url of the answer is never followed
    expect(img).toHaveAttribute("src", "/api/v1/media/5");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(body().getByText(/2 KB/)).toBeVisible();
  });

  it("shows another file as a download link with name and size", async () => {
    useSession();
    servePost([FILE]);
    renderApp("/posts/1");
    await loaded();
    const link = await body().findByRole("link", { name: /report\.pdf/ });
    expect(link).toHaveAttribute("href", "/api/v1/media/6");
    expect(link).toHaveAttribute("download", "report.pdf");
    expect(link).toHaveTextContent("report.pdf (1.2 MB)");
  });

  it("keeps the order of the API and never reads a name as HTML", async () => {
    useSession();
    const odd = makeAttachment({
      id: 7,
      kind: "file",
      original_name: "<b>x</b>.txt",
    });
    servePost([FILE, IMAGE, odd]);
    renderApp("/posts/1");
    await loaded();
    const items = await body().findAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("report.pdf");
    expect(items[1]).toHaveTextContent("diagram.png");
    expect(items[2]).toHaveTextContent("<b>x</b>.txt");
    expect(items[2]?.querySelector("b")).toBeNull();
  });

  describe("who may delete", () => {
    it("gives the author one button per attachment", async () => {
      useSession();
      servePost([IMAGE, FILE]);
      renderApp("/posts/1");
      await loaded();
      expect(
        await body().findByRole("button", { name: "Delete diagram.png" }),
      ).toBeVisible();
      expect(
        body().getByRole("button", { name: "Delete report.pdf" }),
      ).toBeVisible();
    });

    it("gives another member none, but still shows the files", async () => {
      useSession();
      servePost([IMAGE, FILE], "boris");
      renderApp("/posts/1");
      await loaded();
      await body().findByRole("img", { name: "diagram.png" });
      expect(
        body().queryByRole("button", { name: /^Delete (d|r)/ }),
      ).toBeNull();
    });
  });

  describe("deleting one", () => {
    async function openDialog() {
      const user = userEvent.setup();
      await loaded();
      await user.click(
        await body().findByRole("button", { name: "Delete diagram.png" }),
      );
      return { user, dialog: await screen.findByRole("dialog") };
    }
    const confirm = (dialog: HTMLElement) =>
      within(dialog).getByRole("button", { name: "Delete" });

    it("asks first, and Cancel sends nothing", async () => {
      useSession();
      const log = serveDelete(204);
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      expect(dialog).toHaveAccessibleName("Delete diagram.png?");
      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(log.deletes).toBe(0);
    });

    it("deletes it and takes it off the page", async () => {
      useSession();
      allowWrites();
      const log = serveDelete(204);
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(confirm(dialog));
      await waitFor(() =>
        expect(body().queryByRole("img", { name: "diagram.png" })).toBeNull(),
      );
      expect(log.deleted).toEqual(["5"]);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("sends one request on a double click", async () => {
      useSession();
      allowWrites();
      const log = serveDelete(204);
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.dblClick(confirm(dialog));
      await waitFor(() =>
        expect(body().queryByRole("img", { name: "diagram.png" })).toBeNull(),
      );
      expect(log.deletes).toBe(1);
    });

    it("treats a 404 (deleted elsewhere) as done, without an error", async () => {
      useSession();
      allowWrites();
      serveDelete(404, "not_found");
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(confirm(dialog));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      await waitFor(() =>
        expect(body().queryByRole("img", { name: "diagram.png" })).toBeNull(),
      );
      expect(screen.queryByText(/could not delete/i)).toBeNull();
    });

    it("explains a 403 in the dialog and keeps the file", async () => {
      useSession();
      allowWrites();
      serveDelete(403, "forbidden");
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(confirm(dialog));
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "You can only delete your own files.",
      );
      expect(confirm(dialog)).toBeEnabled();
      expect(body().getByRole("img", { name: "diagram.png" })).toBeVisible();
    });

    it("shows a retry message on a 500 and works on the next try", async () => {
      useSession();
      allowWrites();
      serveDelete(500);
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(confirm(dialog));
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Could not delete the file. Try again.",
      );
      serveDelete(204);
      await user.click(confirm(dialog));
      await waitFor(() =>
        expect(body().queryByRole("img", { name: "diagram.png" })).toBeNull(),
      );
    });
  });
});

import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { clearCsrfToken, getCsrfToken } from "./csrf";
import { request, requestVoid } from "./client";
import { csrfAnswerSchema } from "./csrf-schema";
import { server } from "@/test/msw-server";
import { z } from "zod";

const userWithCsrfSchema = z.object({
  user: z.object({ username: z.string() }),
  csrf_token: z.string(),
});
const user = { id: 1, username: "anna", email: "a@b.co", created_at: "t" };
const API = "/api/v1";

function csrfHandler(token = "tok-1") {
  let calls = 0;
  const handler = http.get(`${API}/auth/csrf`, () => {
    calls += 1;
    return HttpResponse.json({ csrf_token: token });
  });
  return { handler, calls: () => calls };
}

afterEach(() => clearCsrfToken());

describe("request: reads", () => {
  it("parses the answer with the schema, no CSRF header on GET", async () => {
    let header: string | null = "unset";
    server.use(
      http.get(`${API}/auth/me`, ({ request: req }) => {
        header = req.headers.get("X-CSRF-Token");
        return HttpResponse.json({ user, csrf_token: "t" });
      }),
    );
    const out = await request("GET", "/auth/me", userWithCsrfSchema);
    expect(out.user.username).toBe("anna");
    expect(header).toBeNull();
  });

  it("sends query values and skips undefined ones", async () => {
    let search = "";
    server.use(
      http.get(`${API}/posts`, ({ request: req }) => {
        search = new URL(req.url).search;
        return HttpResponse.json({ items: [] });
      }),
    );
    await request("GET", "/posts", z.object({ items: z.array(z.unknown()) }), {
      query: { cursor: "abc", limit: undefined },
    });
    expect(search).toBe("?cursor=abc");
  });
});

describe("request: writes and CSRF", () => {
  it("fetches the token once, then reuses it", async () => {
    const csrf = csrfHandler();
    const seen: (string | null)[] = [];
    server.use(
      csrf.handler,
      http.post(`${API}/posts`, ({ request: req }) => {
        seen.push(req.headers.get("X-CSRF-Token"));
        return HttpResponse.json({ csrf_token: "x" }, { status: 201 });
      }),
    );
    await request("POST", "/posts", csrfAnswerSchema, { body: {} });
    await request("POST", "/posts", csrfAnswerSchema, { body: {} });
    expect(seen).toEqual(["tok-1", "tok-1"]);
    expect(csrf.calls()).toBe(1);
    expect(getCsrfToken()).toBe("tok-1");
  });

  it("shares one token fetch between parallel writes", async () => {
    const csrf = csrfHandler();
    server.use(
      csrf.handler,
      http.put(`${API}/posts/1/like`, () =>
        HttpResponse.json({ csrf_token: "" }),
      ),
    );
    await Promise.all([
      request("PUT", "/posts/1/like", csrfAnswerSchema),
      request("PUT", "/posts/1/like", csrfAnswerSchema),
    ]);
    expect(csrf.calls()).toBe(1);
  });

  it("sends a plain object as JSON", async () => {
    let type: string | null = null;
    let sent: unknown = null;
    server.use(
      csrfHandler().handler,
      http.post(`${API}/posts`, async ({ request: req }) => {
        type = req.headers.get("Content-Type");
        sent = await req.json();
        return HttpResponse.json({ csrf_token: "" });
      }),
    );
    await request("POST", "/posts", csrfAnswerSchema, { body: { title: "T" } });
    expect(type).toBe("application/json");
    expect(sent).toEqual({ title: "T" });
  });

  it("sends FormData as multipart without a hand-set type", async () => {
    let type: string | null = null;
    server.use(
      csrfHandler().handler,
      http.post(`${API}/posts/1/attachments`, ({ request: req }) => {
        type = req.headers.get("Content-Type");
        return HttpResponse.json({ csrf_token: "" });
      }),
    );
    const form = new FormData();
    form.append("file", new Blob(["x"]), "a.txt");
    await request("POST", "/posts/1/attachments", csrfAnswerSchema, {
      body: form,
    });
    expect(type).toMatch(/^multipart\/form-data; boundary=/);
  });

  it("retries once with a new token after csrf_failed", async () => {
    clearCsrfToken();
    let tokenNo = 0;
    const seen: (string | null)[] = [];
    server.use(
      http.get(`${API}/auth/csrf`, () =>
        HttpResponse.json({ csrf_token: `tok-${++tokenNo}` }),
      ),
      http.delete(`${API}/posts/3`, ({ request: req }) => {
        const sent = req.headers.get("X-CSRF-Token");
        seen.push(sent);
        return sent === "tok-2"
          ? new HttpResponse(null, { status: 204 })
          : HttpResponse.json(
              { code: "csrf_failed", message: "bad token" },
              { status: 403 },
            );
      }),
    );
    await requestVoid("DELETE", "/posts/3");
    expect(seen).toEqual(["tok-1", "tok-2"]);
  });

  it("gives up after the one retry", async () => {
    let deletes = 0;
    server.use(
      csrfHandler().handler,
      http.delete(`${API}/posts/3`, () => {
        deletes += 1;
        return HttpResponse.json(
          { code: "csrf_failed", message: "bad token" },
          { status: 403 },
        );
      }),
    );
    await expect(requestVoid("DELETE", "/posts/3")).rejects.toMatchObject({
      status: 403,
      code: "csrf_failed",
    });
    expect(deletes).toBe(2);
  });

  it("fails the write when the token cannot be fetched", async () => {
    server.use(
      http.get(`${API}/auth/csrf`, () =>
        HttpResponse.json(
          { code: "internal_error", message: "boom" },
          { status: 500 },
        ),
      ),
    );
    await expect(requestVoid("POST", "/posts")).rejects.toMatchObject({
      status: 500,
      code: "internal_error",
    });
  });
});

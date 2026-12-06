import { describe, expect, it } from "vitest";
import { makePost } from "@/test/post-fixtures";
import { createBody, editPatch } from "@/posts/post-patch";

const post = makePost({
  title: "Title",
  prompt: "  keep\n  spaces",
  model: "gpt-4o",
  notes: "n",
});
const same = {
  title: "Title",
  prompt: "  keep\n  spaces",
  model: "gpt-4o",
  notes: "n",
};

describe("editPatch", () => {
  it("is empty when nothing changed", () => {
    expect(editPatch(post, same)).toEqual({});
  });

  it("holds only the fields that changed", () => {
    expect(editPatch(post, { ...same, title: "New" })).toEqual({
      title: "New",
    });
    expect(editPatch(post, { ...same, model: "claude", notes: "m" })).toEqual({
      model: "claude",
      notes: "m",
    });
  });

  it("ignores spaces around title and model, which the API trims", () => {
    expect(
      editPatch(post, { ...same, title: " Title ", model: "gpt-4o " }),
    ).toEqual({});
  });

  it("sees a change of indentation in the prompt", () => {
    const patch = editPatch(post, { ...same, prompt: "keep\n  spaces" });
    expect(patch).toEqual({ prompt: "keep\n  spaces" });
  });

  it("sends an empty string to clear notes", () => {
    expect(editPatch(post, { ...same, notes: "" })).toEqual({ notes: "" });
    expect(editPatch(post, { ...same, notes: "  \n" })).toEqual({ notes: "" });
  });

  it("treats blank notes on a post without notes as no change", () => {
    const bare = makePost({ ...post, notes: null });
    expect(editPatch(bare, { ...same, notes: "" })).toEqual({});
    expect(editPatch(bare, { ...same, notes: "   " })).toEqual({});
  });

  it("sends notes as typed when it has text", () => {
    const bare = makePost({ ...post, notes: null });
    expect(editPatch(bare, { ...same, notes: " hi " })).toEqual({
      notes: " hi ",
    });
  });
});

describe("createBody", () => {
  it("leaves notes out when none were typed", () => {
    const body = createBody({ title: "T", prompt: "P", model: "M", notes: "" });
    expect(body).toEqual({ title: "T", prompt: "P", model: "M" });
    expect("notes" in body).toBe(false);
  });

  it("leaves blank notes out too", () => {
    const body = createBody({
      title: "T",
      prompt: "P",
      model: "M",
      notes: " \n",
    });
    expect("notes" in body).toBe(false);
  });

  it("sends notes as typed", () => {
    const body = createBody({
      title: "T",
      prompt: "P",
      model: "M",
      notes: " n",
    });
    expect(body.notes).toBe(" n");
  });
});

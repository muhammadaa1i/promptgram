import { describe, expect, it } from "vitest";
import { makePost } from "@/test/post-fixtures";
import { createBody, editPatch } from "./post-patch";

const post = makePost({
  title: "Title",
  prompt: "  keep\n  spaces",
  model: "gpt-4o",
  description: "n",
});
const same = {
  title: "Title",
  prompt: "  keep\n  spaces",
  model: "gpt-4o",
  description: "n",
};

describe("editPatch", () => {
  it("is empty when nothing changed", () => {
    expect(editPatch(post, same)).toEqual({});
  });

  it("holds only the fields that changed", () => {
    expect(editPatch(post, { ...same, title: "New" })).toEqual({
      title: "New",
    });
    expect(
      editPatch(post, { ...same, model: "claude", description: "m" }),
    ).toEqual({
      model: "claude",
      description: "m",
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

  it("sends an empty string to clear description", () => {
    expect(editPatch(post, { ...same, description: "" })).toEqual({
      description: "",
    });
    expect(editPatch(post, { ...same, description: "  \n" })).toEqual({
      description: "",
    });
  });

  it("treats blank description on a post without description as no change", () => {
    const bare = makePost({ ...post, description: null });
    expect(editPatch(bare, { ...same, description: "" })).toEqual({});
    expect(editPatch(bare, { ...same, description: "   " })).toEqual({});
  });

  it("sends description as typed when it has text", () => {
    const bare = makePost({ ...post, description: null });
    expect(editPatch(bare, { ...same, description: " hi " })).toEqual({
      description: " hi ",
    });
  });
});

describe("editPatch model", () => {
  it("sends an empty string to clear the model", () => {
    expect(editPatch(post, { ...same, model: "" })).toEqual({ model: "" });
  });

  it("treats a blank model on a post without one as no change", () => {
    const bare = makePost({ ...post, model: null });
    expect(editPatch(bare, { ...same, model: " " })).toEqual({});
  });
});

describe("createBody", () => {
  it("leaves a blank model out", () => {
    const body = createBody({ ...same, model: " " });
    expect("model" in body).toBe(false);
  });

  it("leaves description out when none were typed", () => {
    const body = createBody({
      title: "T",
      prompt: "P",
      model: "M",
      description: "",
    });
    expect(body).toEqual({ title: "T", prompt: "P", model: "M" });
    expect("description" in body).toBe(false);
  });

  it("leaves blank description out too", () => {
    const body = createBody({
      title: "T",
      prompt: "P",
      model: "M",
      description: " \n",
    });
    expect("description" in body).toBe(false);
  });

  it("sends description as typed", () => {
    const body = createBody({
      title: "T",
      prompt: "P",
      model: "M",
      description: " n",
    });
    expect(body.description).toBe(" n");
  });
});

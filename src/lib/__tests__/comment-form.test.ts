import { describe, expect, it } from "vitest";
import { COMMENT_LIMITS, readCommentDraft, validateComment } from "../comment-form";

const valid = { name: "  Ada Lovelace ", email: " ada@example.com ", body: "  Great post!  " };

describe("validateComment", () => {
  it("accepts a valid comment and trims every field", () => {
    expect(validateComment(valid)).toEqual({
      ok: true,
      data: { name: "Ada Lovelace", email: "ada@example.com", body: "Great post!" },
    });
  });

  it("reports one message per invalid field", () => {
    const result = validateComment({ name: "A", email: "not-an-email", body: " " });
    expect(result).toEqual({
      ok: false,
      fieldErrors: {
        name: "Name must be at least 2 characters.",
        email: "Enter a valid email address.",
        body: "Comment must be at least 3 characters.",
      },
    });
  });

  it("enforces the maximum comment length", () => {
    const result = validateComment({ ...valid, body: "x".repeat(COMMENT_LIMITS.body.max + 1) });
    expect(result.ok).toBe(false);
  });

  it("rejects payloads that are not objects", () => {
    expect(validateComment(null).ok).toBe(false);
    expect(validateComment("comment").ok).toBe(false);
  });
});

describe("readCommentDraft", () => {
  it("reads text fields and ignores files and missing values", () => {
    const formData = new FormData();
    formData.set("name", "Ada");
    formData.set("email", new File(["x"], "x.txt"));
    expect(readCommentDraft(formData)).toEqual({ name: "Ada", email: "", body: "" });
  });
});

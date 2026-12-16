import { describe, expect, it } from "vitest";
import { pluralize, toExcerpt, toSentenceCase } from "../text";

describe("toExcerpt", () => {
  it("keeps short text and collapses line breaks", () => {
    expect(toExcerpt("quia et\nsuscipit  recusandae", 50)).toBe("quia et suscipit recusandae");
  });

  it("cuts on a word boundary and adds an ellipsis", () => {
    expect(toExcerpt("alpha beta gamma delta", 12)).toBe("alpha beta…");
  });

  it("drops trailing punctuation before the ellipsis", () => {
    expect(toExcerpt("alpha, beta gamma", 7)).toBe("alpha…");
  });

  it("hard-cuts a single word longer than the limit", () => {
    expect(toExcerpt("abcdefghijkl", 5)).toBe("abcde…");
  });

  it("never returns more than the limit plus the ellipsis", () => {
    const text = "lorem ipsum dolor sit amet ".repeat(20);
    expect(toExcerpt(text, 110).length).toBeLessThanOrEqual(111);
  });
});

describe("toSentenceCase", () => {
  it("capitalizes the first letter only", () => {
    expect(toSentenceCase("sunt aut facere")).toBe("Sunt aut facere");
    expect(toSentenceCase("")).toBe("");
  });
});

describe("pluralize", () => {
  it("picks the right form", () => {
    expect(pluralize(0, "comment")).toBe("0 comments");
    expect(pluralize(1, "comment")).toBe("1 comment");
    expect(pluralize(5, "comment")).toBe("5 comments");
  });
});

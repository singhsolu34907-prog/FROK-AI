import { describe, expect, it } from "vitest";
import { sanitizeOutput } from "../src/lib/sanitize";
import { variantsForMode } from "../src/lib/ai";

describe("sanitizeOutput", () => {
  it("strips control characters but keeps newlines", () => {
    expect(sanitizeOutput("a\x00b\x07c\nd")).toBe("abc\nd");
  });

  it("caps length", () => {
    expect(sanitizeOutput("x".repeat(30000)).length).toBe(20000);
  });

  it("handles non-strings", () => {
    expect(sanitizeOutput(undefined as unknown as string)).toBe("");
  });
});

describe("variantsForMode", () => {
  it("maps modes to their three variants", () => {
    expect(variantsForMode("rewrite", [])).toEqual(["professional", "friendly", "concise"]);
    expect(variantsForMode("improve", [])).toEqual(["grammar", "clarity", "structure"]);
    expect(variantsForMode("creative", [])).toEqual(["bold", "persuasive", "storytelling"]);
    expect(variantsForMode("reply", [])).toEqual(["accept", "decline", "clarify"]);
    expect(variantsForMode("tone", [])).toEqual(["confident", "polite", "diplomatic"]);
    expect(variantsForMode("custom", [])).toEqual(["professional", "friendly", "concise"]);
  });
});

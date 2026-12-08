import { describe, it, expect } from "vitest";
import { askQuestionSchema } from "@/lib/validations/conversation";

describe("askQuestionSchema", () => {
  it("accepts a 1 character question", () => {
    const result = askQuestionSchema.safeParse({ assignmentId: "a1", content: "x" });
    expect(result.success).toBe(true);
  });

  it("accepts a 2000 character question", () => {
    const result = askQuestionSchema.safeParse({
      assignmentId: "a1",
      content: "a".repeat(2000),
    });
    expect(result.success).toBe(true);
  });

  it("rejects an empty question with the empty message", () => {
    const result = askQuestionSchema.safeParse({ assignmentId: "a1", content: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Question can't be empty.");
  });

  it("rejects a whitespace-only question with the empty message", () => {
    const result = askQuestionSchema.safeParse({ assignmentId: "a1", content: "   \n\t " });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Question can't be empty.");
  });

  it("rejects a 2001 character question with the too-long message", () => {
    const result = askQuestionSchema.safeParse({
      assignmentId: "a1",
      content: "a".repeat(2001),
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "Question must be 2000 characters or less."
    );
  });

  it("trims content", () => {
    const result = askQuestionSchema.safeParse({
      assignmentId: "a1",
      content: "  How do I mute the low E?  ",
    });
    expect(result.success).toBe(true);
    expect(result.data?.content).toBe("How do I mute the low E?");
  });

  it("rejects an empty assignment id", () => {
    const result = askQuestionSchema.safeParse({ assignmentId: "", content: "Hi" });
    expect(result.success).toBe(false);
  });
});

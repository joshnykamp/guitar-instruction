import { describe, it, expect } from "vitest";
import { extractYouTubeVideoId } from "@/lib/validations/lesson";

// LESS-03: extractYouTubeVideoId handles both YouTube URL formats (D-01)
describe("extractYouTubeVideoId", () => {
  it("extracts video ID from youtu.be short URL", () => {
    expect(extractYouTubeVideoId("https://youtu.be/abc12345678")).toBe("abc12345678");
  });

  it("extracts video ID from youtube.com/watch?v= URL", () => {
    expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=abc12345678")).toBe("abc12345678");
  });

  it("returns null for non-YouTube URL", () => {
    expect(extractYouTubeVideoId("https://example.com")).toBeNull();
  });

  it("returns null for non-URL string", () => {
    expect(extractYouTubeVideoId("not a url")).toBeNull();
  });

  it("extracts ID with mixed-case characters and underscores", () => {
    expect(extractYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("extracts ID from youtube.com URL with additional query params", () => {
    expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=abc12345678&t=30")).toBe("abc12345678");
  });
});

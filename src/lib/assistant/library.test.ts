import { expect, it } from "vitest";
import { indexText, retrieve } from "./library";

it("ranks matching passages and preserves their source location", () => {
  const doc = indexText("brief.md", "Bridge\n\nBridge maintenance schedule");
  const hits = retrieve([doc], "BRIDGE schedule");
  expect(hits.map(hit => hit.index)).toEqual([1, 0]);
  expect(hits[0].name).toBe("brief.md");
  expect(retrieve([doc], "rail")).toEqual([]);
});

it("rejects empty documents and bounds long passages", () => {
  expect(() => indexText("empty.txt", "  ")).toThrow();
  expect(indexText("large.txt", "a".repeat(801)).passages.map(s => s.length)).toEqual([800, 1]);
});

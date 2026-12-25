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

it("locates a specific record across competing sources and canonical Unicode spellings", () => {
  const logs = indexText("deploy.jsonl", '{"site":"Delhi","status":"ready"}\r\n{"site":"Café","status":"delayed"}');
  const memo = indexText("memo.md", "Café status\n\nDelayed delivery");
  const [best] = retrieve([memo, logs], "Cafe\u0301 delayed");
  expect(best).toMatchObject({id: logs.id, name: "deploy.jsonl", index: 1, passage: logs.passages[1]});
  expect(retrieve([memo], "Delhi")).toEqual([]);
  expect(() => indexText("invalid.ndjson", '{}\n{')).toThrow("valid JSON");
});

it("keeps searchable words near the passage boundary and limits repeated results", () => {
  const doc = indexText("notes.txt", "a ".repeat(398) + "maintenance schedule");
  expect(retrieve([doc], "maintenance")[0].passage).toBe("maintenance schedule");
  expect(retrieve([indexText("many.txt", "report\n\n".repeat(12))], "report")).toHaveLength(8);
});

import { afterEach, expect, it, vi } from "vitest";
import { processDirectives } from "./directives";
import { loadTasks } from "./tasks";
afterEach(() => localStorage.clear());

it("requires approval before saving a model-proposed task", () => {
  const proposal = 'Ready<!--enma:task title="Review" notes="Read draft"-->';
  const reject = vi.fn(() => false);
  expect(processDirectives(proposal, reject)).toEqual({cleaned:"Ready",applied:[]});
  expect(reject.mock.calls[0]).toEqual([expect.stringContaining("Read draft")]);
  expect(loadTasks()).toEqual([]);
  processDirectives(proposal, () => true);
  expect(loadTasks()[0].title).toBe("Review");
});

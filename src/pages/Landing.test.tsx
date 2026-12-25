import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Landing from "./Landing";
import { loadTasks } from "@/lib/assistant/tasks";

vi.mock("@/components/EnmaOrb", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function openDashboard() {
  render(<MemoryRouter><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/chat" element={<h1>Chat</h1>} />
  </Routes></MemoryRouter>);
}

it("shares added and completed tasks with the assistant task store", () => {
  openDashboard();
  fireEvent.change(screen.getByLabelText("Task title"), { target: { value: "Review notes" } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Review notes" }));
  expect(loadTasks()[0]).toMatchObject({ title: "Review notes", done: true });
});

it("selects an existing conversation before navigating to chat", () => {
  localStorage.setItem("enma_conversations", JSON.stringify([
    { id: "a", title: "Research notes", updated_at: "2026-02-01" },
    { id: "b", title: "Yesterday", updated_at: "2026-01-31" },
  ]));
  openDashboard();
  fireEvent.click(screen.getByRole("button", { name: "Yesterday" }));
  expect(screen.getByRole("heading", { name: "Chat" })).toBeTruthy();
  expect(localStorage.getItem("enma_current_conversation_id")).toBe("b");
});

import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useAccountTasks } from "../../mobile/shared/useAccountTasks";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const task = {id:"item",revision:1,payload:{title:"prepare",done:false}};
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status});

async function setup() {
  const fetch = vi.fn().mockResolvedValueOnce(reply({access_token:"session"})).mockResolvedValueOnce(reply([task]));
  vi.stubGlobal("fetch", fetch);
  const newId = vi.fn(() => "stable");
  const { result } = renderHook(() => useAccountTasks("https://example.invalid","public",newId));
  await act(async () => { await result.current.signIn("me","password"); });
  return { result, fetch, newId };
}

it("reuses the insert key after an ambiguous failure and reconciles the server list", async () => {
  const { result, fetch, newId } = await setup();
  fetch.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(reply([])).mockResolvedValueOnce(reply([task]));
  await act(async () => { expect(await result.current.add("prepare")).toBe(false); });
  await act(async () => { expect(await result.current.add("prepare")).toBe(true); });
  expect(newId).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[2][1].body).toBe(fetch.mock.calls[3][1].body);
  expect(fetch.mock.calls[3][1].headers.Prefer).toContain("ignore-duplicates");
  expect(result.current.tasks).toEqual([task]);
});

it("refreshes a conflicting deletion without replaying it", async () => {
  const { result, fetch } = await setup();
  fetch.mockResolvedValueOnce(reply([])).mockResolvedValueOnce(reply([]));
  await act(async () => { await result.current.remove(task); });
  expect(JSON.parse(fetch.mock.calls[2][1].body)).toEqual({deleted:true});
  expect(fetch.mock.calls[2][0].searchParams.get("revision")).toBe("eq.1");
  expect(result.current.error).toContain("Another device");
  expect(result.current.tasks).toEqual([]);
  expect(fetch).toHaveBeenCalledTimes(4);
});

it("imports only approved fields and clears session data on poll expiry", async () => {
  vi.useFakeTimers();
  const { result, fetch } = await setup();
  const local = {id:"abc",title:"title",done:true,notes:"private"};
  fetch.mockResolvedValueOnce(reply([])).mockResolvedValueOnce(reply([task])).mockResolvedValueOnce(reply({},401));
  await act(async () => { await result.current.importTasks([local]); });
  expect(JSON.parse(fetch.mock.calls[2][1].body)).toEqual([{kind:"task",id:"abc",payload:{title:"title",done:true}}]);
  await act(async () => { await vi.advanceTimersByTimeAsync(30000); });
  expect(result.current.signedIn).toBe(false);
  expect(result.current.tasks).toEqual([]);
  await act(async () => { await vi.advanceTimersByTimeAsync(30000); });
  expect(fetch).toHaveBeenCalledTimes(5);
});

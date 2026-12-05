import { afterEach, expect, it, vi } from "vitest";
import { accountApi } from "../../mobile/shared/account";
const api = accountApi("https://example.invalid", "public-key");
afterEach(() => vi.unstubAllGlobals());

it("authenticates writes and uses the previously observed revision", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("[]"));
  vi.stubGlobal("fetch", fetch);
  await expect(api.toggle("session", {id:"a",revision:3,payload:{title:"Review",done:false}})).rejects.toThrow("Another device");
  const [url, options] = fetch.mock.calls[0];
  expect(url.searchParams.get("revision")).toBe("eq.3");
  expect(options.headers.Authorization).toBe("Bearer session");
  expect(JSON.parse(options.body)).toEqual({payload:{title:"Review",done:true}});
});

it("requires HTTPS on remote account servers", () => {
  expect(() => accountApi("http://example.invalid","public-key")).toThrow("HTTPS");
});

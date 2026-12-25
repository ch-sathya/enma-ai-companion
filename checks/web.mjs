import assert from "node:assert/strict";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:8080/");
async function get(path, type, cache) {
  const url = new URL(path, base);
  assert.equal(url.origin, base.origin);
  const response = await fetch(url, {redirect:"error", signal:AbortSignal.timeout(10000)});
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("content-type") ?? "", type);
  assert.match(response.headers.get("cache-control") ?? "", cache);
  const body = await response.text();
  assert(body.length > 0);
  return body;
}
const html = await get("./", /text\/html/, /no-cache/);
assert.match(html, /id="root"/);
for (const [extension, type] of [["js", /javascript/], ["css", /text\/css/]]) {
  const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(s => s.endsWith("." + extension));
  assert(assets.length, "Missing " + extension);
  for (const path of assets) await get(path, type, /immutable/);
}
const missing = await fetch(new URL("assets/missing-01234567.js", base), {signal:AbortSignal.timeout(10000)});
assert.equal(missing.status, 404);
console.log("Web entry, assets, cache headers and missing asset passed.");

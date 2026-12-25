// Node 24+. Use dedicated test accounts only. Leaves a tombstone in account A.
import assert from "node:assert/strict";
import { accountApi, RevisionConflict } from "../mobile/shared/account.ts";

const env = process.env;
assert.equal(env.ENMA_TEST_TARGET, "staging", "Set ENMA_TEST_TARGET=staging for a disposable project");
const api = accountApi(env.ENMA_TEST_URL, env.ENMA_TEST_PUBLIC_KEY);
async function login(user) {
  const email = env["ENMA_TEST_EMAIL_" + user];
  const password = env["ENMA_TEST_PASSWORD_" + user];
  assert(email && password, "Missing test credentials for " + user);
  return api.signIn(email, password);
}
const a = await login("A");
const b = await login("B");
const second = await login("A");
const id = crypto.randomUUID();
const find = async token => (await api.list(token)).find(row => row.id === id);
try {
  await api.add(a, id, "ENMA sync check");
  const original = await find(second);
  assert(original && original.revision === 1);
  assert.equal(await find(b), undefined);
  await assert.rejects(api.toggle(b, original), RevisionConflict);
  await api.toggle(second, original);
  await assert.rejects(api.remove(a, original), RevisionConflict);
  await api.add(a, id, "duplicate");
  const latest = await find(a);
  assert(latest && latest.revision === 2 && latest.payload.done && latest.payload.title === "ENMA sync check");
  await api.remove(a, latest);
  await api.add(second, id, "retry");
  assert.equal(await find(second), undefined);
  console.log("Two sessions, owner isolation, conflict and tombstone retry passed.");
} finally {
  const leftover = await find(a);
  if (leftover) await api.remove(a, leftover);
}

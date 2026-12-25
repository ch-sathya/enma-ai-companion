export interface AccountTask {
  id: string;
  revision: number;
  payload: { title: string; done: boolean };
}

export class RevisionConflict extends Error {}
export class SessionExpired extends Error {}

export function accountApi(url: string, key: string) {
  if (!url || !key) throw new Error("Configure the Supabase URL and publishable key first.");
  const base = new URL(url);
  if (base.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(base.hostname)) throw new Error("Use HTTPS for your account server.");

  async function request(path: string, method: string, token?: string, body?: unknown) {
    const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    if (method === "PATCH") headers.Prefer = "return=representation";
    if (method === "POST" && path.startsWith("/rest")) headers.Prefer = "resolution=ignore-duplicates,return=representation";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const result = await fetch(new URL(path, base), { method, headers, signal: controller.signal, body: body === undefined ? undefined : JSON.stringify(body) });
      if (!result.ok) {
        if (result.status === 401) throw new SessionExpired("Sign in again to access your account.");
        throw new Error("Account request failed (" + result.status + ").");
      }
      return await result.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  const records = "/rest/v1/workspace_records";
  async function change(token: string, task: AccountTask, body: object) {
    const path = records + "?kind=eq.task&deleted=eq.false&id=eq." + encodeURIComponent(task.id) + "&revision=eq." + task.revision;
    const rows = await request(path, "PATCH", token, body);
    if (!rows.length) throw new RevisionConflict("Another device changed or deleted this task. Review the latest list.");
  }

  return {
    async signIn(email: string, password: string): Promise<string> {
      const session = await request("/auth/v1/token?grant_type=password", "POST", undefined, { email, password });
      if (!session.access_token) throw new Error("Sign-in failed.");
      return session.access_token;
    },
    list(token: string): Promise<AccountTask[]> {
      return request("/rest/v1/workspace_records?kind=eq.task&deleted=eq.false&select=id,revision,payload&order=id", "GET", token);
    },
    add(token: string, id: string, title: string) {
      return request(records, "POST", token, { kind: "task", id, payload: { title: title.trim(), done: false } });
    },
    importTasks(token: string, tasks: Array<Pick<AccountTask, "id" | "payload">>) {
      return request(records, "POST", token, tasks.map(({id, payload}) => ({ kind: "task", id, payload })));
    },
    toggle(token: string, task: AccountTask) {
      return change(token, task, { payload: { ...task.payload, done: !task.payload.done } });
    },
    remove(token: string, task: AccountTask) {
      return change(token, task, { deleted: true });
    },
  };
}

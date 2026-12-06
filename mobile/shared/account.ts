export interface AccountTask {
  id: string;
  revision: number;
  payload: { title: string; done: boolean };
}

export function accountApi(url: string, key: string) {
  if (!url || !key) throw new Error("Configure the Supabase URL and publishable key first.");
  const base = new URL(url);
  if (base.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(base.hostname)) throw new Error("Use HTTPS for your account server.");

  async function request(path: string, method: string, token?: string, body?: unknown) {
    const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    if (method === "PATCH" || path.startsWith("/rest") && method === "POST") headers.Prefer = "return=representation";
    const result = await fetch(new URL(path, base), { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!result.ok) {
      if (result.status === 401) throw new Error("Sign in again to access your account.");
      throw new Error("Account request failed (" + result.status + ").");
    }
    return result.json();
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
      return request("/rest/v1/workspace_records", "POST", token, { kind: "task", id, payload: { title: title.trim(), done: false } });
    },
    async toggle(token: string, task: AccountTask) {
      const rows = await request("/rest/v1/workspace_records?kind=eq.task&id=eq." + encodeURIComponent(task.id) + "&revision=eq." + task.revision, "PATCH", token, { payload: { ...task.payload, done: !task.payload.done } });
      if (!rows.length) throw new Error("Another device updated this task. Refresh and try again.");
    },
  };
}

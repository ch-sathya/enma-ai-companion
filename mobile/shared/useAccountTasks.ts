import { useRef, useState } from "react";
import { accountApi, type AccountTask } from "./account";

export function useAccountTasks(url: string, key: string, newId: () => string) {
  const [token, setToken] = useState("");
  const [tasks, setTasks] = useState<AccountTask[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);

  async function run(action: () => Promise<void>) {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Account unavailable.");
      return false;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  const api = () => accountApi(url, key);
  const refresh = async () => setTasks(await api().list(token));
  return {
    signedIn: Boolean(token), tasks, busy, error,
    signIn: (email: string, password: string) => run(async () => {
      const session = await api().signIn(email.trim(), password);
      setToken(session);
      setTasks(await api().list(session));
    }),
    signOut: () => { setToken(""); setTasks([]); setError(""); },
    refresh: () => run(refresh),
    add: (title: string) => run(async () => {
      if (!title.trim()) throw new Error("Enter a task title.");
      const rows = await api().add(token, newId(), title);
      setTasks(previous => [...previous, ...rows]);
    }),
    toggle: (task: AccountTask) => run(async () => { await api().toggle(token, task); await refresh(); }),
  };
}

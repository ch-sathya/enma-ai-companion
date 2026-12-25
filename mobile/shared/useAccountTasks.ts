import { useEffect, useRef, useState } from "react";
import { accountApi, RevisionConflict, SessionExpired, type AccountTask } from "./account";

export function useAccountTasks(url: string, key: string, newId: () => string) {
  const [token, setToken] = useState("");
  const [tasks, setTasks] = useState<AccountTask[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const pending = useRef<{ title: string; id: string } | null>(null);

  function signOut() {
    pending.current = null;
    setToken("");
    setTasks([]);
    setError("");
  }

  async function run(action: () => Promise<void>, background = false) {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    if (!background) setError("");
    try {
      await action();
      return true;
    } catch (cause) {
      if (cause instanceof SessionExpired) signOut();
      setError(cause instanceof Error ? cause.message : "Account unavailable.");
      return false;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => {
      void run(async () => setTasks(await accountApi(url, key).list(token)), true);
    }, 30000);
    return () => clearInterval(timer);
  }, [token, url, key]);

  const api = () => accountApi(url, key);
  const refresh = async () => setTasks(await api().list(token));
  const update = (operation: () => Promise<unknown>) => run(async () => {
    try {
      await operation();
    } catch (cause) {
      if (cause instanceof RevisionConflict) await refresh();
      throw cause;
    }
    await refresh();
  });

  return {
    signedIn: Boolean(token), tasks, busy, error, signOut,
    signIn: (email: string, password: string) => run(async () => {
      const session = await api().signIn(email.trim(), password);
      const initial = await api().list(session);
      setToken(session);
      setTasks(initial);
    }),
    refresh: () => run(refresh),
    add: (input: string) => run(async () => {
      const title = input.trim();
      if (!title) throw new Error("Enter a task title.");
      // Keep the same primary key if the server committed but the response was lost.
      if (pending.current?.title !== title) pending.current = { title, id: newId() };
      await api().add(token, pending.current.id, title);
      await refresh();
      pending.current = null;
    }),
    importTasks: (items: Array<{id: string; title: string; done: boolean}>) => update(async () => {
      if (!items.length) throw new Error("No local tasks to copy.");
      await api().importTasks(token, items.map(({id, title, done}) => ({id, payload: {title, done}})));
    }),
    toggle: (task: AccountTask) => update(() => api().toggle(token, task)),
    remove: (task: AccountTask) => update(() => api().remove(token, task)),
  };
}

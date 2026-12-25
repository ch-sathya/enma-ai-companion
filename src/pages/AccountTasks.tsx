import { loadTasks } from "@/lib/assistant/tasks";
import { WorkspaceNav } from "@/components/WorkspaceNav";
import { useEffect, useState } from "react";
import { useAccountTasks } from "../../mobile/shared/useAccountTasks";

export default function AccountTasks() {
  const account = useAccountTasks(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, () => crypto.randomUUID());
  const configured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [title, setTitle] = useState("");
  useEffect(() => {
    if (!account.signedIn) setTitle("");
  }, [account.signedIn]);
  const input = "rounded-xl border border-white/20 bg-neutral-900 p-3";
  return <main className="atelier-home"><div className="atelier-layout">
    <WorkspaceNav />
    <div className="edition-columns">
      <header className="edition-heading"><h1>Account <em>tasks.</em></h1><p>Manage tasks shared across your signed-in devices.</p></header>
      <div className="edition-work space-y-5">
      {account.error && <p role="alert">{account.error}</p>}
      {!configured ? <section className="space-y-3">
        <p>Account sync needs a Supabase connection. Device-local tasks are available in the command center.</p>
        <a className="underline" href="https://github.com/ch-sathya/enma-ai-companion/blob/feature/command-center/IMPLEMENTATION.md#account-tasks-on-web-and-native-mobile">Account setup instructions</a>
      </section> : account.signedIn ? <>
        <form className="flex gap-3" onSubmit={async e => { e.preventDefault(); if (await account.add(title)) setTitle(""); }}>
          <input className={input} disabled={account.busy} aria-label="Task title" value={title} onChange={e => setTitle(e.target.value)} />
          <button disabled={account.busy || !title.trim()}>Add task</button>
        </form>
        <button disabled={account.busy} onClick={() => {
          const items = loadTasks();
          if (window.confirm("Copy " + items.length + " local task titles and completion states to " + email + "? Existing account records and deletions will be preserved.")) {
            void account.importTasks(items);
          }
        }}>Copy local tasks to account</button>
        <ul>{account.tasks.map(task => <li key={task.id}><label className="flex gap-3 py-2">
          <input type="checkbox" checked={task.payload.done} disabled={account.busy} onChange={() => account.toggle(task)} />{task.payload.title}
        </label>
          <button disabled={account.busy} aria-label={"Delete " + task.payload.title} onClick={() => {
            if (window.confirm("Delete this account task on all devices?")) void account.remove(task);
          }}>Delete</button>
        </li>)}</ul>
        <div className="flex gap-6"><button disabled={account.busy} onClick={account.refresh}>Refresh</button><button disabled={account.busy} onClick={account.signOut}>Sign out</button></div>
      </> : <form className="grid gap-4" onSubmit={async e => { e.preventDefault(); await account.signIn(email,password); setPassword(""); }}>
        <input disabled={account.busy} required className={input} aria-label="Email" type="email" autoComplete="username" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        <input disabled={account.busy} required className={input} aria-label="Password" type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
        <button disabled={account.busy}>Sign in</button>
      </form>}
      </div>
    </div></div>
  </main>;
}

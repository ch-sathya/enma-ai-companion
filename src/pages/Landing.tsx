import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import EnmaOrb from "@/components/EnmaOrb";
import { useTasks } from "@/hooks/useTasks";
import { loadFromStorage, saveCurrentConversationId } from "@/hooks/useLocalConversations";

const panel = "rounded-3xl border border-white/15 bg-white/[0.045] p-6 backdrop-blur-xl";

export default function Landing() {
  const navigate = useNavigate();
  const { tasks, addTask, toggleTask } = useTasks();
  const [title, setTitle] = useState("");
  const [history, setHistory] = useState(loadFromStorage);
  useEffect(() => {
    const refresh = () => setHistory(loadFromStorage());
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  const recent = [...history].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 5);

  return (
    <main className="min-h-screen bg-neutral-950 px-5 py-10 text-neutral-100 sm:px-10">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="flex items-center justify-between border-b border-white/15 pb-5">
          <span className="text-sm font-semibold tracking-[0.3em]">ENMA</span>
          <Link to="/account-tasks" className="text-sm underline">Account tasks</Link>
          <Link to="/library" className="text-sm underline">Document library</Link>
        </header>
        <section className={panel + " flex flex-wrap-reverse items-center justify-between gap-5"}>
          <div>
            <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">Command center</h1>
            <Link to="/chat" className="mt-6 inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-medium text-black">
              Open chat <ArrowUpRight size={16} />
            </Link>
          </div>
          <div aria-hidden="true" className="relative h-32 w-32 grayscale sm:h-48 sm:w-48"><EnmaOrb className="absolute inset-0" /></div>
        </section>
        <div className="grid gap-5 md:grid-cols-2">
          <section className={panel}>
            <h2 className="mb-4 text-xl">Recent conversations</h2>
            {recent.length === 0 && <p className="text-sm text-neutral-400">Your chats will appear here.</p>}
            {recent.map(chat => (
              <button key={chat.id} className="flex w-full items-center justify-between gap-3 border-t border-white/10 py-3 text-left hover:text-white" onClick={() => {
                saveCurrentConversationId(chat.id);
                navigate("/chat");
              }}>
                <span className="truncate">{chat.title}</span><ArrowUpRight size={16} />
              </button>
            ))}
          </section>
          <section className={panel}>
            <h2 className="mb-4 text-xl">Tasks</h2>
            <form className="mb-4 flex gap-2" onSubmit={event => {
              event.preventDefault();
              if (!title.trim()) return;
              addTask(title.trim());
              setTitle("");
            }}>
              <input aria-label="Task title" placeholder="Add a task" value={title} onChange={event => setTitle(event.target.value)} className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/30 px-3 py-2" />
              <button aria-label="Add task" disabled={!title.trim()} className="rounded-xl bg-white px-3 text-black disabled:opacity-40"><Plus size={18} /></button>
            </form>
            {tasks.length === 0 && <p className="text-sm text-neutral-400">No tasks yet.</p>}
            {tasks.map(task => (
              <label key={task.id} className="flex cursor-pointer items-baseline gap-3 border-t border-white/10 py-3">
                <input type="checkbox" checked={task.done} onChange={() => toggleTask(task.id)} />
                <span className={task.done ? "break-words text-neutral-400 line-through" : "break-words"}>{task.title}</span>
              </label>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}

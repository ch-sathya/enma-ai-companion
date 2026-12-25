import { WorkspaceNav } from "@/components/WorkspaceNav";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { indexText, listDocuments, removeDocument, retrieve, saveDocument, type LibraryDocument } from "@/lib/assistant/library";

export default function Library() {
  const [documents, setDocuments] = useState<LibraryDocument[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { listDocuments().then(setDocuments).catch(() => setError("Unable to open this device’s library.")); }, []);
  const hits = useMemo(() => retrieve(documents, query), [documents, query]);

  async function change(operation: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await operation();
      setDocuments(await listDocuments());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Library operation failed.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="atelier-home"><div className="atelier-layout">
    <WorkspaceNav />
    <div className="edition-columns">
      <header className="edition-heading"><h1>Document <em>library.</em></h1><p>Search passages in text, Markdown and JSON Lines files saved on this device.</p></header>
      <div className="edition-work space-y-5">
      <label className="block">Import a document (up to 1 MiB)
        <input className="mt-2 block w-full" type="file" accept=".txt,.md,.markdown,.jsonl,.ndjson" disabled={busy} onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void change(async () => {
            if (!/\.(txt|md|markdown|jsonl|ndjson)$/i.test(file.name) || file.size > 1048576) throw new Error("Choose a text, Markdown or JSON Lines file up to 1 MiB.");
            await saveDocument(indexText(file.name, await file.text()));
          });
        }} />
      </label>
      {error && <p role="alert">{error}</p>}
      <ul>{documents.map(doc => <li key={doc.id} className="flex items-center justify-between gap-4 border-t border-white/15 py-3">
        <span>{doc.name}</span><button disabled={busy} aria-label={'Remove ' + doc.name} onClick={() => void change(() => removeDocument(doc.id))}>Remove</button>
      </li>)}</ul>
      <input aria-label="Search passages" placeholder="Search passages" value={query} onChange={event => setQuery(event.target.value)} className="w-full rounded-xl border border-white/20 bg-neutral-900 p-3" />
      {query.trim() && !hits.length && <p>No matching passages.</p>}
      {hits.map(hit => <article key={hit.id + hit.index} className="space-y-2 rounded-xl border border-white/15 p-4">
        <h2 className="font-medium">{hit.name} · Passage {hit.index + 1}</h2>
        <p className="whitespace-pre-wrap break-words text-neutral-300">{hit.passage}</p>
        <Link className="underline" to="/chat" state={{ draft: 'Explain this passage from ' + hit.name + ' (passage ' + (hit.index + 1) + '):\n\n' + hit.passage }}>Discuss in chat</Link>
      </article>)}
      </div>
    </div></div>
  </main>;
}

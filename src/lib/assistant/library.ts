export interface LibraryDocument {
  id: string;
  name: string;
  passages: string[];
}

export function indexText(name: string, text: string): LibraryDocument {
  const normalized = text.replace(/\r\n?/g, "\n").trim();
  const jsonLines = /\.(jsonl|ndjson)$/i.test(name);
  const paragraphs = normalized.split(jsonLines ? /\n/ : /\n\s*\n/);
  const passages: string[] = [];
  for (const paragraph of paragraphs) {
    const value = paragraph.trim();
    if (!value) continue;
    if (jsonLines) {
      try { JSON.parse(value); }
      catch { throw new Error("Each non-empty line must be valid JSON."); }
    }
    // Prefer a word boundary without splitting Unicode code points.
    const chars = Array.from(value);
    for (let start = 0; start < chars.length;) {
      let end = Math.min(start + 800, chars.length);
      if (end < chars.length) {
        let boundary = end;
        while (boundary > start + 400 && !/\s/u.test(chars[boundary])) boundary--;
        if (boundary > start + 400) end = boundary;
      }
      const passage = chars.slice(start, end).join("").trim();
      if (passage) passages.push(passage);
      start = end;
    }
  }
  if (!passages.length) throw new Error("The document contains no text.");
  return { id: crypto.randomUUID(), name, passages };
}

const terms = (text: string) => new Set(text.normalize("NFC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []);

export function retrieve(documents: LibraryDocument[], query: string) {
  const keywords = terms(query);
  return documents.flatMap(doc => doc.passages.map((passage, index) => {
    const tokens = terms(passage);
    const score = [...keywords].filter(term => tokens.has(term)).length;
    return { id: doc.id, name: doc.name, index, passage, score };
  })).filter(hit => hit.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
}

async function transaction<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("enma-library", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("documents", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("documents", mode);
      const request = operation(tx.objectStore("documents"));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error ?? new Error("The library could not be updated."));
    });
  } finally {
    db.close();
  }
}

export const listDocuments = (): Promise<LibraryDocument[]> => transaction("readonly", store => store.getAll());
export const saveDocument = (doc: LibraryDocument) => transaction("readwrite", store => store.put(doc));
export const removeDocument = (id: string) => transaction("readwrite", store => store.delete(id));

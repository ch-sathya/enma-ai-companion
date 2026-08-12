// Shared SSE line-by-line parser for OpenAI-style streaming

export async function parseSSEStream(
  response: Response,
  onLine: (jsonStr: string) => boolean | void,
  signal?: AbortSignal
): Promise<void> {
  if (!response.body) throw new Error("No response body");

  // Use TextDecoderStream to get a text stream and read larger chunks.
  // This reduces per-chunk decode overhead and improves throughput.
  const textStream = response.body.pipeThrough(new TextDecoderStream());
  const reader = textStream.getReader();
  let buffer = "";

  try {
    while (true) {
      if (signal?.aborted) {
        reader.cancel().catch(() => {});
        return;
      }

      let done: boolean;
      let chunk: string | undefined;
      try {
        ({ done, value: chunk } = await reader.read());
      } catch (readErr) {
        if ((readErr as Error)?.name === "AbortError" || signal?.aborted) {
          reader.cancel().catch(() => {});
          return;
        }
        throw readErr;
      }

      if (done) break;
      if (!chunk) continue;

      buffer += chunk;

      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        let line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);
        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":" ) || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;
        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") return;
        try {
          if (onLine(jsonStr) === true) return;
        } catch {
          // Ignore malformed chunks
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

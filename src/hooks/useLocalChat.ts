import { useState, useCallback, useRef } from "react";
import { streamMockResponse } from "@/utils/mockChat";
import { AttachedFile } from "@/components/FileAttachment";
import { useProviders } from "@/hooks/useProviders";
import type { ChatMessage, ContentPart } from "@/lib/providers";
import { handleSlash } from "@/lib/assistant/slashCommands";
import { processDirectives } from "@/lib/assistant/directives";
import { buildSystemPrompt } from "@/lib/assistant/contextBuilder";
import { loadProfile } from "@/lib/assistant/profile";
import { loadMemories } from "@/lib/assistant/memory";
import { loadTasks } from "@/lib/assistant/tasks";
import { toast } from "sonner";

interface Attachment {
  url: string;
  type: string;
  name: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachments?: Attachment[];
}

interface ChatSettings {
  model: string;
  temperature: number;
  topP: number;
  maxTokens: number;
  systemPrompt: string;
}

interface LocalChatOptions {
  onAddMessage?: (
    conversationId: string,
    role: "user" | "assistant",
    content: string,
    attachments?: Attachment[]
  ) => { id: string };
  onUpdateMessage?: (conversationId: string, messageId: string, content: string) => void;
  onGetMessages?: (conversationId: string) => Message[];
  onRequestProviderSetup?: () => void;
}

const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;

// How long to wait for the first token before showing a timeout error
const FIRST_TOKEN_TIMEOUT_MS = 30_000; // 30s — generous for slow local models

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const buildContent = (
  text: string,
  atts: Attachment[],
  supportsImages = false,
  isRecent = false
): string | ContentPart[] => {
  if (atts.length === 0 || !supportsImages || !isRecent) return text;
  const parts: ContentPart[] = [];
  if (text) parts.push({ type: "text", text });
  for (const a of atts) {
    if (a.type === "image") {
      parts.push({ type: "image_url", image_url: { url: a.url } });
    }
  }
  return parts.length > 0 ? parts : text;
};

const classifyError = (error: unknown, providerName: string, isOllama: boolean): string => {
  const name = (error as Error)?.name ?? "";
  const msg = (error as Error)?.message ?? "";

  // User deliberately stopped — no error message needed
  if (name === "AbortError" && msg === "user-stop") return "";

  // Timeout we explicitly threw
  if (msg === "first-token-timeout") {
    if (isOllama) {
      return [
        "**Ollama did not respond in time**",
        "",
        "The model may still be loading. Try:",
        "1. Wait 10–20 seconds and resend",
        "2. Run `ollama pull <model>` to ensure the model is downloaded",
        "3. Confirm Ollama is running with `ollama serve`",
      ].join("\n");
    }
    return `**${providerName} did not respond in time**\n\nThe model may be overloaded. Wait a moment and try again.`;
  }

  // Any other AbortError (browser-level / signal cancellation) — treat as user stop silently
  if (name === "AbortError") return "";

  // Network / connection failures
  if (
    msg.includes("Failed to fetch") ||
    msg.includes("NetworkError") ||
    msg.includes("ECONNREFUSED") ||
    msg.includes("ERR_CONNECTION_REFUSED") ||
    msg.includes("net::ERR")
  ) {
    if (isOllama) {
      return [
        "**Cannot reach Ollama**",
        "",
        "Make sure Ollama is running on your machine:",
        "```",
        "ollama serve",
        "```",
        "Then check the base URL in Provider Settings (default: `http://localhost:11434/v1`).",
      ].join("\n");
    }
    return `**Network error connecting to ${providerName}**\n\nCheck your internet connection and try again.`;
  }

  // HTTP 401 / 403 — auth
  if (msg.includes("401") || msg.includes("403") || msg.toLowerCase().includes("unauthorized")) {
    return `**Invalid API key for ${providerName}**\n\nOpen Provider Settings and check your API key.`;
  }

  // HTTP 404 — model not found
  if (
    msg.includes("404") ||
    msg.toLowerCase().includes("not found") ||
    msg.toLowerCase().includes("model not found")
  ) {
    return `**Model not found on ${providerName}**\n\nThe model name may be wrong. Open Model & Prompt settings and verify the model name.`;
  }

  // HTTP 429 — rate limit
  if (msg.includes("429") || msg.toLowerCase().includes("rate limit")) {
    return `**Rate limit hit on ${providerName}**\n\nYou've sent too many requests. Wait a moment and try again.`;
  }

  // HTTP 5xx — server errors
  if (/5\d\d/.test(msg)) {
    return `**${providerName} server error**\n\nThe provider is having issues. Try again in a few moments.`;
  }

  // Generic fallback
  return `**Error from ${providerName}**\n\n${msg || "An unknown error occurred."}\n\nCheck your provider settings and try again.`;
};

const fireEvents = () => {
  window.dispatchEvent(new Event("enma:tasks-change"));
  window.dispatchEvent(new Event("enma:memories-change"));
  window.dispatchEvent(new Event("enma:notes-change"));
};

export const useLocalChat = (
  conversationId: string | null,
  settings: ChatSettings,
  options: LocalChatOptions = {}
) => {
  const { onAddMessage, onGetMessages, onRequestProviderSetup } = options;
  const { activeProvider, activeSettings, isReady } = useProviders();

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Use a ref for the abort controller so it is never stale in async code.
  // We do NOT include it in useCallback deps — it's always current via the ref.
  const abortControllerRef = useRef<AbortController | null>(null);

  // Keep a stable ref to messages so sendMessage doesn't need messages in its dep array.
  // This prevents useCallback from creating a new function every time a delta arrives,
  // which was the root cause of the "signal aborted without reason" bug —
  // the old callback would be GC'd mid-stream while holding the AbortController.
  const messagesRef = useRef<Message[]>(messages);
  messagesRef.current = messages;

  const loadMessages = useCallback(
    (convId: string) => {
      if (onGetMessages) setMessages(onGetMessages(convId));
    },
    [onGetMessages]
  );

  const clearMessages = useCallback(() => setMessages([]), []);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      // Tag this as a deliberate user stop so classifyError silences it
      const ctrl = abortControllerRef.current;
      abortControllerRef.current = null;
      ctrl.abort("user-stop");
    }
    setIsLoading(false);
  }, []);

  const sendMessage = useCallback(
    async (content: string, convId: string, attachments?: AttachedFile[]) => {
      if (!content.trim() && (!attachments || attachments.length === 0)) return;
      if (abortControllerRef.current) return; // already streaming

      // ── Slash-command short-circuit ──────────────────────────────────────
      const slash = content.trim().startsWith("/")
        ? handleSlash(content)
        : ({ handled: false } as ReturnType<typeof handleSlash>);
      if (slash.handled && slash.reply) {
        const userMsg: Message = { id: crypto.randomUUID(), role: "user", content };
        const replyMsg: Message = { id: crypto.randomUUID(), role: "assistant", content: slash.reply };
        setMessages((prev) => [...prev, userMsg, replyMsg]);
        onAddMessage?.(convId, "user", content);
        onAddMessage?.(convId, "assistant", slash.reply);
        return;
      }
      const effectiveContent = slash.rewritten || content;

      setIsLoading(true);

      // ── Process file attachments ─────────────────────────────────────────
      const processed: Attachment[] = [];
      if (attachments) {
        for (const att of attachments) {
          if (att.file.size > MAX_ATTACHMENT_BYTES) {
            toast.warning(`${att.file.name} is too large (>4 MB) and was skipped.`);
            continue;
          }
          try {
            processed.push({
              url: await fileToDataUrl(att.file),
              type: att.type,
              name: att.file.name,
            });
          } catch (e) {
            console.error("Attachment read failed", e);
          }
        }
      }

      // ── Add user message to state ────────────────────────────────────────
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: effectiveContent,
        attachments: processed,
      };
      setMessages((prev) => [...prev, userMsg]);
      onAddMessage?.(convId, "user", effectiveContent, processed);

      // ── Create a fresh AbortController for this request ──────────────────
      const ctrl = new AbortController();
      abortControllerRef.current = ctrl;

      const assistantMsgId = crypto.randomUUID();
      setMessages((prev) => [...prev, { id: assistantMsgId, role: "assistant", content: "" }]);

      let assistantContent = "";
      let firstTokenReceived = false;

      // Timer ref is local to this invocation — never touches abortControllerRef
      let firstTokenTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
        firstTokenTimer = null;
        if (!firstTokenReceived && !ctrl.signal.aborted) {
          ctrl.abort(new Error("first-token-timeout"));
        }
      }, FIRST_TOKEN_TIMEOUT_MS);

      const clearTimer = () => {
        if (firstTokenTimer !== null) {
          clearTimeout(firstTokenTimer);
          firstTokenTimer = null;
        }
      };

      const onDelta = (delta: string) => {
        if (!firstTokenReceived) {
          firstTokenReceived = true;
          clearTimer();
        }
        assistantContent += delta;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, content: assistantContent } : m
          )
        );
      };

      const isOllama = activeProvider?.id === "ollama";
      const providerName = activeProvider?.name ?? "the model";

      try {
        if (isReady && activeProvider && activeSettings) {
          const supportsImages =
            activeProvider.supportsImages &&
            !settings.model.toLowerCase().includes("llama") &&
            !settings.model.toLowerCase().includes("qwen") &&
            !isOllama;

          const maxHistory = isOllama ? 4 : 8;
          // Use the ref so we read the latest messages without stale closure
          const snapshot = messagesRef.current;
          const allWithUser = [...snapshot, userMsg];
          const historySlice = allWithUser.slice(-maxHistory);
          const lastIdx = historySlice.length - 1;

          const history: ChatMessage[] = historySlice.map((m, i) => ({
            role: m.role,
            content: buildContent(
              m.content,
              m.attachments ?? [],
              supportsImages,
              i === lastIdx
            ),
          }));

          if (processed.length > 0 && !supportsImages) {
            toast.warning("This model does not support image input — text only.");
          }

          const finalSystemPrompt = buildSystemPrompt({
            basePersonaPrompt: settings.systemPrompt,
            profile: loadProfile(),
            memories: loadMemories(),
            tasks: loadTasks(),
          });

          await activeProvider.streamChat({
            apiKey: activeSettings.apiKey,
            baseUrl: activeSettings.baseUrl,
            model: settings.model,
            messages: history,
            systemPrompt: finalSystemPrompt,
            temperature: settings.temperature,
            topP: settings.topP,
            maxTokens: settings.maxTokens,
            signal: ctrl.signal,
            onDelta,
          });

          // After stream ends: if we never got a token AND we aborted, that was our timeout
          if (!firstTokenReceived && ctrl.signal.aborted) {
            const reason = ctrl.signal.reason;
            const reasonMsg = reason instanceof Error ? reason.message : String(reason ?? "");
            throw new Error(reasonMsg || "first-token-timeout");
          }
        } else {
          await streamMockResponse(onDelta, () => undefined, ctrl.signal);
          onRequestProviderSetup?.();
        }
      } catch (err: unknown) {
        clearTimer();

        const errName = (err as Error)?.name ?? "";
        const errMsg = (err as Error)?.message ?? "";

        // Check if this was a user-initiated stop — be silent
        const isUserStop =
          errMsg === "user-stop" ||
          (errName === "AbortError" && (ctrl.signal.reason === "user-stop" || firstTokenReceived));

        if (!isUserStop) {
          const displayMsg = classifyError(err, providerName, isOllama);
          if (displayMsg) {
            assistantContent = displayMsg;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: displayMsg } : m
              )
            );
          }
        }
      } finally {
        clearTimer();

        // Only null the ref if it still points to our controller
        // (stopGeneration may have already nulled it)
        if (abortControllerRef.current === ctrl) {
          abortControllerRef.current = null;
        }

        // Process directives in the response
        if (assistantContent) {
          try {
            const { cleaned, applied } = processDirectives(assistantContent);
            if (cleaned !== assistantContent) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: cleaned } : m
                )
              );
              assistantContent = cleaned;
            }
            if (applied.length) {
              for (const a of applied) {
                const verb =
                  a.kind === "remember" ? "Remembered" :
                  a.kind === "task" ? "Task added" : "Note saved";
                toast.success(`${verb}: ${a.label}`);
              }
              fireEvents();
            }
          } catch {
            // directive parsing is non-critical
          }
          onAddMessage?.(convId, "assistant", assistantContent);
        }

        setIsLoading(false);
      }
    },
    // Deliberately minimal deps — messages is accessed via messagesRef to avoid stale closures
    // that were causing the "signal aborted without reason" bug.
    [
      onAddMessage,
      isReady,
      activeProvider,
      activeSettings,
      settings.systemPrompt,
      settings.model,
      settings.temperature,
      settings.topP,
      settings.maxTokens,
      onRequestProviderSetup,
    ]
  );

  return { messages, isLoading, sendMessage, stopGeneration, loadMessages, clearMessages };
};

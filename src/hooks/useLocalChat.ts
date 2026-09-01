import { useState, useCallback, useRef } from "react";
<<<<<<< HEAD

import { streamMockResponse } from "@/utils/mockChat";
import { AttachedFile } from "@/components/FileAttachment";
import { useProviders } from "@/hooks/useProviders";

import type {
  ChatMessage,
  ContentPart,
} from "@/lib/providers";

=======
import { streamMockResponse } from "@/utils/mockChat";
import { AttachedFile } from "@/components/FileAttachment";
import { useProviders } from "@/hooks/useProviders";
import type { ChatMessage, ContentPart } from "@/lib/providers";
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
import { handleSlash } from "@/lib/assistant/slashCommands";
import { processDirectives } from "@/lib/assistant/directives";
import { buildSystemPrompt } from "@/lib/assistant/contextBuilder";
import { loadProfile } from "@/lib/assistant/profile";
import { loadMemories } from "@/lib/assistant/memory";
import { loadTasks } from "@/lib/assistant/tasks";
<<<<<<< HEAD

=======
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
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
<<<<<<< HEAD

  onUpdateMessage?: (
    conversationId: string,
    messageId: string,
    content: string
  ) => void;

  onGetMessages?: (
    conversationId: string
  ) => Message[];

=======
  onUpdateMessage?: (conversationId: string, messageId: string, content: string) => void;
  onGetMessages?: (conversationId: string) => Message[];
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  onRequestProviderSetup?: () => void;
}

const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;

<<<<<<< HEAD
const FIRST_TOKEN_TIMEOUT_MS = 30_000;

const fileToDataUrl = (
  file: File
): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () =>
      resolve(reader.result as string);

    reader.onerror = () =>
      reject(reader.error);

=======
// How long to wait for the first token before showing a timeout error
const FIRST_TOKEN_TIMEOUT_MS = 30_000; // 30s — generous for slow local models

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    reader.readAsDataURL(file);
  });

const buildContent = (
  text: string,
<<<<<<< HEAD
  attachments: Attachment[],
  supportsImages: boolean,
  isRecent: boolean
): string | ContentPart[] => {
  if (
    attachments.length === 0 ||
    !supportsImages ||
    !isRecent
  ) {
    return text;
  }

  const parts: ContentPart[] = [];

  if (text) {
    parts.push({
      type: "text",
      text,
    });
  }

  for (const attachment of attachments) {
    if (attachment.type === "image") {
      parts.push({
        type: "image_url",
        image_url: {
          url: attachment.url,
        },
      });
    }
  }

  return parts.length > 0 ? parts : text;
};

const classifyError = (
  error: unknown,
  providerName: string,
  isOllama: boolean
): string => {
  const name =
    (error as Error)?.name ?? "";

  const message =
    (error as Error)?.message ?? "";

  if (
    name === "AbortError" &&
    message === "user-stop"
  ) {
    return "";
  }

  if (message === "first-token-timeout") {
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    if (isOllama) {
      return [
        "**Ollama did not respond in time**",
        "",
<<<<<<< HEAD
        "The model may still be loading.",
        "",
        "Try:",
        "1. Wait a few seconds and resend",
        "2. Run `ollama pull <model>`",
        "3. Confirm Ollama is running with `ollama serve`",
      ].join("\n");
    }

    return [
      `**${providerName} did not respond in time**`,
      "",
      "The model may be overloaded. Wait a moment and try again.",
    ].join("\n");
  }

  if (name === "AbortError") {
    return "";
  }

  if (
    message.includes("Failed to fetch") ||
    message.includes("NetworkError") ||
    message.includes("ECONNREFUSED") ||
    message.includes("ERR_CONNECTION_REFUSED") ||
    message.includes("net::ERR")
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  ) {
    if (isOllama) {
      return [
        "**Cannot reach Ollama**",
        "",
<<<<<<< HEAD
        "Make sure Ollama is running:",
        "",
        "```",
        "ollama serve",
        "```",
        "",
        "Then check the Base URL in Provider Settings.",
      ].join("\n");
    }

    return [
      `**Network error connecting to ${providerName}**`,
      "",
      "Check your internet connection and try again.",
    ].join("\n");
  }

  if (
    message.includes("401") ||
    message.includes("403") ||
    message.toLowerCase().includes("unauthorized") ||
    message.toLowerCase().includes("invalid api key")
  ) {
    return [
      `**Invalid API key for ${providerName}**`,
      "",
      "Open Provider Settings and verify your API key.",
    ].join("\n");
  }

  if (
    message.includes("404") ||
    message.toLowerCase().includes("model not found")
  ) {
    return [
      `**Model not found on ${providerName}**`,
      "",
      "Check the model name in Provider Settings.",
    ].join("\n");
  }

  if (
    message.includes("429") ||
    message.toLowerCase().includes("rate limit")
  ) {
    return [
      `**Rate limit reached on ${providerName}**`,
      "",
      "Wait a moment and try again.",
    ].join("\n");
  }

  if (/5\d\d/.test(message)) {
    return [
      `**${providerName} server error**`,
      "",
      "The provider may be having temporary issues.",
    ].join("\n");
  }

  return [
    `**Error from ${providerName}**`,
    "",
    message || "An unknown error occurred.",
  ].join("\n");
};

const fireEvents = () => {
  window.dispatchEvent(
    new Event("enma:tasks-change")
  );

  window.dispatchEvent(
    new Event("enma:memories-change")
  );

  window.dispatchEvent(
    new Event("enma:notes-change")
  );
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
};

export const useLocalChat = (
  conversationId: string | null,
  settings: ChatSettings,
  options: LocalChatOptions = {}
) => {
<<<<<<< HEAD
  const {
    onAddMessage,
    onGetMessages,
    onRequestProviderSetup,
  } = options;

  const {
    activeProvider,
    activeSettings,
    isReady,
  } = useProviders();

  const [messages, setMessages] = useState<
    Message[]
  >([]);

  const [isLoading, setIsLoading] =
    useState(false);

  const abortControllerRef =
    useRef<AbortController | null>(null);

  const messagesRef =
    useRef<Message[]>(messages);

=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  messagesRef.current = messages;

  const loadMessages = useCallback(
    (convId: string) => {
<<<<<<< HEAD
      if (onGetMessages) {
        setMessages(onGetMessages(convId));
      }
=======
      if (onGetMessages) setMessages(onGetMessages(convId));
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    },
    [onGetMessages]
  );

<<<<<<< HEAD
  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const stopGeneration = useCallback(() => {
    const controller =
      abortControllerRef.current;

    if (!controller) return;

    abortControllerRef.current = null;

    controller.abort("user-stop");

=======
  const clearMessages = useCallback(() => setMessages([]), []);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      // Tag this as a deliberate user stop so classifyError silences it
      const ctrl = abortControllerRef.current;
      abortControllerRef.current = null;
      ctrl.abort("user-stop");
    }
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    setIsLoading(false);
  }, []);

  const sendMessage = useCallback(
<<<<<<< HEAD
    async (
      content: string,
      convId: string,
      attachments?: AttachedFile[]
    ) => {
      if (
        !content.trim() &&
        (!attachments ||
          attachments.length === 0)
      ) {
        return;
      }

      if (abortControllerRef.current) {
        return;
      }

      const slash =
        content.trim().startsWith("/")
          ? handleSlash(content)
          : ({
              handled: false,
            } as ReturnType<
              typeof handleSlash
            >);

      if (slash.handled && slash.reply) {
        const userMsg: Message = {
          id: crypto.randomUUID(),
          role: "user",
          content,
        };

        const replyMsg: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: slash.reply,
        };

        setMessages((previous) => [
          ...previous,
          userMsg,
          replyMsg,
        ]);

        onAddMessage?.(
          convId,
          "user",
          content
        );

        onAddMessage?.(
          convId,
          "assistant",
          slash.reply
        );

        return;
      }

      const effectiveContent =
        slash.rewritten || content;

      setIsLoading(true);

      const processed: Attachment[] = [];

      if (attachments) {
        for (const attachment of attachments) {
          if (
            attachment.file.size >
            MAX_ATTACHMENT_BYTES
          ) {
            toast.warning(
              `${attachment.file.name} is too large. Maximum size is 4 MB.`
            );

            continue;
          }

          try {
            const url =
              await fileToDataUrl(
                attachment.file
              );

            processed.push({
              url,
              type: attachment.type,
              name: attachment.file.name,
            });
          } catch (error) {
            console.error(
              "Attachment read failed:",
              error
            );

            toast.error(
              `Could not read ${attachment.file.name}`
            );
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
          }
        }
      }

<<<<<<< HEAD
=======
      // ── Add user message to state ────────────────────────────────────────
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: effectiveContent,
<<<<<<< HEAD
        attachments:
          processed.length > 0
            ? processed
            : undefined,
      };

      setMessages((previous) => [
        ...previous,
        userMsg,
      ]);

      onAddMessage?.(
        convId,
        "user",
        effectiveContent,
        processed
      );

      const controller =
        new AbortController();

      abortControllerRef.current =
        controller;

      const assistantMsgId =
        crypto.randomUUID();

      setMessages((previous) => [
        ...previous,
        {
          id: assistantMsgId,
          role: "assistant",
          content: "",
        },
      ]);

      let assistantContent = "";

      let firstTokenReceived = false;

      let firstTokenTimer:
        | ReturnType<typeof setTimeout>
        | null = setTimeout(() => {
        firstTokenTimer = null;

        if (
          !firstTokenReceived &&
          !controller.signal.aborted
        ) {
          controller.abort(
            new Error(
              "first-token-timeout"
            )
          );
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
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
<<<<<<< HEAD

        assistantContent += delta;

        setMessages((previous) =>
          previous.map((message) =>
            message.id ===
            assistantMsgId
              ? {
                  ...message,
                  content:
                    assistantContent,
                }
              : message
=======
        assistantContent += delta;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, content: assistantContent } : m
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
          )
        );
      };

<<<<<<< HEAD
      const isOllama =
        activeProvider?.id === "ollama";

      const providerName =
        activeProvider?.name ||
        "the model";

      try {
        if (
          isReady &&
          activeProvider &&
          activeSettings
        ) {
          /*
           * IMPORTANT:
           *
           * Use activeSettings.model.
           *
           * Previously this used settings.model,
           * which could cause the chat to use an old
           * model even after saving a new provider model.
           */
          const providerModel =
            activeSettings.model;

          const supportsImages =
            Boolean(
              activeProvider.supportsImages
            ) &&
            !providerModel
              .toLowerCase()
              .includes("llama") &&
            !providerModel
              .toLowerCase()
              .includes("qwen") &&
            !isOllama;

          const maxHistory =
            isOllama ? 4 : 8;

          const snapshot =
            messagesRef.current;

          const allWithUser = [
            ...snapshot,
            userMsg,
          ];

          const historySlice =
            allWithUser.slice(
              -maxHistory
            );

          const lastIndex =
            historySlice.length - 1;

          const history: ChatMessage[] =
            historySlice.map(
              (message, index) => ({
                role: message.role,
                content: buildContent(
                  message.content,
                  message.attachments ||
                    [],
                  supportsImages,
                  index === lastIndex
                ),
              })
            );

          if (
            processed.length > 0 &&
            !supportsImages
          ) {
            toast.warning(
              "This model does not support image input. The text will still be sent."
            );
          }

          const finalSystemPrompt =
            buildSystemPrompt({
              basePersonaPrompt:
                settings.systemPrompt,
              profile: loadProfile(),
              memories: loadMemories(),
              tasks: loadTasks(),
            });

          await activeProvider.streamChat({
            apiKey:
              activeSettings.apiKey,

            baseUrl:
              activeSettings.baseUrl,

            /*
             * FIX:
             * use the saved provider model.
             */
            model: providerModel,

            messages: history,

            systemPrompt:
              finalSystemPrompt,

            temperature:
              settings.temperature,

            topP:
              settings.topP,

            maxTokens:
              settings.maxTokens,

            signal:
              controller.signal,

            onDelta,
          });

          if (
            !firstTokenReceived &&
            controller.signal.aborted
          ) {
            const reason =
              controller.signal.reason;

            const reasonMessage =
              reason instanceof Error
                ? reason.message
                : String(reason || "");

            throw new Error(
              reasonMessage ||
                "first-token-timeout"
            );
          }
        } else {
          /*
           * No provider configured.
           *
           * Don't silently pretend this is an AI
           * response.
           */
          await streamMockResponse(
            onDelta,
            () => undefined,
            controller.signal
          );

          onRequestProviderSetup?.();
        }
      } catch (error: unknown) {
        clearTimer();

        const errorName =
          (error as Error)?.name || "";

        const errorMessage =
          (error as Error)?.message || "";

        const userStopped =
          errorMessage === "user-stop" ||
          (
            errorName === "AbortError" &&
            (
              controller.signal.reason ===
                "user-stop" ||
              firstTokenReceived
            )
          );

        if (!userStopped) {
          const displayMessage =
            classifyError(
              error,
              providerName,
              isOllama
            );

          if (displayMessage) {
            assistantContent =
              displayMessage;

            setMessages((previous) =>
              previous.map((message) =>
                message.id ===
                assistantMsgId
                  ? {
                      ...message,
                      content:
                        displayMessage,
                    }
                  : message
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
              )
            );
          }
        }
      } finally {
        clearTimer();

<<<<<<< HEAD
        if (
          abortControllerRef.current ===
          controller
        ) {
          abortControllerRef.current =
            null;
        }

        if (assistantContent) {
          try {
            const {
              cleaned,
              applied,
            } = processDirectives(
              assistantContent
            );

            if (
              cleaned !== assistantContent
            ) {
              setMessages((previous) =>
                previous.map(
                  (message) =>
                    message.id ===
                    assistantMsgId
                      ? {
                          ...message,
                          content:
                            cleaned,
                        }
                      : message
                )
              );

              assistantContent =
                cleaned;
            }

            if (applied.length) {
              for (const item of applied) {
                const verb =
                  item.kind === "remember"
                    ? "Remembered"
                    : item.kind === "task"
                    ? "Task added"
                    : "Note saved";

                toast.success(
                  `${verb}: ${item.label}`
                );
              }

              fireEvents();
            }
          } catch {
            // Directive processing is optional.
          }

          onAddMessage?.(
            convId,
            "assistant",
            assistantContent
          );
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
        }

        setIsLoading(false);
      }
    },
<<<<<<< HEAD
=======
    // Deliberately minimal deps — messages is accessed via messagesRef to avoid stale closures
    // that were causing the "signal aborted without reason" bug.
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    [
      onAddMessage,
      isReady,
      activeProvider,
      activeSettings,
      settings.systemPrompt,
<<<<<<< HEAD
=======
      settings.model,
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
      settings.temperature,
      settings.topP,
      settings.maxTokens,
      onRequestProviderSetup,
    ]
  );

<<<<<<< HEAD
  return {
    messages,
    isLoading,
    sendMessage,
    stopGeneration,
    loadMessages,
    clearMessages,
  };
};
=======
  return { messages, isLoading, sendMessage, stopGeneration, loadMessages, clearMessages };
};
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295

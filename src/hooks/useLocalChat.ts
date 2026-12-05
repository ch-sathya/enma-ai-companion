import { useState, useCallback, useRef } from "react";

import { streamMockResponse } from "@/utils/mockChat";
import { AttachedFile } from "@/components/FileAttachment";
import { useProviders } from "@/hooks/useProviders";

import type {
  ChatMessage,
  ContentPart,
} from "@/lib/providers";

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

  onUpdateMessage?: (
    conversationId: string,
    messageId: string,
    content: string
  ) => void;

  onGetMessages?: (
    conversationId: string
  ) => Message[];

  onRequestProviderSetup?: () => void;
}

const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;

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

    reader.readAsDataURL(file);
  });

const buildContent = (
  text: string,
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
    if (isOllama) {
      return [
        "**Ollama did not respond in time**",
        "",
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
  ) {
    if (isOllama) {
      return [
        "**Cannot reach Ollama**",
        "",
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
};

export const useLocalChat = (
  conversationId: string | null,
  settings: ChatSettings,
  options: LocalChatOptions = {}
) => {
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

  messagesRef.current = messages;

  const loadMessages = useCallback(
    (convId: string) => {
      if (onGetMessages) {
        setMessages(onGetMessages(convId));
      }
    },
    [onGetMessages]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const stopGeneration = useCallback(() => {
    const controller =
      abortControllerRef.current;

    if (!controller) return;

    abortControllerRef.current = null;

    controller.abort("user-stop");

    setIsLoading(false);
  }, []);

  const sendMessage = useCallback(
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
          }
        }
      }

      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: effectiveContent,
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
          )
        );
      };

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
              )
            );
          }
        }
      } finally {
        clearTimer();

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
              assistantContent,
              description => !controller.signal.aborted && window.confirm(description)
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
        }

        setIsLoading(false);
      }
    },
    [
      onAddMessage,
      isReady,
      activeProvider,
      activeSettings,
      settings.systemPrompt,
      settings.temperature,
      settings.topP,
      settings.maxTokens,
      onRequestProviderSetup,
    ]
  );

  return {
    messages,
    isLoading,
    sendMessage,
    stopGeneration,
    loadMessages,
    clearMessages,
  };
};

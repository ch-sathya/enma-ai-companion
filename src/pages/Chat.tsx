import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { ModelPopup } from "@/components/ModelPopup";
import { PersonaPopup } from "@/components/PersonaPopup";
import { ConversationSidebar } from "@/components/ConversationSidebar";
import { SettingsPopup } from "@/components/SettingsPopup";
import { ProviderSettings } from "@/components/ProviderSettings";
import { EnmaLogo } from "@/components/EnmaLogo";
import { SparkleEffect } from "@/components/SparkleEffect";

import { useLocalChat } from "@/hooks/useLocalChat";
import { useLocalConversations } from "@/hooks/useLocalConversations";
import { useSwipeGesture } from "@/hooks/useSwipeGesture";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useVoice } from "@/hooks/useVoice";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { useProviders } from "@/hooks/useProviders";
import { getPersonaById, Persona } from "@/data/personas";
<<<<<<< HEAD

import {
  Settings,
  Sparkles,
  KeyRound,
  RefreshCw,
  ChevronDown,
} from "lucide-react";

=======
import { Settings, Sparkles, KeyRound } from "lucide-react";
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
import { MessageSkeleton } from "@/components/MessageSkeleton";
import { AttachedFile } from "@/components/FileAttachment";
import { TasksPanel } from "@/components/assistant/TasksPanel";
import { NotesPanel } from "@/components/assistant/NotesPanel";
import { MemoryPanel } from "@/components/assistant/MemoryPanel";
<<<<<<< HEAD
import { DailyBriefing } from "@/components/assistant/DailyBriefing";
=======

>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
import { VoiceOrb, useMicLevel } from "@/components/VoiceOrb";
import { VoiceWaveform } from "@/components/VoiceWaveform";

interface ChatSettings {
  model: string;
  personaId: string;
  temperature: number;
  topP: number;
  maxTokens: number;
  customPrompt: string;
}

<<<<<<< HEAD
interface OllamaModel {
  name: string;
  modified_at?: string;
  size?: number;
  digest?: string;
}

interface OllamaTagsResponse {
  models?: OllamaModel[];
}

const SETTINGS_KEY = "enma-chat-settings";

const OLLAMA_URL = "http://localhost:11434";

=======
const SETTINGS_KEY = "enma-chat-settings";

>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
const DEFAULT_SETTINGS: ChatSettings = {
  model: "qwen:latest",
  personaId: "assistant",
  temperature: 0.7,
  topP: 0.9,
  maxTokens: 1024,
  customPrompt: "",
};

const loadSettings = (): ChatSettings => {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
<<<<<<< HEAD

    if (stored) {
      const parsed = JSON.parse(stored) as Partial<ChatSettings>;

      const model =
        parsed.model === "default" || !parsed.model
          ? DEFAULT_SETTINGS.model
          : parsed.model;

      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        model,
      };
    }
  } catch {
    // Ignore invalid localStorage data
  }

=======
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<ChatSettings>;
      const model = parsed.model === "default" || !parsed.model ? DEFAULT_SETTINGS.model : parsed.model;
      return { ...DEFAULT_SETTINGS, ...parsed, model };
    }
  } catch {
    // ignore
  }
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  return DEFAULT_SETTINGS;
};

const saveSettingsToStorage = (settings: ChatSettings) => {
  try {
<<<<<<< HEAD
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify(settings)
    );
  } catch {
    // Ignore storage errors
=======
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  }
};

interface VoiceHudProps {
  listening: boolean;
  speaking: boolean;
  interimTranscript?: string;
  onStop?: () => void;
}

<<<<<<< HEAD
const VoiceHud = ({
  listening,
  speaking,
  interimTranscript = "",
  onStop,
}: VoiceHudProps) => {
  const active = listening || speaking;
  const level = useMicLevel(listening);

  const displayLevel = speaking
    ? 0.4 + Math.abs(Math.sin(Date.now() / 220)) * 0.35
    : level;

=======
const VoiceHud = ({ listening, speaking, interimTranscript = "", onStop }: VoiceHudProps) => {
  const active = listening || speaking;
  const level = useMicLevel(listening);
  // Smoothly animate the speaking level using a sine wave when no mic data
  const displayLevel = speaking ? 0.4 + Math.abs(Math.sin(Date.now() / 220)) * 0.35 : level;
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  const hasText = interimTranscript.trim().length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.96 }}
<<<<<<< HEAD
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 28,
      }}
      className="pointer-events-none fixed bottom-[5.75rem] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-3 w-full max-w-md px-4"
    >
      <AnimatePresence>
        {hasText && (
          <motion.div
            initial={{
              opacity: 0,
              y: 6,
              scale: 0.97,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: 4,
              scale: 0.97,
            }}
=======
      transition={{ type: "spring", stiffness: 300, damping: 28 }}
      // Centered horizontally, sits just above the chat input (bottom-[5.5rem])
      className="pointer-events-none fixed bottom-[5.75rem] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-3 w-full max-w-md px-4"
    >
      {/* ── Live transcript pill ─────────────────────────────────────── */}
      <AnimatePresence>
        {hasText && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
            transition={{ duration: 0.18 }}
            className="w-full"
          >
            <div className="mx-auto max-w-sm rounded-2xl border border-white/10 bg-black/60 backdrop-blur-xl px-4 py-2.5 shadow-2xl">
              <p className="text-sm text-foreground/90 text-center leading-relaxed">
                {interimTranscript}
<<<<<<< HEAD

                {listening && (
                  <motion.span
                    className="inline-block w-0.5 h-4 bg-white/60 ml-0.5 align-middle rounded-full"
                    animate={{
                      opacity: [1, 0],
                    }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      repeatType: "reverse",
                    }}
=======
                {/* Blinking cursor while listening */}
                {listening && (
                  <motion.span
                    className="inline-block w-0.5 h-4 bg-white/60 ml-0.5 align-middle rounded-full"
                    animate={{ opacity: [1, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, repeatType: "reverse" }}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                  />
                )}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

<<<<<<< HEAD
      <div className="flex items-center gap-4">
=======
      {/* ── Orb + label row ──────────────────────────────────────────── */}
      <div className="flex items-center gap-4">
        {/* Glow backdrop */}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
        <div className="relative">
          <div
            className={`absolute inset-0 rounded-full blur-2xl transition-opacity duration-500 ${
              speaking
                ? "bg-[hsl(var(--enma-gold)/0.25)] opacity-100"
                : "bg-[hsl(var(--enma-purple)/0.25)] opacity-100"
            }`}
          />
<<<<<<< HEAD

=======
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
          <VoiceOrb
            className="relative h-20 w-20"
            active={active}
            speaking={speaking}
            level={displayLevel}
          />
        </div>

<<<<<<< HEAD
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <motion.span
              className={`w-1.5 h-1.5 rounded-full ${
                speaking
                  ? "bg-[hsl(var(--enma-gold))]"
                  : "bg-[hsl(var(--enma-purple))]"
              }`}
              animate={{
                scale: [1, 1.5, 1],
                opacity: [0.7, 1, 0.7],
              }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
              }}
            />

=======
        {/* Status label + waveform */}
        <div className="flex flex-col gap-1.5">
          {/* Mode label */}
          <div className="flex items-center gap-2">
            {/* Live pulsing dot */}
            <motion.span
              className={`w-1.5 h-1.5 rounded-full ${speaking ? "bg-[hsl(var(--enma-gold))]" : "bg-[hsl(var(--enma-purple))]"}`}
              animate={{ scale: [1, 1.5, 1], opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/70">
              {speaking ? "Speaking" : "Listening"}
            </span>
          </div>

<<<<<<< HEAD
=======
          {/* Waveform */}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
          <VoiceWaveform
            level={displayLevel}
            active={active}
            bars={20}
            className="h-6 w-28"
          />

<<<<<<< HEAD
=======
          {/* Silence hint — only while listening */}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
          {listening && !hasText && (
            <p className="text-[10px] text-muted-foreground/40 tracking-wide">
              Speak now…
            </p>
          )}
<<<<<<< HEAD

=======
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
          {listening && hasText && (
            <p className="text-[10px] text-muted-foreground/40 tracking-wide">
              Pause to send
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export const Chat = () => {
<<<<<<< HEAD
  const [settings, setSettings] =
    useState<ChatSettings>(loadSettings);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modelPopupOpen, setModelPopupOpen] = useState(false);
  const [personaPopupOpen, setPersonaPopupOpen] =
    useState(false);
  const [settingsPopupOpen, setSettingsPopupOpen] =
    useState(false);
  const [providerSettingsOpen, setProviderSettingsOpen] =
    useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);

  /*
   * Dynamic Ollama models
   */
  const [ollamaModels, setOllamaModels] = useState<
    OllamaModel[]
  >([]);

  const [ollamaLoading, setOllamaLoading] =
    useState(false);

  const [ollamaConnected, setOllamaConnected] =
    useState(false);

  const messagesEndRef =
    useRef<HTMLDivElement>(null);

  const lastSpokenRef = useRef<string>("");
  const usedVoiceInputRef = useRef(false);

  const { preferences, savePreferences } =
    useUserPreferences();

=======
  const [settings, setSettings] = useState<ChatSettings>(loadSettings);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modelPopupOpen, setModelPopupOpen] = useState(false);
  const [personaPopupOpen, setPersonaPopupOpen] = useState(false);
  const [settingsPopupOpen, setSettingsPopupOpen] = useState(false);
  const [providerSettingsOpen, setProviderSettingsOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastSpokenRef = useRef<string>("");
  const usedVoiceInputRef = useRef(false);


  const { preferences, savePreferences } = useUserPreferences();
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  const {
    activeProvider,
    activeSettings,
    isReady,
    updateProvider,
    activeProviderId,
  } = useProviders();

  const {
    conversations,
    currentConversationId,
    setCurrentConversationId,
    createConversation,
    updateConversationTitle,
    deleteConversation,
    getCurrentConversation,
    updateConversationSettings,
    addMessage,
    getMessages,
  } = useLocalConversations();

<<<<<<< HEAD
  const currentConversation =
    getCurrentConversation();

  const persona = getPersonaById(
    settings.personaId
  );

  /*
   * ============================================================
   * DYNAMIC OLLAMA MODEL LOADING
   * ============================================================
   *
   * Ollama exposes:
   *
   * GET http://localhost:11434/api/tags
   *
   * This returns every model installed locally.
   */
  const loadOllamaModels = useCallback(
    async () => {
      try {
        setOllamaLoading(true);

        const response = await fetch(
          `${OLLAMA_URL}/api/tags`
        );

        if (!response.ok) {
          throw new Error(
            `Ollama returned HTTP ${response.status}`
          );
        }

        const data =
          (await response.json()) as OllamaTagsResponse;

        const models = data.models ?? [];

        setOllamaModels(models);
        setOllamaConnected(true);

        /*
         * If the currently selected model does not exist
         * in Ollama, automatically select the first
         * installed model.
         */
        if (models.length > 0) {
          setSettings((previous) => {
            const currentExists = models.some(
              (model) =>
                model.name === previous.model
            );

            if (currentExists) {
              return previous;
            }

            return {
              ...previous,
              model: models[0].name,
            };
          });
        }
      } catch (error) {
        console.warn(
          "Ollama is not available:",
          error
        );

        setOllamaModels([]);
        setOllamaConnected(false);
      } finally {
        setOllamaLoading(false);
      }
    },
    []
  );

  /*
   * Load Ollama models when Chat opens.
   */
  // useEffect(() => {
  //   void loadOllamaModels();
  // }, [loadOllamaModels]);

  /*
   * Automatically refresh the model list every 30 seconds.
  //  *
  //  * This means if you install a new model using:
  //  *
  //  * ollama pull llama3.2
  //  *
  //  * the chatbot will eventually see it without
  //  * restarting the application.
  //  */
  // useEffect(() => {
  //   const interval = window.setInterval(() => {
  //     void loadOllamaModels();
  //   }, 30000);

  //   return () => {
  //     window.clearInterval(interval);
  //   };
  // }, [loadOllamaModels]);

  /*
   * Change the currently selected Ollama model.
   */
  const handleOllamaModelChange = useCallback(
    (model: string) => {
      if (!model) return;

      setSettings((previous) => ({
        ...previous,
        model,
      }));

      /*
       * Keep provider settings synchronized.
       */
      if (activeProviderId) {
        updateProvider(activeProviderId, {
          model,
        });
      }

      /*
       * Keep current conversation synchronized.
       */
      if (currentConversationId) {
        updateConversationSettings(
          currentConversationId,
          {
            model,
          }
        );
      }
    },
    [
      activeProviderId,
      updateProvider,
      currentConversationId,
      updateConversationSettings,
    ]
  );

  const personalizedSystemPrompt = useMemo(() => {
    let prompt = persona.systemPrompt;

    if (preferences.display_name) {
      prompt += ` Address the user as "${preferences.display_name}" and be warm and personalized.`;
    }

    return prompt;
  }, [
    persona.systemPrompt,
    preferences.display_name,
  ]);
=======
  const currentConversation = getCurrentConversation();
  const persona = getPersonaById(settings.personaId);

  const personalizedSystemPrompt = useMemo(() => {
    let prompt = persona.systemPrompt;
    if (preferences.display_name) {
      prompt += ` Address the user as "${preferences.display_name}" and be warm and personalized.`;
    }
    return prompt;
  }, [persona.systemPrompt, preferences.display_name]);
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295

  const chatSettings = useMemo(
    () => ({
      model: settings.model,
      temperature: settings.temperature,
      topP: settings.topP,
      maxTokens: settings.maxTokens,
<<<<<<< HEAD
      systemPrompt: `${personalizedSystemPrompt}${
        settings.customPrompt
          ? `\n\n${settings.customPrompt}`
          : ""
      }`,
    }),
    [
      settings.model,
      settings.temperature,
      settings.topP,
      settings.maxTokens,
      settings.customPrompt,
      personalizedSystemPrompt,
    ]
=======
      systemPrompt: `${personalizedSystemPrompt}${settings.customPrompt ? `\n\n${settings.customPrompt}` : ""}`,
    }),
    [settings.model, settings.temperature, settings.topP, settings.maxTokens, settings.customPrompt, personalizedSystemPrompt]
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  );

  const localChatOptions = useMemo(
    () => ({
      onAddMessage: addMessage,
      onGetMessages: getMessages,
<<<<<<< HEAD
      onRequestProviderSetup: () =>
        setProviderSettingsOpen(true),
=======
      onRequestProviderSetup: () => setProviderSettingsOpen(true),
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    }),
    [addMessage, getMessages]
  );

<<<<<<< HEAD
  const {
    messages,
    isLoading,
    sendMessage,
    stopGeneration,
    loadMessages,
    clearMessages,
  } = useLocalChat(
    currentConversationId,
    chatSettings,
    localChatOptions
  );

  /*
   * Keep settings.model synchronized with the
   * active provider.
   */
=======
  const { messages, isLoading, sendMessage, stopGeneration, loadMessages, clearMessages } =
    useLocalChat(currentConversationId, chatSettings, localChatOptions);

  // Keep settings.model in sync with the active provider's model
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  useEffect(() => {
    if (activeSettings?.model) {
      setSettings((prev) => ({
        ...prev,
        model: activeSettings.model,
      }));
    }
<<<<<<< HEAD
  }, [
    activeProviderId,
    activeSettings?.model,
  ]);

  /*
   * Restore conversation settings.
   */
=======
  }, [activeProviderId, activeSettings?.model]);

>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  useEffect(() => {
    if (currentConversation) {
      setSettings((prev) => ({
        ...prev,
<<<<<<< HEAD
        model:
          activeSettings?.model ||
          currentConversation.model,
        temperature:
          currentConversation.temperature,
        topP: currentConversation.top_p,
        maxTokens:
          currentConversation.max_tokens,
        customPrompt:
          currentConversation.customPrompt,
=======
        // Only restore model if the provider matches, otherwise keep provider model
        model: activeSettings?.model || currentConversation.model,
        temperature: currentConversation.temperature,
        topP: currentConversation.top_p,
        maxTokens: currentConversation.max_tokens,
        customPrompt: currentConversation.customPrompt,
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
      }));
    }
  }, [currentConversation?.id]); // eslint-disable-line react-hooks/exhaustive-deps

<<<<<<< HEAD
  /*
   * Save settings to current conversation.
   */
  useEffect(() => {
    if (!currentConversationId) return;

    updateConversationSettings(
      currentConversationId,
      {
        model: settings.model,
        temperature: settings.temperature,
        top_p: settings.topP,
        max_tokens: settings.maxTokens,
        customPrompt: settings.customPrompt,
      }
    );
  }, [
    currentConversationId,
    settings.model,
    settings.temperature,
    settings.topP,
    settings.maxTokens,
    settings.customPrompt,
    updateConversationSettings,
  ]);

  const handleSendMessageInternal =
    useCallback(
      async (
        content: string,
        attachments?: AttachedFile[]
      ) => {
        let convId =
          currentConversationId;

        if (!convId) {
          const newConv = createConversation(
            settings.model,
            {
              temperature:
                settings.temperature,
              top_p: settings.topP,
              max_tokens:
                settings.maxTokens,
              customPrompt:
                settings.customPrompt,
            }
          );

          if (newConv) {
            convId = newConv.id;
          }
        }

        if (convId) {
          lastSpokenRef.current = "";

          await sendMessage(
            content,
            convId,
            attachments
          );

          if (messages.length === 0) {
            const title =
              content.slice(0, 50) +
              (content.length > 50
                ? "..."
                : "");

            updateConversationTitle(
              convId,
              title
            );
          }
        }
      },
      [
        currentConversationId,
        createConversation,
        settings.model,
        settings.temperature,
        settings.topP,
        settings.maxTokens,
        settings.customPrompt,
        sendMessage,
        messages.length,
        updateConversationTitle,
      ]
    );

  const handleSendMessage = useCallback(
    (
      content: string,
      attachments?: AttachedFile[]
    ) => {
      void handleSendMessageInternal(
        content,
        attachments
      );
=======
  useEffect(() => {
    if (!currentConversationId) return;
    updateConversationSettings(currentConversationId, {
      model: settings.model,
      temperature: settings.temperature,
      top_p: settings.topP,
      max_tokens: settings.maxTokens,
      customPrompt: settings.customPrompt,
    });
  }, [currentConversationId, settings.model, settings.temperature, settings.topP, settings.maxTokens, settings.customPrompt, updateConversationSettings]);

  const handleSendMessageInternal = useCallback(
    async (content: string, attachments?: AttachedFile[]) => {
      let convId = currentConversationId;
      if (!convId) {
        const newConv = createConversation(settings.model, {
          temperature: settings.temperature,
          top_p: settings.topP,
          max_tokens: settings.maxTokens,
          customPrompt: settings.customPrompt,
        });
        if (newConv) convId = newConv.id;
      }
      if (convId) {
        lastSpokenRef.current = "";
        await sendMessage(content, convId, attachments);
        if (messages.length === 0) {
          const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
          updateConversationTitle(convId, title);
        }
      }
    },
    [
      currentConversationId,
      createConversation,
      settings.model,
      settings.temperature,
      settings.topP,
      settings.maxTokens,
      settings.customPrompt,
      sendMessage,
      messages.length,
      updateConversationTitle,
    ]
  );

  const handleSendMessage = useCallback(
    (content: string, attachments?: AttachedFile[]) => {
      void handleSendMessageInternal(content, attachments);
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    },
    [handleSendMessageInternal]
  );

<<<<<<< HEAD
  const handleVoiceTranscript =
    useCallback(
      (text: string) => {
        if (text.trim()) {
          usedVoiceInputRef.current = true;

          void handleSendMessageInternal(text);
        }
      },
      [handleSendMessageInternal]
    );

  const voice = useVoice({
    onTranscript: handleVoiceTranscript,
    voiceEnabled:
      preferences.voice_enabled,
    preferredVoice:
      preferences.preferred_voice,
  });

  const { toggleListening } = voice;

  const handleVoiceToggle = useCallback(
    () => toggleListening(),
    [toggleListening]
  );

  /*
   * Speak assistant response after voice input.
   */
  useEffect(() => {
    if (
      !preferences.voice_enabled ||
      messages.length === 0 ||
      isLoading
    ) {
      return;
    }

    if (!usedVoiceInputRef.current) {
      return;
    }

    const last =
      messages[messages.length - 1];

    if (
      last.role === "assistant" &&
      last.content &&
      last.content !==
        lastSpokenRef.current
    ) {
      lastSpokenRef.current =
        last.content;

      voice.speak(last.content);

      usedVoiceInputRef.current = false;
    }
  }, [
    messages,
    isLoading,
    preferences.voice_enabled,
    voice,
  ]);

  /*
   * Persist settings.
   */
  useEffect(() => {
    saveSettingsToStorage(settings);
  }, [settings]);

  const openSidebar = useCallback(
    () => setSidebarOpen(true),
    []
  );

  const closeSidebar = useCallback(
    () => setSidebarOpen(false),
    []
  );

  useSwipeGesture({
    onSwipeRight: openSidebar,
    onSwipeLeft: closeSidebar,
  });

  useEffect(() => {
    if (currentConversationId) {
      loadMessages(currentConversationId);
    } else {
      clearMessages();
    }
  }, [
    currentConversationId,
    loadMessages,
    clearMessages,
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages]);

  const handleNewConversation =
    useCallback(() => {
      setCurrentConversationId(null);
      clearMessages();
      lastSpokenRef.current = "";
    }, [
      setCurrentConversationId,
      clearMessages,
    ]);

  const closeAllPopups =
    useCallback(() => {
      setModelPopupOpen(false);
      setPersonaPopupOpen(false);
      setSettingsPopupOpen(false);
      setProviderSettingsOpen(false);
      setTasksOpen(false);
      setNotesOpen(false);
      setMemoryOpen(false);
    }, []);

  useKeyboardShortcuts({
    onToggleSidebar: useCallback(
      () =>
        setSidebarOpen((p) => !p),
      []
    ),
    onNewChat: handleNewConversation,
    onOpenModelPopup: useCallback(
      () => setModelPopupOpen(true),
      []
    ),
    onClosePopups: closeAllPopups,
  });

  const handleSelectPersona = (
    newPersona: Persona
  ) => {
    setSettings((prev) => ({
      ...prev,
      personaId: newPersona.id,
    }));
=======
  const handleVoiceTranscript = useCallback(
    (text: string) => {
      if (text.trim()) {
        usedVoiceInputRef.current = true;
        void handleSendMessageInternal(text);
      }
    },
    [handleSendMessageInternal]
  );

  const voice = useVoice({
    onTranscript: handleVoiceTranscript,
    voiceEnabled: preferences.voice_enabled,
    preferredVoice: preferences.preferred_voice,
  });

  const { toggleListening } = voice;
  const handleVoiceToggle = useCallback(() => toggleListening(), [toggleListening]);

  // Speak only when voice was used to send the message
  useEffect(() => {
    if (!preferences.voice_enabled || messages.length === 0 || isLoading) return;
    if (!usedVoiceInputRef.current) return;
    const last = messages[messages.length - 1];
    if (last.role === "assistant" && last.content && last.content !== lastSpokenRef.current) {
      lastSpokenRef.current = last.content;
      voice.speak(last.content);
      usedVoiceInputRef.current = false;
    }
  }, [messages, isLoading, preferences.voice_enabled, voice]);

  useEffect(() => saveSettingsToStorage(settings), [settings]);

  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  useSwipeGesture({ onSwipeRight: openSidebar, onSwipeLeft: closeSidebar });

  useEffect(() => {
    if (currentConversationId) loadMessages(currentConversationId);
    else clearMessages();
  }, [currentConversationId, loadMessages, clearMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const handleNewConversation = useCallback(() => {
    setCurrentConversationId(null);
    clearMessages();
    lastSpokenRef.current = "";
  }, [setCurrentConversationId, clearMessages]);

  const closeAllPopups = useCallback(() => {
    setModelPopupOpen(false);
    setPersonaPopupOpen(false);
    setSettingsPopupOpen(false);
    setProviderSettingsOpen(false);
    setTasksOpen(false);
    setNotesOpen(false);
    setMemoryOpen(false);
  }, []);

  useKeyboardShortcuts({
    onToggleSidebar: useCallback(() => setSidebarOpen((p) => !p), []),
    onNewChat: handleNewConversation,
    onOpenModelPopup: useCallback(() => setModelPopupOpen(true), []),
    onClosePopups: closeAllPopups,
  });

  const handleSelectPersona = (newPersona: Persona) => {
    setSettings((prev) => ({ ...prev, personaId: newPersona.id }));
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  };

  const messageElements = useMemo(
    () =>
<<<<<<< HEAD
      messages.map(
        (message, index) => (
          <ChatMessage
            key={message.id}
            role={message.role}
            content={message.content}
            attachments={
              message.attachments
            }
            isStreaming={
              isLoading &&
              index ===
                messages.length - 1 &&
              message.role ===
                "assistant"
            }
          />
        )
      ),
=======
      messages.map((message, index) => (
        <ChatMessage
          key={message.id}
          role={message.role}
          content={message.content}
          attachments={message.attachments}
          isStreaming={isLoading && index === messages.length - 1 && message.role === "assistant"}
        />
      )),
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    [messages, isLoading]
  );

  const greeting = useMemo(() => {
<<<<<<< HEAD
    const hour =
      new Date().getHours();

    const name =
      preferences.display_name || "";

    const nameGreeting = name
      ? `, ${name}`
      : "";

    if (hour < 12) {
      return `Good morning${nameGreeting}!`;
    }

    if (hour < 17) {
      return `Good afternoon${nameGreeting}!`;
    }

=======
    const hour = new Date().getHours();
    const name = preferences.display_name || "";
    const nameGreeting = name ? `, ${name}` : "";
    if (hour < 12) return `Good morning${nameGreeting}!`;
    if (hour < 17) return `Good afternoon${nameGreeting}!`;
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    return `Good evening${nameGreeting}!`;
  }, [preferences.display_name]);

  return (
    <div className="h-screen flex overflow-hidden">
      <ConversationSidebar
        isOpen={sidebarOpen}
<<<<<<< HEAD
        onToggle={() =>
          setSidebarOpen(!sidebarOpen)
        }
        conversations={conversations}
        currentConversationId={
          currentConversationId
        }
        onSelectConversation={
          setCurrentConversationId
        }
        onNewConversation={
          handleNewConversation
        }
        onDeleteConversation={
          deleteConversation
        }
        providerLabel={
          activeProvider?.name
        }
        modelLabel={
          activeSettings?.model
        }
        isReady={isReady}
        onOpenProviders={() =>
          setProviderSettingsOpen(true)
        }
        onOpenTasks={() =>
          setTasksOpen(true)
        }
        onOpenNotes={() =>
          setNotesOpen(true)
        }
        onOpenMemory={() =>
          setMemoryOpen(true)
        }
        onOpenBriefing={
          handleNewConversation
        }
=======
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        conversations={conversations}
        currentConversationId={currentConversationId}
        onSelectConversation={setCurrentConversationId}
        onNewConversation={handleNewConversation}
        onDeleteConversation={deleteConversation}
        providerLabel={activeProvider?.name}
        modelLabel={activeSettings?.model}
        isReady={isReady}
        onOpenProviders={() => setProviderSettingsOpen(true)}
        onOpenTasks={() => setTasksOpen(true)}
        onOpenNotes={() => setNotesOpen(true)}
        onOpenMemory={() => setMemoryOpen(true)}
        onOpenBriefing={handleNewConversation}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
      />

      <main
        className={`flex-1 flex flex-col transition-all duration-300 ${
<<<<<<< HEAD
          sidebarOpen
            ? "md:ml-[280px]"
            : ""
=======
          sidebarOpen ? "md:ml-[280px]" : ""
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
        }`}
      >
        {!sidebarOpen && (
          <div className="h-14 flex-shrink-0 flex items-center justify-between px-4 border-b border-white/5 safe-top">
<<<<<<< HEAD
            {/* Logo */}
            <button
              onClick={() =>
                setSidebarOpen(true)
              }
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              title="Open sidebar"
            >
              <EnmaLogo
                size="sm"
                asLink={false}
              />
            </button>

            {/* Right controls */}
            <div className="flex items-center gap-2">
              {/* =====================================================
                  DYNAMIC OLLAMA MODEL SELECTOR
                  ===================================================== */}

              {ollamaConnected &&
                ollamaModels.length > 0 && (
                  <div className="flex items-center">
                    <div className="relative">
                      <select
                        value={settings.model}
                        onChange={(event) =>
                          handleOllamaModelChange(
                            event.target.value
                          )
                        }
                        disabled={
                          isLoading ||
                          ollamaLoading
                        }
                        className="appearance-none max-w-[220px] rounded-lg border border-white/10 bg-white/5 pl-3 pr-8 py-2 text-xs text-foreground outline-none hover:bg-white/10 focus:border-white/20 disabled:opacity-50 cursor-pointer"
                        title="Select Ollama model"
                      >
                        {ollamaModels.map(
                          (model) => (
                            <option
                              key={model.name}
                              value={model.name}
                              className="bg-background text-foreground"
                            >
                              {model.name}
                            </option>
                          )
                        )}
                      </select>

                      <ChevronDown
                        size={13}
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                    </div>

                    {/* Refresh Ollama models */}
                    <button
                      onClick={() =>
                        void loadOllamaModels()
                      }
                      disabled={
                        ollamaLoading ||
                        isLoading
                      }
                      className="ml-1.5 p-2 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                      title="Refresh Ollama models"
                    >
                      <RefreshCw
                        size={14}
                        className={
                          ollamaLoading
                            ? "animate-spin"
                            : ""
                        }
                      />
                    </button>
                  </div>
                )}

              {/* Ollama connecting state */}
              {!ollamaConnected &&
                !ollamaLoading && (
                  <button
                    onClick={() =>
                      void loadOllamaModels()
                    }
                    className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-all border bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                    title="Connect to Ollama"
                  >
                    <RefreshCw
                      size={12}
                    />
                    <span>
                      Ollama
                    </span>
                  </button>
                )}

              {/* Provider status */}
              <button
                onClick={() =>
                  setProviderSettingsOpen(
                    true
                  )
                }
=======
            {/* Logo + sidebar toggle */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              title="Open sidebar"
            >
              <EnmaLogo size="sm" asLink={false} />
            </button>

            {/* Right controls — exactly one entry point for each action */}
            <div className="flex items-center gap-2">
              {/* Provider / model status pill */}
              <button
                onClick={() => setProviderSettingsOpen(true)}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-all border ${
                  isReady
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20"
                    : "bg-amber-500/10 border-amber-500/20 text-amber-300 hover:bg-amber-500/20"
                }`}
                title="Configure model provider"
              >
                <KeyRound size={12} />
<<<<<<< HEAD

                <span className="font-medium">
                  {isReady
                    ? `${activeProvider?.name ?? ""} · ${
                        activeSettings?.model ??
                        settings.model
                      }`
=======
                <span className="font-medium">
                  {isReady
                    ? `${activeProvider?.name ?? ""} · ${activeSettings?.model ?? ""}`
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                    : "Connect model"}
                </span>
              </button>

              {/* Settings */}
              <button
<<<<<<< HEAD
                onClick={() =>
                  setSettingsPopupOpen(true)
                }
=======
                onClick={() => setSettingsPopupOpen(true)}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                className="p-2 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors"
                title="Settings"
              >
                <Settings size={18} />
              </button>
            </div>
          </div>
        )}

<<<<<<< HEAD
        <div
          className="flex-1 overflow-y-auto scroll-smooth"
          style={{
            contain: "content",
          }}
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center">
              <motion.div
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                className="flex flex-col items-center text-center max-w-2xl w-full"
              >
                <div className="relative">
                  <EnmaLogo
                    size="lg"
                    centered
                    asLink={false}
                  />

                  <SparkleEffect
                    isActive={isLoading}
                  />
                </div>

                <p className="text-lg text-foreground mt-3">
                  {greeting}
                </p>

                <p className="text-muted-foreground mt-1 mb-6">
                  How can I help you today?
                </p>

                {!isReady && (
                  <motion.button
                    initial={{
                      opacity: 0,
                      y: 10,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    transition={{
                      delay: 0.2,
                    }}
                    onClick={() =>
                      setProviderSettingsOpen(
                        true
                      )
                    }
                    className="mb-6 group inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-foreground text-background font-medium hover:opacity-90 transition-all"
                  >
                    <Sparkles size={16} />
=======
        <div className="flex-1 overflow-y-auto scroll-smooth" style={{ contain: "content" }}>
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center px-6 pb-10">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center text-center max-w-2xl w-full"
              >
                <div className="relative">
                  <EnmaLogo size="lg" centered asLink={false} />
                  <SparkleEffect isActive={isLoading} />
                </div>

                <h1 className="mt-5 text-2xl md:text-[28px] font-medium tracking-tight text-foreground">
                  {greeting}
                </h1>
                <p className="text-muted-foreground mt-1.5 text-[15px]">How can I help you today?</p>

                {!isReady && (
                  <motion.button
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                    onClick={() => setProviderSettingsOpen(true)}
                    className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-foreground text-background text-sm font-medium hover:opacity-90 transition-all"
                  >
                    <Sparkles size={15} />
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                    Connect your model
                  </motion.button>
                )}

<<<<<<< HEAD
                <DailyBriefing
                  greeting={greeting}
                  onOpenTasks={() =>
                    setTasksOpen(true)
                  }
                  onSuggest={(p) =>
                    handleSendMessage(p)
                  }
                />

                <div className="flex flex-wrap justify-center gap-2 w-full mt-6">
                  {[
                    "What's on my plate today?",
                    "Help me plan this week",
                    "Brainstorm ideas with me",
                  ].map((s, i) => (
                    <motion.button
                      key={s}
                      initial={{
                        opacity: 0,
                        y: 10,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{
                        delay:
                          0.3 +
                          i * 0.1,
                        duration: 0.3,
                      }}
                      onClick={() =>
                        handleSendMessage(s)
                      }
                      className="px-4 py-2 text-sm text-muted-foreground bg-white/5 rounded-full hover:bg-white/10 hover:text-foreground transition-all border border-white/10 hover:scale-105 hover:border-white/20"
=======
                <div className="flex flex-wrap justify-center gap-2 w-full mt-8">
                  {["What's on my plate today?", "Help me plan this week", "Brainstorm ideas with me"].map((s, i) => (
                    <motion.button
                      key={s}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.25 + i * 0.07, duration: 0.3 }}
                      onClick={() => handleSendMessage(s)}
                      className="px-4 py-2 text-sm text-muted-foreground rounded-full border border-border/50 hover:border-border hover:text-foreground hover:bg-muted/40 transition-all"
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                    >
                      {s}
                    </motion.button>
                  ))}
                </div>

<<<<<<< HEAD
                <motion.div
                  initial={{
                    opacity: 0,
                  }}
                  animate={{
                    opacity: 1,
                  }}
                  transition={{
                    delay: 0.7,
                    duration: 0.4,
                  }}
                  className="mt-8 flex items-center gap-2 text-muted-foreground/60"
                >
                  <div className="flex gap-1">
                    {[0, 0.2, 0.4].map(
                      (d) => (
                        <motion.span
                          key={d}
                          className="w-1.5 h-1.5 bg-current rounded-full"
                          animate={{
                            opacity: [
                              0.3,
                              1,
                              0.3,
                            ],
                          }}
                          transition={{
                            duration: 1.4,
                            repeat:
                              Infinity,
                            delay: d,
                          }}
                        />
                      )
                    )}
                  </div>

                  <span className="text-xs">
                    {ollamaConnected
                      ? `Ollama · ${settings.model}`
                      : isReady
                      ? `Ready · ${activeProvider?.name}`
                      : "Demo mode — connect a key for real AI"}
                  </span>
                </motion.div>
=======
                <button
                  onClick={() => setTasksOpen(true)}
                  className="mt-6 text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors"
                >
                  {isReady ? `Ready · ${activeProvider?.name}` : "Demo mode — connect a key for real AI"}
                </button>
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
              </motion.div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
<<<<<<< HEAD
                key={
                  currentConversationId ||
                  "default"
                }
                initial={{
                  opacity: 0,
                  x: 20,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                exit={{
                  opacity: 0,
                  x: -20,
                }}
                transition={{
                  duration: 0.25,
                  ease: "easeOut",
                }}
                className="max-w-3xl mx-auto px-4 py-8 space-y-6"
              >
                {messageElements}

                {isLoading &&
                  messages.length > 0 &&
                  messages[
                    messages.length - 1
                  ].role === "user" && (
                    <MessageSkeleton />
                  )}

=======
                key={currentConversationId || "default"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="max-w-[46rem] mx-auto px-5 py-10 space-y-8"
              >
                {messageElements}
                {isLoading &&
                  messages.length > 0 &&
                  messages[messages.length - 1].role === "user" && <MessageSkeleton />}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                <div ref={messagesEndRef} />
              </motion.div>
            </AnimatePresence>
          )}
        </div>

<<<<<<< HEAD
        <div className="px-4 pb-6 safe-bottom">
          <div className="max-w-3xl mx-auto">
=======
        <div className="relative px-5 pb-5 safe-bottom">
          {/* Soft fade so the transcript dissolves into the composer */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-background to-transparent"
          />
          <div className="max-w-[46rem] mx-auto">
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
            <ChatInput
              onSend={handleSendMessage}
              onStop={stopGeneration}
              isLoading={isLoading}
<<<<<<< HEAD
              onOpenModelPopup={() =>
                setModelPopupOpen(true)
              }
              isListening={
                voice.isListening
              }
              isSpeaking={
                voice.isSpeaking
              }
              isVoiceSupported={
                voice.isSupported
              }
              hasVoicePermission={
                voice.hasPermission
              }
              onVoiceToggle={
                handleVoiceToggle
              }
              onStopSpeaking={
                voice.stopSpeaking
              }
=======
              onOpenModelPopup={() => setModelPopupOpen(true)}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              isVoiceSupported={voice.isSupported}
              hasVoicePermission={voice.hasPermission}
              onVoiceToggle={handleVoiceToggle}
              onStopSpeaking={voice.stopSpeaking}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
            />
          </div>
        </div>

<<<<<<< HEAD
        {/* Voice HUD */}
        <AnimatePresence>
          {(voice.isListening ||
            voice.isSpeaking) && (
            <VoiceHud
              listening={
                voice.isListening
              }
              speaking={
                voice.isSpeaking
              }
              interimTranscript={
                voice.interimTranscript
              }
              onStop={
                voice.isListening
                  ? voice.stopListening
                  : voice.stopSpeaking
              }
=======
        {/* Floating voice HUD — centered above input, visible only while listening or speaking */}
        <AnimatePresence>
          {(voice.isListening || voice.isSpeaking) && (
            <VoiceHud
              listening={voice.isListening}
              speaking={voice.isSpeaking}
              interimTranscript={voice.interimTranscript}
              onStop={voice.isListening ? voice.stopListening : voice.stopSpeaking}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
            />
          )}
        </AnimatePresence>
      </main>

<<<<<<< HEAD
      {/* Model Popup */}
      <ModelPopup
        isOpen={modelPopupOpen}
        onClose={() =>
          setModelPopupOpen(false)
        }
        selectedModel={settings.model}
        customPrompt={
          settings.customPrompt
        }
        temperature={
          settings.temperature
        }
        topP={settings.topP}
        maxTokens={
          settings.maxTokens
        }
        onSave={(updated) => {
          /*
           * Update provider model so both
           * provider and chat stay synchronized.
           */
          updateProvider(
            activeProviderId,
            {
              model: updated.model,
            }
          );

          setSettings((prev) => ({
            ...prev,
            model: updated.model,
            customPrompt:
              updated.customPrompt,
            temperature:
              updated.temperature,
            topP: updated.topP,
            maxTokens:
              updated.maxTokens,
          }));

          if (currentConversationId) {
            updateConversationSettings(
              currentConversationId,
              {
                model:
                  updated.model,
                customPrompt:
                  updated.customPrompt,
                temperature:
                  updated.temperature,
                top_p:
                  updated.topP,
                max_tokens:
                  updated.maxTokens,
              }
            );
=======
      <ModelPopup
        isOpen={modelPopupOpen}
        onClose={() => setModelPopupOpen(false)}
        selectedModel={settings.model}
        customPrompt={settings.customPrompt}
        temperature={settings.temperature}
        topP={settings.topP}
        maxTokens={settings.maxTokens}
        onSave={(updated) => {
          // Update provider model so both are in sync
          updateProvider(activeProviderId, { model: updated.model });
          setSettings((prev) => ({
            ...prev,
            model: updated.model,
            customPrompt: updated.customPrompt,
            temperature: updated.temperature,
            topP: updated.topP,
            maxTokens: updated.maxTokens,
          }));
          if (currentConversationId) {
            updateConversationSettings(currentConversationId, {
              model: updated.model,
              customPrompt: updated.customPrompt,
              temperature: updated.temperature,
              top_p: updated.topP,
              max_tokens: updated.maxTokens,
            });
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
          }
        }}
      />

<<<<<<< HEAD
      {/* Persona */}
      <PersonaPopup
        isOpen={personaPopupOpen}
        onClose={() =>
          setPersonaPopupOpen(false)
        }
        selectedPersonaId={
          settings.personaId
        }
        onSelectPersona={
          handleSelectPersona
        }
      />

      {/* Settings */}
      <SettingsPopup
        isOpen={settingsPopupOpen}
        onClose={() =>
          setSettingsPopupOpen(false)
        }
        preferences={preferences}
        onSave={savePreferences}
        onOpenModelPopup={() => {
          setSettingsPopupOpen(false);
          setModelPopupOpen(true);
        }}
        onOpenProviderSettings={() => {
          setSettingsPopupOpen(false);
          setProviderSettingsOpen(true);
        }}
      />

      {/* Provider settings */}
      <ProviderSettings
        isOpen={providerSettingsOpen}
        onClose={() =>
          setProviderSettingsOpen(false)
        }
      />

      {/* Assistant panels */}
      <TasksPanel
        isOpen={tasksOpen}
        onClose={() =>
          setTasksOpen(false)
        }
      />

      <NotesPanel
        isOpen={notesOpen}
        onClose={() =>
          setNotesOpen(false)
        }
      />

      <MemoryPanel
        isOpen={memoryOpen}
        onClose={() =>
          setMemoryOpen(false)
        }
      />
=======
      <PersonaPopup
        isOpen={personaPopupOpen}
        onClose={() => setPersonaPopupOpen(false)}
        selectedPersonaId={settings.personaId}
        onSelectPersona={handleSelectPersona}
      />

      <SettingsPopup
        isOpen={settingsPopupOpen}
        onClose={() => setSettingsPopupOpen(false)}
        preferences={preferences}
        onSave={savePreferences}
        onOpenModelPopup={() => { setSettingsPopupOpen(false); setModelPopupOpen(true); }}
        onOpenProviderSettings={() => { setSettingsPopupOpen(false); setProviderSettingsOpen(true); }}
      />

      <ProviderSettings
        isOpen={providerSettingsOpen}
        onClose={() => setProviderSettingsOpen(false)}
      />

      <TasksPanel isOpen={tasksOpen} onClose={() => setTasksOpen(false)} />
      <NotesPanel isOpen={notesOpen} onClose={() => setNotesOpen(false)} />
      <MemoryPanel isOpen={memoryOpen} onClose={() => setMemoryOpen(false)} />
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    </div>
  );
};

export default Chat;

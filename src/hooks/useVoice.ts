import {
  useState,
  useCallback,
  useRef,
  useEffect,
} from "react";

import { toast } from "sonner";

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent
  extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;

  [index: number]: {
    transcript: string;
    confidence: number;
  };
}

interface SpeechRecognitionResultList {
  length: number;

  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionInstance
  extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;

  start(): void;
  stop(): void;
  abort(): void;

  onstart:
    | (() => void)
    | null;

  onresult:
    | ((event: SpeechRecognitionEvent) => void)
    | null;

  onerror:
    | ((event: SpeechRecognitionErrorEvent) => void)
    | null;

  onend:
    | (() => void)
    | null;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

type RecognitionState =
  | "idle"
  | "starting"
  | "listening"
  | "stopping";

interface UseVoiceOptions {
  onTranscript?: (text: string) => void;

  voiceEnabled?: boolean;

  preferredVoice?: string;

  silenceThresholdMs?: number;
}

export const useVoice = (
  options: UseVoiceOptions = {}
) => {
  const {
    onTranscript,
    voiceEnabled = true,
    preferredVoice = "",
    silenceThresholdMs = 1800,
  } = options;

  const [
    isListening,
    setIsListening,
  ] = useState(false);

  const [
    isSpeaking,
    setIsSpeaking,
  ] = useState(false);

  const [
    hasPermission,
    setHasPermission,
  ] = useState<boolean | null>(null);

  const [
    availableVoices,
    setAvailableVoices,
  ] = useState<
    SpeechSynthesisVoice[]
  >([]);

  const [
    interimTranscript,
    setInterimTranscript,
  ] = useState("");

  const recognitionRef =
    useRef<SpeechRecognitionInstance | null>(
      null
    );

  const recognitionStateRef =
    useRef<RecognitionState>("idle");

  const transcriptRef =
    useRef("");

  const onTranscriptRef =
    useRef(onTranscript);

  onTranscriptRef.current =
    onTranscript;

  const silenceTimerRef =
    useRef<ReturnType<
      typeof setTimeout
    > | null>(null);

  const shouldRestartRef =
    useRef(false);

  const speakingUtteranceRef =
    useRef<SpeechSynthesisUtterance | null>(
      null
    );

  /*
   * Keep callback current.
   */
  useEffect(() => {
    onTranscriptRef.current =
      onTranscript;
  }, [onTranscript]);

  /*
   * Detect browser support.
   */
  const SpeechRecognitionAPI =
    typeof window !== "undefined"
      ? window.SpeechRecognition ||
        window.webkitSpeechRecognition ||
        null
      : null;

  const isSecureContext =
    typeof window !== "undefined" &&
    (
      window.isSecureContext ||
      window.location.hostname ===
        "localhost" ||
      window.location.hostname ===
        "127.0.0.1"
    );

  const isSupported =
    Boolean(
      SpeechRecognitionAPI &&
        isSecureContext
    );

  const isTTSSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window;

  /*
   * Load TTS voices.
   */
  useEffect(() => {
    if (!isTTSSupported) return;

    const loadVoices = () => {
      const voices =
        window.speechSynthesis.getVoices();

      if (!voices.length) return;

      const sorted = [...voices].sort(
        (a, b) => {
          const qualityKeywords = [
            "neural",
            "natural",
            "premium",
            "enhanced",
            "wavenet",
          ];

          const score = (
            voice: SpeechSynthesisVoice
          ) => {
            const name =
              voice.name.toLowerCase();

            let value = 0;

            if (
              qualityKeywords.some(
                (keyword) =>
                  name.includes(keyword)
              )
            ) {
              value += 10;
            }

            if (
              voice.lang.startsWith("en")
            ) {
              value += 5;
            }

            if (
              name.includes("google") ||
              name.includes("microsoft")
            ) {
              value += 2;
            }

            return value;
          };

          return score(b) - score(a);
        }
      );

      setAvailableVoices(sorted);
    };

    loadVoices();

    window.speechSynthesis.onvoiceschanged =
      loadVoices;

    const timer = setTimeout(
      loadVoices,
      500
    );

    return () => {
      clearTimeout(timer);

      window.speechSynthesis.onvoiceschanged =
        null;
    };
  }, [isTTSSupported]);

  /*
   * Microphone permission.
   */
  const requestPermission =
    useCallback(async () => {
      if (
        !navigator.mediaDevices?.getUserMedia
      ) {
        toast.error(
          "Microphone access is not available in this browser."
        );

        setHasPermission(false);

        return false;
      }

      try {
        const stream =
          await navigator.mediaDevices.getUserMedia(
            {
              audio: true,
            }
          );

        stream
          .getTracks()
          .forEach((track) =>
            track.stop()
          );

        setHasPermission(true);

        return true;
      } catch (error) {
        console.error(
          "Microphone permission error:",
          error
        );

        setHasPermission(false);

        toast.error(
          "Microphone permission was denied. Allow microphone access in your browser settings."
        );

        return false;
      }
    }, []);

  /*
   * Clear silence timer.
   */
  const clearSilenceTimer =
    useCallback(() => {
      if (
        silenceTimerRef.current !==
        null
      ) {
        clearTimeout(
          silenceTimerRef.current
        );

        silenceTimerRef.current =
          null;
      }
    }, []);

  /*
   * Submit transcript.
   */
  const submitTranscript =
    useCallback(() => {
      clearSilenceTimer();

      const text =
        transcriptRef.current.trim();

      transcriptRef.current = "";

      setInterimTranscript("");

      if (text) {
        onTranscriptRef.current?.(text);
      }
    }, [clearSilenceTimer]);

  /*
   * Stop recognition.
   */
  const stopListening =
    useCallback(() => {
      shouldRestartRef.current =
        false;

      clearSilenceTimer();

      const recognition =
        recognitionRef.current;

      if (!recognition) {
        recognitionStateRef.current =
          "idle";

        setIsListening(false);

        return;
      }

      recognitionStateRef.current =
        "stopping";

      try {
        recognition.stop();
      } catch {
        try {
          recognition.abort();
        } catch {
          // ignore
        }
      }
    }, [clearSilenceTimer]);

  /*
   * Start recognition.
   */
  const startListening =
    useCallback(async () => {
      if (!isSupported) {
        toast.error(
          "Voice input requires Chrome or Edge and a secure connection."
        );

        return;
      }

      if (
        recognitionStateRef.current !==
        "idle"
      ) {
        return;
      }

      const permission =
        hasPermission === true
          ? true
          : await requestPermission();

      if (!permission) return;

      const API =
        SpeechRecognitionAPI;

      if (!API) return;

      /*
       * Reset state.
       */
      clearSilenceTimer();

      transcriptRef.current = "";

      setInterimTranscript("");

      shouldRestartRef.current = true;

      const recognition = new API();

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      /*
       * Use browser language.
       *
       * You can later expose this in settings.
       */
      recognition.lang =
        navigator.language || "en-US";

      recognitionRef.current =
        recognition;

      recognitionStateRef.current =
        "starting";

      recognition.onstart = () => {
        recognitionStateRef.current =
          "listening";

        setIsListening(true);
      };

      recognition.onresult = (
        event
      ) => {
        let interim = "";

        for (
          let i = event.resultIndex;
          i < event.results.length;
          i++
        ) {
          const result =
            event.results[i];

          const text =
            result[0]?.transcript || "";

          if (result.isFinal) {
            const clean =
              text.trim();

            if (clean) {
              transcriptRef.current +=
                (
                  transcriptRef.current
                    ? " "
                    : ""
                ) + clean;
            }
          } else {
            interim += text;
          }
        }

        const display = [
          transcriptRef.current,
          interim.trim(),
        ]
          .filter(Boolean)
          .join(" ");

        setInterimTranscript(display);

        /*
         * Reset the silence timer whenever
         * speech is received.
         */
        clearSilenceTimer();

        if (display.trim()) {
          silenceTimerRef.current =
            setTimeout(() => {
              if (
                recognitionStateRef.current ===
                "listening"
              ) {
                submitTranscript();

                recognitionStateRef.current =
                  "stopping";

                try {
                  recognition.stop();
                } catch {
                  // ignore
                }
              }
            }, silenceThresholdMs);
        }
      };

      recognition.onerror = (
        event
      ) => {
        console.error(
          "Speech recognition error:",
          event.error,
          event.message
        );

        clearSilenceTimer();

        switch (event.error) {
          case "not-allowed":
          case "service-not-allowed":
            setHasPermission(false);

            toast.error(
              "Microphone access was denied."
            );

            shouldRestartRef.current =
              false;

            break;

          case "audio-capture":
            toast.error(
              "No microphone was detected."
            );

            shouldRestartRef.current =
              false;

            break;

          case "network":
            toast.error(
              "Speech recognition requires a network connection."
            );

            shouldRestartRef.current =
              false;

            break;

          case "no-speech":
            /*
             * Chrome can emit this without
             * the microphone actually failing.
             */
            break;

          case "aborted":
            break;

          default:
            toast.error(
              `Voice input error: ${event.error}`
            );
        }
      };

      recognition.onend = () => {
        clearSilenceTimer();

        /*
         * Chrome may end continuous recognition
         * by itself.
         *
         * Restart while the user is still
         * actively listening.
         */
        if (
          shouldRestartRef.current &&
          recognitionStateRef.current !==
            "stopping"
        ) {
          recognitionStateRef.current =
            "starting";

          setTimeout(() => {
            if (
              !shouldRestartRef.current ||
              recognitionRef.current !==
                recognition
            ) {
              return;
            }

            try {
              recognition.start();
            } catch {
              recognitionStateRef.current =
                "idle";

              setIsListening(false);
            }
          }, 150);

          return;
        }

        recognitionRef.current = null;

        recognitionStateRef.current =
          "idle";

        setIsListening(false);

        setInterimTranscript("");
      };

      /*
       * Small delay prevents some Chromium
       * versions from throwing InvalidStateError.
       */
      setTimeout(() => {
        if (
          recognitionRef.current !==
          recognition
        ) {
          return;
        }

        try {
          recognition.start();
        } catch (error) {
          console.error(
            "Failed to start speech recognition:",
            error
          );

          recognitionRef.current = null;

          recognitionStateRef.current =
            "idle";

          setIsListening(false);

          toast.error(
            "Could not start voice input. Try again."
          );
        }
      }, 100);
    }, [
      isSupported,
      SpeechRecognitionAPI,
      hasPermission,
      requestPermission,
      clearSilenceTimer,
      submitTranscript,
      silenceThresholdMs,
    ]);

  /*
   * Toggle.
   */
  const toggleListening =
    useCallback(() => {
      if (
        recognitionStateRef.current ===
        "idle"
      ) {
        void startListening();
      } else {
        /*
         * Manual stop should submit anything
         * already captured.
         */
        shouldRestartRef.current =
          false;

        const pending =
          transcriptRef.current.trim();

        if (pending) {
          submitTranscript();
        }

        stopListening();
      }
    }, [
      startListening,
      stopListening,
      submitTranscript,
    ]);

  /*
   * Get preferred TTS voice.
   */
  const getPreferredVoice =
    useCallback(() => {
      if (!availableVoices.length) {
        return null;
      }

      if (preferredVoice) {
        const selected =
          availableVoices.find(
            (voice) =>
              voice.name ===
              preferredVoice
          );

        if (selected) return selected;
      }

      const preferredKeywords = [
        "neural",
        "natural",
        "premium",
        "enhanced",
      ];

      for (const keyword of preferredKeywords) {
        const voice =
          availableVoices.find(
            (item) =>
              item.name
                .toLowerCase()
                .includes(keyword)
          );

        if (voice) return voice;
      }

      const google =
        availableVoices.find(
          (voice) =>
            voice.name
              .toLowerCase()
              .includes("google")
        );

      if (google) return google;

      const microsoft =
        availableVoices.find(
          (voice) =>
            voice.name
              .toLowerCase()
              .includes("microsoft")
        );

      if (microsoft) return microsoft;

      return availableVoices[0];
    }, [
      availableVoices,
      preferredVoice,
    ]);

  /*
   * Stop TTS.
   */
  const stopSpeaking =
    useCallback(() => {
      if (!isTTSSupported) return;

      window.speechSynthesis.cancel();

      speakingUtteranceRef.current =
        null;

      setIsSpeaking(false);
    }, [isTTSSupported]);

  /*
   * Speak.
   */
  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled) return;

      if (!text.trim()) return;

      if (!isTTSSupported) {
        toast.error(
          "Text-to-speech is not available in this browser."
        );

        return;
      }

      stopSpeaking();

      const clean = text
        .replace(
          /```[\s\S]*?```/g,
          "Code block omitted."
        )
        .replace(
          /`([^`]+)`/g,
          "$1"
        )
        .replace(
          /#{1,6}\s/g,
          ""
        )
        .replace(
          /[*_~]+/g,
          ""
        )
        .replace(
          /\n+/g,
          ". "
        )
        .replace(
          /\s+/g,
          " "
        )
        .trim();

      if (!clean) return;

      /*
       * Keep utterances relatively short.
       * Chromium is much more reliable with
       * multiple short utterances than one
       * enormous utterance.
       */
      const chunks =
        clean.match(
          /[^.!?]+[.!?]+|[^.!?]+$/g
        ) || [clean];

      const voice =
        getPreferredVoice();

      let index = 0;

      const speakNext = () => {
        if (index >= chunks.length) {
          speakingUtteranceRef.current =
            null;

          setIsSpeaking(false);

          return;
        }

        const utterance =
          new SpeechSynthesisUtterance(
            chunks[index].trim()
          );

        if (voice) {
          utterance.voice = voice;
        }

        utterance.rate = 0.95;
        utterance.pitch = 1;
        utterance.volume = 1;

        speakingUtteranceRef.current =
          utterance;

        utterance.onstart = () => {
          setIsSpeaking(true);
        };

        utterance.onend = () => {
          index++;
          speakNext();
        };

        utterance.onerror = (event) => {
          if (
            event.error !==
              "canceled" &&
            event.error !==
              "interrupted"
          ) {
            console.error(
              "Speech synthesis error:",
              event.error
            );

            toast.error(
              "Text-to-speech failed."
            );
          }

          speakingUtteranceRef.current =
            null;

          setIsSpeaking(false);
        };

        window.speechSynthesis.speak(
          utterance
        );
      };

      /*
       * Some browsers require speechSynthesis
       * to be resumed before speaking.
       */
      try {
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }

      speakNext();
    },
    [
      voiceEnabled,
      isTTSSupported,
      stopSpeaking,
      getPreferredVoice,
    ]
  );

  /*
   * Cleanup.
   */
  useEffect(() => {
    return () => {
      shouldRestartRef.current =
        false;

      clearSilenceTimer();

      if (
        recognitionRef.current
      ) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }

      recognitionRef.current = null;

      if (isTTSSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [
    clearSilenceTimer,
    isTTSSupported,
  ]);

  return {
    isListening,
    isSpeaking,
    interimTranscript,
    hasPermission,
    isSupported,
    isTTSSupported,
    availableVoices,

    startListening,
    stopListening,
    toggleListening,

    speak,
    stopSpeaking,

    requestPermission,
  };
};

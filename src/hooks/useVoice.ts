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
  wakeWordEnabled?: boolean;
}

export const useVoice = (
  options: UseVoiceOptions = {}
) => {
  const {
    onTranscript,
    voiceEnabled = true,
    preferredVoice = "",
    silenceThresholdMs = 1800,
    wakeWordEnabled = false,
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

    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    const timer = setTimeout(
      loadVoices,
      500
    );

    return () => {
      clearTimeout(timer);

      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, [isTTSSupported]);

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

  const stopListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition || recognitionStateRef.current === "stopping") return;
    clearSilenceTimer();
    recognitionStateRef.current = "stopping";
    try { recognition.stop(); }
    catch { recognition.abort(); }
  }, [clearSilenceTimer]);

  const startListening = useCallback(() => {
    if (!isSupported || !SpeechRecognitionAPI) {
      toast.error("Voice input needs a browser with speech recognition and a secure connection.");
      return;
    }
    if (recognitionRef.current) return;
    const recognition = new SpeechRecognitionAPI();
    recognitionRef.current = recognition;
    recognitionStateRef.current = "starting";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || "en-US";
    transcriptRef.current = "";
    let failed = false;

    recognition.onstart = () => {
      if (recognitionRef.current !== recognition) return;
      setHasPermission(true);
      if (recognitionStateRef.current !== "stopping") recognitionStateRef.current = "listening";
      setIsListening(true);
    };
    recognition.onresult = event => {
      if (recognitionRef.current !== recognition || failed) return;
      // Each event contains the full current result list, including revised interim words.
      const words = Array.from({length: event.results.length}, (_, i) => event.results[i][0]?.transcript.trim());
      const phrase = words.filter(Boolean).join(" ");
      transcriptRef.current = wakeWordEnabled
        ? phrase.match(/\benma\b[\s,.:!?-]*(.*)$/is)?.[1]?.trim() ?? ""
        : phrase;
      setInterimTranscript(transcriptRef.current);
      clearSilenceTimer();
      if (transcriptRef.current && recognitionStateRef.current === "listening") {
        silenceTimerRef.current = setTimeout(stopListening, silenceThresholdMs);
      }
    };
    recognition.onerror = event => {
      if (recognitionRef.current !== recognition) return;
      failed = true;
      clearSilenceTimer();
      if (["not-allowed","service-not-allowed"].includes(event.error)) {
        setHasPermission(false);
        toast.error("Allow microphone access in your browser and try again.");
      } else if (event.error !== "aborted") {
        toast.error(event.error === "no-speech" ? "No speech detected. Try again." : "Voice input stopped (" + event.error + ").");
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      recognitionStateRef.current = "idle";
      setIsListening(false);
      if (failed) transcriptRef.current = "";
      submitTranscript();
    };
    try { recognition.start(); }
    catch {
      recognitionRef.current = null;
      recognitionStateRef.current = "idle";
      toast.error("Voice input could not start. Check microphone access and try again.");
    }
  }, [isSupported, SpeechRecognitionAPI, clearSilenceTimer, silenceThresholdMs, stopListening, submitTranscript, wakeWordEnabled]);

  const toggleListening = useCallback(() => {
    if (recognitionRef.current) stopListening();
    else startListening();
  }, [startListening, stopListening]);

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

      speakingUtteranceRef.current = null;
      window.speechSynthesis.cancel();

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
          if (speakingUtteranceRef.current !== utterance) return;
          setIsSpeaking(true);
        };

        utterance.onend = () => {
          if (speakingUtteranceRef.current !== utterance) return;
          index++;
          speakNext();
        };

        utterance.onerror = (event) => {
          if (speakingUtteranceRef.current !== utterance) return;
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
      speakingUtteranceRef.current = null;

      clearSilenceTimer();

      if (
        recognitionRef.current
      ) {
        try {
          const recognition = recognitionRef.current;
          recognitionRef.current = null;
          recognition.abort();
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


  };
};

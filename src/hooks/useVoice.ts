import { useState, useCallback, useRef, useEffect } from "react";
import { toast } from "sonner";

// ─── Web Speech API types ─────────────────────────────────────────────────────
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}
interface SpeechRecognitionResult {
  isFinal: boolean;
  [index: number]: { transcript: string; confidence: number };
}
interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}
interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}
interface SpeechRecognitionConstructor {
  new(): SpeechRecognitionInstance;
}
declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────
type RecognitionState = "idle" | "starting" | "listening" | "stopping";

interface UseVoiceOptions {
  onTranscript?: (text: string) => void;
  voiceEnabled?: boolean;
  preferredVoice?: string;
  /**
   * Milliseconds of silence after the last speech before auto-submitting.
   * Default: 1800ms — long enough to finish a sentence, short enough to feel instant.
   */
  silenceThresholdMs?: number;
}

export const useVoice = (options: UseVoiceOptions = {}) => {
  const {
    onTranscript,
    voiceEnabled = true,
    preferredVoice = "",
    silenceThresholdMs = 1800,
  } = options;

  // ── UI state ──────────────────────────────────────────────────────────────
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [interimTranscript, setInterimTranscript] = useState("");

  // ── Stable refs ───────────────────────────────────────────────────────────
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const recStateRef = useRef<RecognitionState>("idle");
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const accumulatedTranscriptRef = useRef(""); // builds up across continuous results

  const ttsKeepAliveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const networkRetryRef = useRef(0);
  const startListeningRef = useRef<(() => Promise<void>) | null>(null);


  // ── Environment ───────────────────────────────────────────────────────────
  const SpeechRecognitionAPI =
    typeof window !== "undefined"
      ? (window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null)
      : null;

  const isSecureContext =
    typeof window !== "undefined" &&
    (window.isSecureContext ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.protocol === "file:");

  const isSupported = !!SpeechRecognitionAPI && isSecureContext;
  const isTTSSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  // ─────────────────────────────────────────────────────────────────────────
  // Load voices — show ALL available voices, not just English
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isTTSSupported) return;

    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      if (!all.length) return;
      // Sort: neural/premium first, then by language, then alphabetical
      const sorted = [...all].sort((a, b) => {
        const qualityKw = ["neural", "natural", "premium", "enhanced", "wavenet"];
        const qa = qualityKw.some((k) => a.name.toLowerCase().includes(k)) ? 2 : 0;
        const qb = qualityKw.some((k) => b.name.toLowerCase().includes(k)) ? 2 : 0;
        if (qb !== qa) return qb - qa;
        // English first
        const ae = a.lang.startsWith("en") ? 1 : 0;
        const be = b.lang.startsWith("en") ? 1 : 0;
        if (be !== ae) return be - ae;
        return a.name.localeCompare(b.name);
      });
      setAvailableVoices(sorted);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    // Chrome often delays initial load — retry a few times
    const retryTimer = setInterval(() => {
      if (window.speechSynthesis.getVoices().length > 0) {
        loadVoices();
        clearInterval(retryTimer);
      }
    }, 300);
    setTimeout(() => clearInterval(retryTimer), 3000);

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      clearInterval(retryTimer);
    };
  }, [isTTSSupported]);

  // ─────────────────────────────────────────────────────────────────────────
  // Unlock speech synthesis on the first user gesture (browser autoplay policy)
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isTTSSupported) return;
    let unlocked = false;
    const unlock = () => {
      if (unlocked) return;
      unlocked = true;
      try {
        const u = new SpeechSynthesisUtterance(" ");
        u.volume = 0;
        window.speechSynthesis.speak(u);
      } catch {
        /* ignore */
      }
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [isTTSSupported]);


  // ─────────────────────────────────────────────────────────────────────────
  // Microphone permission
  // ─────────────────────────────────────────────────────────────────────────
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Microphone not accessible in this environment.");
      setHasPermission(false);
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setHasPermission(true);
      return true;
    } catch (err) {
      const e = err as DOMException;
      if (e.name === "NotAllowedError" || e.name === "PermissionDeniedError") {
        toast.error("Microphone access denied. Allow microphone access in your settings, then try again.");
      } else {
        toast.error("Could not access the microphone. Check your device settings.");
      }
      setHasPermission(false);
      return false;
    }
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // Silence timer — fires `silenceThresholdMs` after the last speech event
  // ─────────────────────────────────────────────────────────────────────────
  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const armSilenceTimer = useCallback(
    (text: string) => {
      clearSilenceTimer();
      silenceTimerRef.current = setTimeout(() => {
        silenceTimerRef.current = null;
        const final = text.trim();
        if (final && recStateRef.current === "listening") {
          // Stop recognition first, then fire transcript
          recStateRef.current = "stopping";
          if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch { /* ignore */ }
          }
          setInterimTranscript("");
          onTranscriptRef.current?.(final);
          accumulatedTranscriptRef.current = "";
        }
      }, silenceThresholdMs);
    },
    [clearSilenceTimer, silenceThresholdMs]
  );

  // ─────────────────────────────────────────────────────────────────────────
  // Destroy recognition instance cleanly
  // ─────────────────────────────────────────────────────────────────────────
  const destroyRecognition = useCallback(() => {
    clearSilenceTimer();
    if (recognitionRef.current) {
      recognitionRef.current.onstart = null;
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      try { recognitionRef.current.abort(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }
    accumulatedTranscriptRef.current = "";
    recStateRef.current = "idle";
    setIsListening(false);
    setInterimTranscript("");
  }, [clearSilenceTimer]);

  // ─────────────────────────────────────────────────────────────────────────
  // Start listening — continuous mode, silence-detection auto-submit
  // ─────────────────────────────────────────────────────────────────────────
  const startListening = useCallback(async () => {
    if (!isSupported) {
      toast.error(
        window.location.protocol === "file:"
          ? "Voice input requires the app to be served over HTTP. Use `npm run dev`."
          : "Speech recognition requires Chrome or Edge."
      );
      return;
    }
    if (recStateRef.current !== "idle") return;
    recStateRef.current = "starting";

    const permOk = hasPermission ?? (await requestPermission());
    if (!permOk) {
      recStateRef.current = "idle";
      return;
    }

    destroyRecognition();
    if (!SpeechRecognitionAPI) {
      recStateRef.current = "idle";
      return;
    }

    const rec = new SpeechRecognitionAPI();
    // ── Key settings ──────────────────────────────────────────────────────
    // continuous = true  → keeps listening across natural pauses
    // interimResults = true → gives real-time partial text for live display
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-US";
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;

    rec.onstart = () => {
      recStateRef.current = "listening";
      networkRetryRef.current = 0;
      setIsListening(true);
    };


    rec.onresult = (e: SpeechRecognitionEvent) => {
      let interim = "";
      let finalDelta = "";

      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          finalDelta += r[0].transcript;
        } else {
          interim += r[0].transcript;
        }
      }

      if (finalDelta) {
        accumulatedTranscriptRef.current += (
          accumulatedTranscriptRef.current ? " " : ""
        ) + finalDelta.trim();
      }

      // Show everything in the HUD: confirmed text + live interim
      const display = [accumulatedTranscriptRef.current, interim].filter(Boolean).join(" ");
      setInterimTranscript(display);

      // (Re-)arm the silence timer any time we receive speech
      if (display.trim()) {
        armSilenceTimer(accumulatedTranscriptRef.current + (interim ? " " + interim : ""));
      }
    };

    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      switch (e.error) {
        case "not-allowed":
        case "service-not-allowed":
          setHasPermission(false);
          toast.error("Microphone access denied. Check your browser permissions.");
          break;
        case "network": {
          // Chrome/Edge route speech recognition through an online service.
          // Transient failures are common — retry silently a couple of times.
          if (networkRetryRef.current < 2 && navigator.onLine) {
            networkRetryRef.current += 1;
            setTimeout(() => {
              if (recStateRef.current === "idle") void startListeningRef.current?.();
            }, 600);
          } else {
            networkRetryRef.current = 0;
            toast.error(
              navigator.onLine
                ? "Speech recognition service is unreachable. It needs an online connection (and can be blocked by VPNs, firewalls, or embedded previews). Open the app in its own Chrome/Edge tab, or type instead."
                : "You're offline. Chrome/Edge speech recognition requires an internet connection."
            );
          }
          break;
        }

        case "audio-capture":
          toast.error("No microphone detected. Connect a microphone and try again.");
          break;
        case "aborted":
        case "no-speech":
          // expected — not errors
          break;
        default:
          toast.error(`Voice input error: ${e.error}. Try again.`);
      }
      clearSilenceTimer();
      recognitionRef.current = null;
      accumulatedTranscriptRef.current = "";
      recStateRef.current = "idle";
      setIsListening(false);
      setInterimTranscript("");
    };

    rec.onend = () => {
      clearSilenceTimer();
      recognitionRef.current = null;
      accumulatedTranscriptRef.current = "";
      recStateRef.current = "idle";
      setIsListening(false);
      setInterimTranscript("");
    };

    setTimeout(() => {
      if (!recognitionRef.current) return;
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.error("Failed to start recognition:", err);
        toast.error("Failed to start voice input. Try again.");
        recStateRef.current = "idle";
        setIsListening(false);
        recognitionRef.current = null;
      }
    }, 80);
  }, [
    isSupported,
    hasPermission,
    requestPermission,
    destroyRecognition,
    SpeechRecognitionAPI,
    armSilenceTimer,
    clearSilenceTimer,
  ]);

  startListeningRef.current = startListening;



  // ─────────────────────────────────────────────────────────────────────────
  // Stop listening (manual)
  // ─────────────────────────────────────────────────────────────────────────
  const stopListening = useCallback(() => {
    if (recStateRef.current === "idle") return;
    clearSilenceTimer();
    recStateRef.current = "stopping";
    // If we have accumulated text, fire it before stopping
    const pending = accumulatedTranscriptRef.current.trim();
    if (pending) {
      setInterimTranscript("");
      accumulatedTranscriptRef.current = "";
      onTranscriptRef.current?.(pending);
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { destroyRecognition(); }
    }
  }, [clearSilenceTimer, destroyRecognition]);

  const toggleListening = useCallback(() => {
    recStateRef.current === "idle" ? void startListening() : stopListening();
  }, [startListening, stopListening]);

  // ─────────────────────────────────────────────────────────────────────────
  // TTS helpers
  // ─────────────────────────────────────────────────────────────────────────
  const stopTTSKeepAlive = useCallback(() => {
    if (ttsKeepAliveRef.current) {
      clearInterval(ttsKeepAliveRef.current);
      ttsKeepAliveRef.current = null;
    }
  }, []);

  const startTTSKeepAlive = useCallback(() => {
    stopTTSKeepAlive();
    ttsKeepAliveRef.current = setInterval(() => {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      } else {
        stopTTSKeepAlive();
      }
    }, 10_000);
  }, [stopTTSKeepAlive]);

  const getPreferredVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (!availableVoices.length) return null;
    if (preferredVoice) {
      const found = availableVoices.find((v) => v.name === preferredVoice);
      if (found) return found;
    }
    const qualityKw = ["neural", "natural", "premium", "enhanced", "wavenet"];
    for (const kw of qualityKw) {
      const v = availableVoices.find((v) => v.name.toLowerCase().includes(kw));
      if (v) return v;
    }
    const google = availableVoices.find((v) => v.name.toLowerCase().includes("google"));
    if (google) return google;
    const ms = availableVoices.find((v) => v.name.toLowerCase().includes("microsoft"));
    if (ms) return ms;
    return availableVoices[0] ?? null;
  }, [availableVoices, preferredVoice]);

  // ─────────────────────────────────────────────────────────────────────────
  // TTS — stop speaking
  // ─────────────────────────────────────────────────────────────────────────
  const stopSpeaking = useCallback(() => {
    stopTTSKeepAlive();
    currentUtteranceRef.current = null;
    if (isTTSSupported) window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [isTTSSupported, stopTTSKeepAlive]);

  // ─────────────────────────────────────────────────────────────────────────
  // TTS — speak text
  // ─────────────────────────────────────────────────────────────────────────
  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled || !text.trim()) return;
      if (!isTTSSupported) {
        toast.error("Text-to-speech is not available in this browser.");
        return;
      }
      stopSpeaking();

      const clean = text
        .replace(/```[\s\S]*?```/g, "code block omitted")
        .replace(/`[^`]+`/g, (m) => m.slice(1, -1))
        .replace(/#{1,6}\s/g, "")
        .replace(/[*_~]+/g, "")
        .replace(/\n{2,}/g, ". ")
        .replace(/\n/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (!clean) return;

      const MAX_SINGLE = 400;
      const segments =
        clean.length <= MAX_SINGLE
          ? [clean]
          : (clean.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()).filter(Boolean) ?? [clean]);

      const voice = getPreferredVoice();
      let idx = 0;

      const speakNext = () => {
        if (idx >= segments.length) {
          stopTTSKeepAlive();
          currentUtteranceRef.current = null;
          setIsSpeaking(false);
          return;
        }
        const u = new SpeechSynthesisUtterance(segments[idx]);
        if (voice) u.voice = voice;
        u.rate = 0.92;
        u.pitch = 1.0;
        u.volume = 1.0;
        currentUtteranceRef.current = u;
        u.onstart = () => {
          if (idx === 0) { setIsSpeaking(true); startTTSKeepAlive(); }
        };
        u.onend = () => { idx++; speakNext(); };
        u.onerror = (ev) => {
          if (ev.error !== "interrupted" && ev.error !== "canceled") {
            console.error("TTS error:", ev.error);
          }
          stopTTSKeepAlive();
          currentUtteranceRef.current = null;
          setIsSpeaking(false);
        };
        window.speechSynthesis.speak(u);
      };
      speakNext();
    },
    [voiceEnabled, isTTSSupported, getPreferredVoice, stopSpeaking, startTTSKeepAlive, stopTTSKeepAlive]
  );

  // ─────────────────────────────────────────────────────────────────────────
  // Cleanup on unmount
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      destroyRecognition();
      stopTTSKeepAlive();
      if (isTTSSupported) window.speechSynthesis.cancel();
    };
  }, [destroyRecognition, isTTSSupported, stopTTSKeepAlive]);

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

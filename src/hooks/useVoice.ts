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
  new (): SpeechRecognitionInstance;
}
declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export type VoiceStatus =
  | "unsupported"
  | "blocked-frame"
  | "denied"
  | "idle"
  | "listening"
  | "speaking";

interface UseVoiceOptions {
  onTranscript?: (text: string) => void;
  voiceEnabled?: boolean;
  preferredVoice?: string;
  /** Silence (ms) after the last speech before auto-submitting. */
  silenceThresholdMs?: number;
}

const isInIframe = () => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

export const useVoice = (options: UseVoiceOptions = {}) => {
  const {
    onTranscript,
    voiceEnabled = true,
    preferredVoice = "",
    silenceThresholdMs = 1600,
  } = options;

  // ── UI state ──────────────────────────────────────────────────────────────
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [lastError, setLastError] = useState<string | null>(null);

  // ── Refs ──────────────────────────────────────────────────────────────────
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  /** True while the user wants an active listening SESSION (survives onend). */
  const sessionActiveRef = useRef(false);
  /** True while a recognition instance is actually running. */
  const runningRef = useRef(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const accumulatedRef = useRef("");

  const ttsKeepAliveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const voicesReadyRef = useRef(false);
  const ttsUnlockedRef = useRef(false);
  const networkRetryRef = useRef(0);

  // ── Environment ───────────────────────────────────────────────────────────
  const SpeechRecognitionAPI =
    typeof window !== "undefined"
      ? window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
      : null;

  const isSecureContext =
    typeof window !== "undefined" &&
    (window.isSecureContext ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const isSupported = !!SpeechRecognitionAPI && isSecureContext;
  const isTTSSupported = typeof window !== "undefined" && "speechSynthesis" in window;
  const embedded = typeof window !== "undefined" && isInIframe();

  // ─────────────────────────────────────────────────────────────────────────
  // Load synthesis voices
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isTTSSupported) return;

    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      if (!all.length) return false;
      const qualityKw = ["neural", "natural", "premium", "enhanced", "wavenet"];
      const sorted = [...all].sort((a, b) => {
        const qa = qualityKw.some((k) => a.name.toLowerCase().includes(k)) ? 2 : 0;
        const qb = qualityKw.some((k) => b.name.toLowerCase().includes(k)) ? 2 : 0;
        if (qb !== qa) return qb - qa;
        const ae = a.lang.startsWith("en") ? 1 : 0;
        const be = b.lang.startsWith("en") ? 1 : 0;
        if (be !== ae) return be - ae;
        return a.name.localeCompare(b.name);
      });
      setAvailableVoices(sorted);
      voicesReadyRef.current = true;
      return true;
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    const retryTimer = setInterval(() => {
      if (loadVoices()) clearInterval(retryTimer);
    }, 250);
    const stopTimer = setTimeout(() => clearInterval(retryTimer), 5000);

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      clearInterval(retryTimer);
      clearTimeout(stopTimer);
    };
  }, [isTTSSupported]);

  // ─────────────────────────────────────────────────────────────────────────
  // Unlock synthesis on the first user gesture (autoplay policy)
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isTTSSupported) return;
    const unlock = () => {
      if (ttsUnlockedRef.current) return;
      ttsUnlockedRef.current = true;
      try {
        const u = new SpeechSynthesisUtterance(" ");
        u.volume = 0;
        u.rate = 2;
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
  // Microphone permission (cached)
  // ─────────────────────────────────────────────────────────────────────────
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setHasPermission(false);
      setLastError(
        embedded
          ? "Microphone is blocked inside this embedded preview. Open the app in its own tab."
          : "Microphone is not accessible in this browser."
      );
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setHasPermission(true);
      setLastError(null);
      return true;
    } catch (err) {
      const e = err as DOMException;
      setHasPermission(false);
      if (e.name === "NotAllowedError" || e.name === "PermissionDeniedError") {
        setLastError(
          embedded
            ? "Microphone permission is not granted to the embedded preview. Open the app in its own tab, then allow the mic."
            : "Microphone access denied. Allow it in your browser's site settings, then try again."
        );
      } else if (e.name === "NotFoundError" || e.name === "DevicesNotFoundError") {
        setLastError("No microphone detected. Connect one and try again.");
      } else {
        setLastError("Could not access the microphone. Check your device settings.");
      }
      return false;
    }
  }, [embedded]);

  // Probe the permission state once, without prompting.
  useEffect(() => {
    let cancelled = false;
    const probe = async () => {
      try {
        const perms = (navigator as Navigator & { permissions?: Permissions }).permissions;
        if (!perms?.query) return;
        const status = await perms.query({ name: "microphone" as PermissionName });
        if (cancelled) return;
        if (status.state === "granted") setHasPermission(true);
        else if (status.state === "denied") setHasPermission(false);
        status.onchange = () => {
          if (status.state === "granted") {
            setHasPermission(true);
            setLastError(null);
          } else if (status.state === "denied") setHasPermission(false);
        };
      } catch {
        /* Firefox/Safari may not support the microphone permission name */
      }
    };
    void probe();
    return () => {
      cancelled = true;
    };
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // Silence timer → auto submit
  // ─────────────────────────────────────────────────────────────────────────
  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopSessionRef = useRef<(() => void) | null>(null);

  const armSilenceTimer = useCallback(
    (text: string) => {
      clearSilenceTimer();
      silenceTimerRef.current = setTimeout(() => {
        silenceTimerRef.current = null;
        const final = text.trim();
        if (final && sessionActiveRef.current) {
          stopSessionRef.current?.();
          onTranscriptRef.current?.(final);
        }
      }, silenceThresholdMs);
    },
    [clearSilenceTimer, silenceThresholdMs]
  );

  // ─────────────────────────────────────────────────────────────────────────
  // Recognition instance lifecycle
  // ─────────────────────────────────────────────────────────────────────────
  const detachRecognition = useCallback(() => {
    const rec = recognitionRef.current;
    if (!rec) return;
    rec.onstart = null;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      rec.abort();
    } catch {
      /* ignore */
    }
    recognitionRef.current = null;
    runningRef.current = false;
  }, []);

  /** Ends the whole listening session (does NOT fire the transcript). */
  const endSession = useCallback(() => {
    sessionActiveRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    clearSilenceTimer();
    detachRecognition();
    accumulatedRef.current = "";
    setIsListening(false);
    setInterimTranscript("");
  }, [clearSilenceTimer, detachRecognition]);

  stopSessionRef.current = endSession;

  /** Spins up one recognition instance for the current session. */
  const spawnRecognition = useCallback(() => {
    if (!SpeechRecognitionAPI || !sessionActiveRef.current || runningRef.current) return;

    const rec = new SpeechRecognitionAPI();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-US";
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;

    rec.onstart = () => {
      runningRef.current = true;
      networkRetryRef.current = 0;
      setIsListening(true);
      setLastError(null);
    };

    rec.onresult = (e: SpeechRecognitionEvent) => {
      let interim = "";
      let finalDelta = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalDelta += r[0].transcript;
        else interim += r[0].transcript;
      }
      if (finalDelta.trim()) {
        accumulatedRef.current +=
          (accumulatedRef.current ? " " : "") + finalDelta.trim();
      }
      const display = [accumulatedRef.current, interim].filter(Boolean).join(" ");
      setInterimTranscript(display);
      if (display.trim()) armSilenceTimer(display);
    };

    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      switch (e.error) {
        case "not-allowed":
        case "service-not-allowed":
          setHasPermission(false);
          setLastError(
            embedded
              ? "Microphone blocked in the embedded preview. Open the app in its own tab."
              : "Microphone access denied. Check your browser permissions."
          );
          sessionActiveRef.current = false;
          break;
        case "network":
          if (networkRetryRef.current < 3 && navigator.onLine) {
            networkRetryRef.current += 1;
          } else {
            setLastError(
              navigator.onLine
                ? "Speech recognition service is unreachable. Chrome/Edge route it online — VPNs, firewalls or embedded previews can block it."
                : "You're offline. Speech recognition needs an internet connection."
            );
            sessionActiveRef.current = false;
          }
          break;
        case "audio-capture":
          setLastError("No microphone detected. Connect one and try again.");
          sessionActiveRef.current = false;
          break;
        case "aborted":
        case "no-speech":
          // expected during pauses — the session auto-restarts in onend
          break;
        default:
          setLastError(`Voice input error: ${e.error}`);
      }
    };

    rec.onend = () => {
      runningRef.current = false;
      recognitionRef.current = null;
      if (sessionActiveRef.current) {
        // Chrome silently ends recognition on pauses — keep the session alive.
        restartTimerRef.current = setTimeout(() => {
          restartTimerRef.current = null;
          spawnRecognition();
        }, 250);
      } else {
        clearSilenceTimer();
        accumulatedRef.current = "";
        setIsListening(false);
        setInterimTranscript("");
      }
    };

    try {
      rec.start();
    } catch {
      // start() throws if a previous instance hasn't fully released yet
      runningRef.current = false;
      recognitionRef.current = null;
      if (sessionActiveRef.current) {
        restartTimerRef.current = setTimeout(() => {
          restartTimerRef.current = null;
          spawnRecognition();
        }, 300);
      }
    }
  }, [SpeechRecognitionAPI, armSilenceTimer, clearSilenceTimer, embedded]);

  // ─────────────────────────────────────────────────────────────────────────
  // Public: start / stop / toggle
  // ─────────────────────────────────────────────────────────────────────────
  const startListening = useCallback(async () => {
    if (!isSupported) {
      const msg = !SpeechRecognitionAPI
        ? "Voice input needs Chrome, Edge or another Chromium browser."
        : "Voice input requires a secure (https) context.";
      setLastError(msg);
      toast.error(msg);
      return;
    }
    if (sessionActiveRef.current) return;

    const permOk = hasPermission === true ? true : await requestPermission();
    if (!permOk) {
      toast.error(lastError ?? "Microphone unavailable.");
      return;
    }

    detachRecognition();
    accumulatedRef.current = "";
    setInterimTranscript("");
    sessionActiveRef.current = true;
    spawnRecognition();
  }, [
    isSupported,
    SpeechRecognitionAPI,
    hasPermission,
    requestPermission,
    detachRecognition,
    spawnRecognition,
    lastError,
  ]);

  /** Manual stop — sends whatever has been captured so far. */
  const stopListening = useCallback(() => {
    if (!sessionActiveRef.current) return;
    const pending = accumulatedRef.current.trim() || interimTranscript.trim();
    endSession();
    if (pending) onTranscriptRef.current?.(pending);
  }, [endSession, interimTranscript]);

  const toggleListening = useCallback(() => {
    if (sessionActiveRef.current) stopListening();
    else void startListening();
  }, [startListening, stopListening]);

  // ─────────────────────────────────────────────────────────────────────────
  // TTS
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
      const v = availableVoices.find((x) => x.name.toLowerCase().includes(kw));
      if (v) return v;
    }
    return (
      availableVoices.find((v) => v.name.toLowerCase().includes("google")) ??
      availableVoices.find((v) => v.name.toLowerCase().includes("microsoft")) ??
      availableVoices[0] ??
      null
    );
  }, [availableVoices, preferredVoice]);

  const stopSpeaking = useCallback(() => {
    stopTTSKeepAlive();
    if (isTTSSupported) window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [isTTSSupported, stopTTSKeepAlive]);

  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled || !text.trim()) return;
      if (!isTTSSupported) {
        toast.error("Text-to-speech is not available in this browser.");
        return;
      }

      const clean = text
        .replace(/```[\s\S]*?```/g, "code block omitted")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/#{1,6}\s/g, "")
        .replace(/[*_~>]+/g, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/\n{2,}/g, ". ")
        .replace(/\n/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (!clean) return;

      const MAX_SINGLE = 220;
      const segments: string[] = [];
      if (clean.length <= MAX_SINGLE) {
        segments.push(clean);
      } else {
        const sentences = clean.match(/[^.!?]+[.!?]*/g) ?? [clean];
        let buf = "";
        for (const s of sentences) {
          if ((buf + s).length > MAX_SINGLE && buf) {
            segments.push(buf.trim());
            buf = s;
          } else {
            buf += s;
          }
        }
        if (buf.trim()) segments.push(buf.trim());
      }

      // Cancel any current speech, then start on the next tick — Chrome drops
      // utterances queued in the same tick as cancel().
      window.speechSynthesis.cancel();
      stopTTSKeepAlive();

      const run = () => {
        const voice = getPreferredVoice();
        let idx = 0;
        let started = false;

        const speakNext = () => {
          if (idx >= segments.length) {
            stopTTSKeepAlive();
            setIsSpeaking(false);
            return;
          }
          const u = new SpeechSynthesisUtterance(segments[idx]);
          if (voice) {
            u.voice = voice;
            u.lang = voice.lang;
          }
          u.rate = 1;
          u.pitch = 1;
          u.volume = 1;
          u.onstart = () => {
            started = true;
            if (idx === 0) {
              setIsSpeaking(true);
              startTTSKeepAlive();
            }
          };
          u.onend = () => {
            idx++;
            speakNext();
          };
          u.onerror = (ev) => {
            const err = (ev as SpeechSynthesisErrorEvent).error;
            if (err !== "interrupted" && err !== "canceled") {
              console.error("TTS error:", err);
            }
            stopTTSKeepAlive();
            setIsSpeaking(false);
          };
          window.speechSynthesis.speak(u);
        };

        setIsSpeaking(true);
        speakNext();

        // Safety net: if nothing started within 700ms, retry once.
        setTimeout(() => {
          if (!started && !window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            idx = 0;
            speakNext();
          }
        }, 700);
      };

      // Wait briefly for the voice list on the very first utterance.
      if (!voicesReadyRef.current && !availableVoices.length) {
        setTimeout(run, 250);
      } else {
        setTimeout(run, 60);
      }
    },
    [
      voiceEnabled,
      isTTSSupported,
      availableVoices.length,
      getPreferredVoice,
      startTTSKeepAlive,
      stopTTSKeepAlive,
    ]
  );

  // ── Cleanup ───────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      sessionActiveRef.current = false;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      detachRecognition();
      stopTTSKeepAlive();
      if (isTTSSupported) window.speechSynthesis.cancel();
    };
  }, [detachRecognition, isTTSSupported, stopTTSKeepAlive]);

  const status: VoiceStatus = !isSupported
    ? "unsupported"
    : hasPermission === false
    ? embedded
      ? "blocked-frame"
      : "denied"
    : isSpeaking
    ? "speaking"
    : isListening
    ? "listening"
    : "idle";

  return {
    isListening,
    isSpeaking,
    interimTranscript,
    hasPermission,
    isSupported,
    isTTSSupported,
    isEmbedded: embedded,
    availableVoices,
    status,
    lastError,
    startListening,
    stopListening,
    toggleListening,
    speak,
    stopSpeaking,
    requestPermission,
  };
};

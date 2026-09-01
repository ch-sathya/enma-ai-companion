import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, User, Volume2, Mic, Check, Play, Square,
  ChevronDown, Search, Settings2, Palette, Cpu,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { GlassCard } from "@/components/GlassCard";
import { ThemePanel } from "@/components/ThemePanel";
import { UserPreferences } from "@/hooks/useUserPreferences";

interface SettingsPopupProps {
  isOpen: boolean;
  onClose: () => void;
  preferences: UserPreferences;
  onSave: (updates: Partial<UserPreferences>) => Promise<void>;
  /** Called when user clicks "Model & Prompt →" redirect card */
  onOpenModelPopup?: () => void;
  /** Called when user clicks "Provider →" redirect card */
  onOpenProviderSettings?: () => void;
}

type Tab = "profile" | "voice" | "appearance";

const getVoiceQuality = (v: SpeechSynthesisVoice): "premium" | "standard" => {
  const n = v.name.toLowerCase();
  return n.includes("neural") || n.includes("natural") || n.includes("premium") ||
    n.includes("enhanced") || n.includes("wavenet") || n.includes("hd")
    ? "premium" : "standard";
};

const getVoiceDescription = (v: SpeechSynthesisVoice): string => {
  const n = v.name.toLowerCase();
  if (n.includes("neural") || n.includes("natural")) return "Neural · Natural";
  if (n.includes("wavenet")) return "WaveNet · Realistic";
  if (n.includes("premium") || n.includes("enhanced") || n.includes("hd")) return "Premium Quality";
  if (v.name.includes("Google")) return "Google Voice";
  if (v.name.includes("Microsoft")) return "Microsoft Voice";
  if (v.name.includes("Apple")) return "Apple Voice";
  if (v.localService) return "Offline Available";
  return v.lang;
};

const cleanName = (v: SpeechSynthesisVoice) =>
  v.name.replace(/^(Microsoft|Google|Apple)\s+/i, "");

const groupVoices = (voices: SpeechSynthesisVoice[]) => {
  const map: Record<string, SpeechSynthesisVoice[]> = {};
  for (const v of voices) {
    const base = (v.lang || "Other").split("-")[0].toUpperCase();
    const label: Record<string, string> = {
      EN: "English", FR: "French", ES: "Spanish", DE: "German",
      IT: "Italian", PT: "Portuguese", JA: "Japanese", KO: "Korean",
      ZH: "Chinese", AR: "Arabic", HI: "Hindi",
    };
    const group = label[base] ?? v.lang ?? "Other";
    (map[group] ??= []).push(v);
  }
  return Object.entries(map).sort(([a], [b]) =>
    a === "English" ? -1 : b === "English" ? 1 : a.localeCompare(b)
  );
};

export const SettingsPopup = ({
  isOpen, onClose, preferences, onSave,
  onOpenModelPopup, onOpenProviderSettings,
}: SettingsPopupProps) => {
  const [tab, setTab] = useState<Tab>("profile");
  const [displayNameVal, setDisplayNameVal] = useState(preferences.display_name || "");
  const [voiceEnabled, setVoiceEnabled] = useState(preferences.voice_enabled);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(preferences.wake_word_enabled);
  const [preferredVoice, setPreferredVoice] = useState(preferences.preferred_voice);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [allVoices, setAllVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicesLoading, setVoicesLoading] = useState(true);
  const [previewPlaying, setPreviewPlaying] = useState<string | null>(null);
  const [voiceSearch, setVoiceSearch] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(["English"]));

  // Load ALL voices
  useEffect(() => {
    if (!("speechSynthesis" in window)) { setVoicesLoading(false); return; }
    const load = () => {
      const vs = window.speechSynthesis.getVoices();
      if (!vs.length) return false;
      const sorted = [...vs].sort((a, b) => {
        const kw = ["neural", "natural", "premium", "enhanced", "wavenet", "hd"];
        const qa = kw.some(k => a.name.toLowerCase().includes(k)) ? 2 : 0;
        const qb = kw.some(k => b.name.toLowerCase().includes(k)) ? 2 : 0;
        if (qb !== qa) return qb - qa;
        const ae = a.lang.startsWith("en") ? 1 : 0;
        const be = b.lang.startsWith("en") ? 1 : 0;
        if (be !== ae) return be - ae;
        return a.name.localeCompare(b.name);
      });
      setAllVoices(sorted);
      setVoicesLoading(false);
      return true;
    };
    if (!load()) {
      window.speechSynthesis.onvoiceschanged = () => load();
      let tries = 0;
      const t = setInterval(() => { if (load() || ++tries > 15) { clearInterval(t); setVoicesLoading(false); } }, 250);
      return () => { clearInterval(t); window.speechSynthesis.onvoiceschanged = null; };
    }
    return () => { window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setDisplayNameVal(preferences.display_name || "");
    setVoiceEnabled(preferences.voice_enabled);
    setWakeWordEnabled(preferences.wake_word_enabled);
    setPreferredVoice(preferences.preferred_voice);
    setVoiceSearch("");
    setTab("profile");
  }, [isOpen, preferences]);

  const filteredVoices = useMemo(() =>
    voiceSearch.trim()
      ? allVoices.filter(v => v.name.toLowerCase().includes(voiceSearch.toLowerCase()) || v.lang.toLowerCase().includes(voiceSearch.toLowerCase()))
      : allVoices,
    [allVoices, voiceSearch]
  );
  const grouped = useMemo(() => groupVoices(filteredVoices), [filteredVoices]);

  const toggleGroup = (label: string) =>
    setExpandedGroups(prev => { const s = new Set(prev); s.has(label) ? s.delete(label) : s.add(label); return s; });

  const previewVoice = (name: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setPreviewPlaying(name);
    const u = new SpeechSynthesisUtterance("Hello! I'm Enma, your AI assistant.");
    const v = allVoices.find(v => v.name === name);
    if (v) u.voice = v;
    u.rate = 0.92;
    u.onend = () => setPreviewPlaying(null);
    u.onerror = () => setPreviewPlaying(null);
    window.speechSynthesis.speak(u);
  };

  const handleSave = async () => {
    setIsSaving(true);
    await onSave({
      display_name: displayNameVal || null,
      voice_enabled: voiceEnabled,
      wake_word_enabled: wakeWordEnabled,
      preferred_voice: preferredVoice,
    });
    setIsSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const TABS: { id: Tab; label: string; icon: typeof User }[] = [
    { id: "profile", label: "Profile", icon: User },
    { id: "voice", label: "Voice", icon: Volume2 },
    { id: "appearance", label: "Theme", icon: Palette },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50" onClick={onClose} />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="fixed left-4 right-4 top-[5%] z-50 mx-auto max-w-md"
          >
            <GlassCard variant="clean" className="flex flex-col max-h-[calc(100dvh-3rem)] overflow-hidden border border-white/10 rounded-2xl shadow-2xl">

              {/* Header */}
              <div className="flex-shrink-0 flex items-center justify-between px-5 py-4 border-b border-white/5">
                <h2 className="font-semibold text-foreground text-sm tracking-wide">Settings</h2>
                <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground transition-all">
                  <X size={16} />
                </button>
              </div>

              {/* Tab bar */}
              <div className="flex-shrink-0 flex gap-1 px-4 py-2 border-b border-white/5 bg-white/[0.02]">
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setTab(id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      tab === id
                        ? "bg-white/10 text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                    }`}
                  >
                    <Icon size={12} />
                    {label}
                  </button>
                ))}
              </div>

              {/* Scrollable body */}
              <div className="flex-1 min-h-0 overflow-y-auto">
                <AnimatePresence mode="wait">
                  {/* ── Profile tab ─────────────────────────────────────── */}
                  {tab === "profile" && (
                    <motion.div key="profile" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.14 }} className="px-5 py-4 space-y-5">

                      {/* Display name */}
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider">Your name</Label>
                        <Input
                          value={displayNameVal}
                          onChange={e => setDisplayNameVal(e.target.value)}
                          placeholder="What should Enma call you?"
                          className="bg-white/5 border-white/10 focus:border-white/20 rounded-xl text-sm"
                        />
                        <p className="text-[11px] text-muted-foreground/60">Enma will address you by this name.</p>
                      </div>

                      <div className="border-t border-white/5" />

                      {/* Redirect cards — each setting has ONE home */}
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider">Quick links</Label>
                        <p className="text-[11px] text-muted-foreground/60 -mt-1">
                          Each setting lives in exactly one place.
                        </p>

                        {onOpenModelPopup && (
                          <button
                            onClick={() => { onClose(); onOpenModelPopup(); }}
                            className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] hover:border-white/[0.12] transition-all text-left group"
                          >
                            <div className="p-2 rounded-lg bg-white/5 group-hover:bg-white/10 transition-colors">
                              <Settings2 size={14} className="text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-foreground font-medium">Model & Prompt</p>
                              <p className="text-[11px] text-muted-foreground/70">Choose model, system prompt, temperature, token limit</p>
                            </div>
                            <ChevronDown size={13} className="text-muted-foreground/50 -rotate-90 group-hover:text-foreground transition-colors" />
                          </button>
                        )}

                        {onOpenProviderSettings && (
                          <button
                            onClick={() => { onClose(); onOpenProviderSettings(); }}
                            className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] hover:border-white/[0.12] transition-all text-left group"
                          >
                            <div className="p-2 rounded-lg bg-white/5 group-hover:bg-white/10 transition-colors">
                              <Cpu size={14} className="text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-foreground font-medium">Provider & API Key</p>
                              <p className="text-[11px] text-muted-foreground/70">OpenAI, Anthropic, Gemini, Groq, Ollama, Custom</p>
                            </div>
                            <ChevronDown size={13} className="text-muted-foreground/50 -rotate-90 group-hover:text-foreground transition-colors" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {/* ── Voice tab ───────────────────────────────────────── */}
                  {tab === "voice" && (
                    <motion.div key="voice" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.14 }} className="px-5 py-4 space-y-4">

                      {/* Voice responses toggle */}
                      <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                        <div>
                          <p className="text-sm font-medium text-foreground">Voice Responses</p>
                          <p className="text-[11px] text-muted-foreground/70 mt-0.5">Enma speaks replies aloud</p>
                        </div>
                        <Switch checked={voiceEnabled} onCheckedChange={setVoiceEnabled} />
                      </div>

                      {/* Wake word toggle */}
                      <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                        <div>
                          <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                            <Mic size={12} className="text-muted-foreground" />Wake Word
                          </p>
                          <p className="text-[11px] text-muted-foreground/70 mt-0.5">Say "Enma" to start talking</p>
                        </div>
                        <Switch checked={wakeWordEnabled} onCheckedChange={setWakeWordEnabled} />
                      </div>

                      {/* Voice selector */}
                      <AnimatePresence>
                        {voiceEnabled && (
                          <motion.div key="voicepicker" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }} className="overflow-hidden space-y-3">

                            <div className="flex items-center justify-between">
                              <Label className="text-xs text-muted-foreground uppercase tracking-wider">Voice</Label>
                              {allVoices.length > 0 && (
                                <span className="text-[10px] text-muted-foreground/50">{allVoices.length} available</span>
                              )}
                            </div>

                            {allVoices.length > 6 && (
                              <div className="relative">
                                <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 pointer-events-none" />
                                <input value={voiceSearch} onChange={e => setVoiceSearch(e.target.value)}
                                  placeholder="Search voices…"
                                  className="w-full pl-8 pr-3 py-2 bg-white/5 border border-white/10 rounded-xl text-sm text-foreground placeholder:text-muted-foreground/40 outline-none focus:border-white/20" />
                              </div>
                            )}

                            {voicesLoading && (
                              <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                                <div className="w-3 h-3 border border-white/20 border-t-white/60 rounded-full animate-spin" />Loading voices…
                              </div>
                            )}

                            {!voicesLoading && allVoices.length === 0 && (
                              <p className="text-xs text-muted-foreground/60 py-2">No voices found. Try Chrome or Edge.</p>
                            )}

                            {!voicesLoading && grouped.length > 0 && (
                              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                                {grouped.map(([groupLabel, voices]) => (
                                  <div key={groupLabel} className="rounded-xl overflow-hidden border border-white/[0.06]">
                                    <button onClick={() => toggleGroup(groupLabel)}
                                      className="w-full flex items-center justify-between px-3 py-2 bg-white/[0.04] hover:bg-white/[0.07] transition-colors">
                                      <span className="text-xs font-medium text-muted-foreground">
                                        {groupLabel} <span className="text-muted-foreground/40">({voices.length})</span>
                                      </span>
                                      <motion.div animate={{ rotate: expandedGroups.has(groupLabel) ? 180 : 0 }} transition={{ duration: 0.16 }}>
                                        <ChevronDown size={12} className="text-muted-foreground/50" />
                                      </motion.div>
                                    </button>
                                    <AnimatePresence initial={false}>
                                      {expandedGroups.has(groupLabel) && (
                                        <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
                                          transition={{ duration: 0.16 }} className="overflow-hidden">
                                          {voices.map(voice => {
                                            const sel = preferredVoice === voice.name;
                                            const playing = previewPlaying === voice.name;
                                            return (
                                              <div key={voice.name} onClick={() => setPreferredVoice(voice.name)}
                                                className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-all group border-t border-white/[0.04] ${sel ? "bg-white/10" : "hover:bg-white/[0.05]"}`}>
                                                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 transition-all ${sel ? "bg-white" : "bg-white/10 group-hover:bg-white/30"}`} />
                                                <div className="flex-1 min-w-0">
                                                  <div className="flex items-center gap-2">
                                                    <span className={`text-sm truncate ${sel ? "text-foreground font-medium" : "text-muted-foreground group-hover:text-foreground"}`}>
                                                      {cleanName(voice)}
                                                    </span>
                                                    {getVoiceQuality(voice) === "premium" && (
                                                      <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-white/10 text-white/60">
                                                        Premium
                                                      </span>
                                                    )}
                                                  </div>
                                                  <p className="text-[10px] text-muted-foreground/50 mt-0.5">
                                                    {getVoiceDescription(voice)}
                                                    {voice.localService && <span className="ml-1.5 text-emerald-400/60">· Offline</span>}
                                                  </p>
                                                </div>
<<<<<<< HEAD
                                                <button onClick={e => { e.stopPropagation(); playing ? window.speechSynthesis.cancel() || setPreviewPlaying(null) : previewVoice(voice.name); }}
=======
                                                <button onClick={e => { e.stopPropagation(); if (playing) { window.speechSynthesis.cancel(); setPreviewPlaying(null); } else { previewVoice(voice.name); } }}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                                                  className={`p-1.5 rounded-lg flex-shrink-0 transition-all ${playing ? "bg-white/20 text-foreground" : "bg-white/5 text-muted-foreground/50 hover:bg-white/10 hover:text-foreground opacity-0 group-hover:opacity-100"}`}>
                                                  {playing ? <Square size={10} /> : <Play size={10} />}
                                                </button>
                                              </div>
                                            );
                                          })}
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                ))}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )}

                  {/* ── Appearance tab ──────────────────────────────────── */}
                  {tab === "appearance" && (
                    <motion.div key="appearance" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.14 }} className="px-5 py-4">
                      <ThemePanel />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer */}
              <div className="flex-shrink-0 px-5 py-3.5 border-t border-white/5 bg-background/40">
                <button onClick={handleSave} disabled={isSaving}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 hover:border-white/20 text-sm font-medium text-foreground transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                  {saved ? <><Check size={14} />Saved!</> : isSaving ? "Saving…" : "Save Settings"}
                </button>
              </div>
            </GlassCard>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

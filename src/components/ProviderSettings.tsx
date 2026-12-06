import { useEffect, useMemo, useState } from "react";
import {
  X,
  Eye,
  EyeOff,
  ExternalLink,
  Check,
  AlertCircle,
  Loader2,
  Key,
  RefreshCw,
  Search,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GlassCard } from "@/components/GlassCard";

import {
  useProviders,
  type ProviderSettings as StoredProviderSettings,
} from "@/hooks/useProviders";

import { getProvider, PROVIDERS } from "@/lib/providers";
import { getCachedModels, setCachedModels } from "@/lib/providers/modelCache";
import { toast } from "sonner";

interface ProviderSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  initialProviderId?: string;
}

/** Identify which provider an API key belongs to, purely from its shape. */
const detectProviderFromKey = (key: string): string | null => {
  const trimmed = key.trim();
  if (!trimmed) return null;

  // Most specific patterns first (sk-or- and sk-ant- also start with sk-).
  const ordered = [
    ...PROVIDERS.filter((p) => p.id === "openrouter" || p.id === "anthropic"),
    ...PROVIDERS.filter((p) => p.id !== "openrouter" && p.id !== "anthropic"),
  ];

  for (const provider of ordered) {
    if (provider.keyPatterns?.some((pattern) => pattern.test(trimmed))) {
      return provider.id;
    }
  }

  return null;
};

export const ProviderSettings = ({
  isOpen,
  onClose,
  initialProviderId,
}: ProviderSettingsProps) => {
  const {
    state,
    activeProviderId,
    updateProvider,
    setActiveProvider,
    allProviders,
  } = useProviders();

  const [selectedId, setSelectedId] = useState(
    initialProviderId || activeProviderId
  );

  const [form, setForm] = useState<StoredProviderSettings>({
    apiKey: "",
    baseUrl: "",
    model: "",
  });

  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [remoteModels, setRemoteModels] = useState<string[]>([]);
  const [modelQuery, setModelQuery] = useState("");
  const [detected, setDetected] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    error?: string;
  } | null>(null);

  const provider = getProvider(selectedId);

  const applyProvider = (
    id: string,
    overrides: Partial<StoredProviderSettings> = {}
  ) => {
    const p = getProvider(id);
    if (!p) return;

    const saved = state.providers[id];

    setSelectedId(id);
    setRemoteModels(getCachedModels(id));
    setModelQuery("");
    setTestResult(null);

    setForm({
      apiKey: overrides.apiKey ?? saved?.apiKey ?? "",
      baseUrl: overrides.baseUrl ?? saved?.baseUrl ?? p.defaultBaseUrl ?? "",
      model: overrides.model ?? saved?.model ?? p.defaultModels?.[0] ?? "",
    });
  };

  // Load settings when the panel opens.
  useEffect(() => {
    if (!isOpen) return;

    const id = initialProviderId || activeProviderId;
    applyProvider(id);
    setShowKey(false);
    setDetected(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialProviderId, activeProviderId]);

  const updateForm = (updates: Partial<StoredProviderSettings>) => {
    setForm((current) => ({ ...current, ...updates }));
  };

  /**
   * When a key is pasted or typed, switch to the provider that key
   * belongs to automatically — the user never has to pick a brand.
   */
  const handleKeyChange = (value: string) => {
    const match = detectProviderFromKey(value);

    if (match && match !== selectedId) {
      const p = getProvider(match);
      const saved = state.providers[match];

      setSelectedId(match);
      setRemoteModels(getCachedModels(match));
      setTestResult(null);
      setDetected(p?.name ?? null);

      setForm({
        apiKey: value,
        baseUrl: saved?.baseUrl || p?.defaultBaseUrl || "",
        model: saved?.model || p?.defaultModels?.[0] || "",
      });

      return;
    }

    setDetected(match ? getProvider(match)?.name ?? null : null);
    updateForm({ apiKey: value });
  };

  const currentConfig = () => ({
    apiKey: form.apiKey.trim() || (selectedId === "ollama" ? "ollama" : ""),
    baseUrl: form.baseUrl?.trim(),
    model: form.model.trim(),
  });

  const loadModels = async (silent = false) => {
    if (!provider?.listModels) return;

    if (!form.apiKey.trim() && provider.id !== "ollama") {
      if (!silent) toast.error(`Enter your ${provider.apiKeyLabel} first.`);
      return;
    }

    setLoadingModels(true);

    try {
      const models = await provider.listModels(currentConfig());

      setRemoteModels(models);
      setCachedModels(provider.id, models);

      if (models.length && !models.includes(form.model.trim())) {
        updateForm({ model: models[0] });
      }

      if (!silent) toast.success(`${models.length} models available`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not load models.";
      if (!silent) toast.error(message);
    } finally {
      setLoadingModels(false);
    }
  };

  // Auto-load models once a plausible key is present.
  useEffect(() => {
    if (!isOpen || !provider?.listModels) return;
    if (!form.apiKey.trim() && provider.id !== "ollama") return;

    const timer = setTimeout(() => void loadModels(true), 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selectedId, form.apiKey, form.baseUrl]);

  const modelOptions = useMemo(() => {
    const list = remoteModels.length
      ? remoteModels
      : provider?.defaultModels ?? [];

    const query = modelQuery.trim().toLowerCase();

    return query
      ? list.filter((m) => m.toLowerCase().includes(query))
      : list;
  }, [remoteModels, provider, modelQuery]);

  const handleSave = () => {
    if (!provider) return;

    const apiKey = form.apiKey.trim();
    const model = form.model.trim();

    if (!apiKey && provider.id !== "ollama") {
      toast.error(`Please enter your ${provider.apiKeyLabel}.`);
      return;
    }

    if (!model) {
      toast.error("Please choose a model.");
      return;
    }

    updateProvider(selectedId, {
      apiKey,
      baseUrl: form.baseUrl?.trim(),
      model,
    });

    setActiveProvider(selectedId);

    toast.success(`${provider.name} connected · ${model}`);
    onClose();
  };

  const handleTest = async () => {
    if (!provider) return;

    const apiKey = form.apiKey.trim();
    const model = form.model.trim();

    if (!apiKey && provider.id !== "ollama") {
      toast.error(`Please enter your ${provider.apiKeyLabel}.`);
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const result = await provider.testConnection({
        ...currentConfig(),
        model,
      });

      setTestResult(result);

      if (result.ok) {
        toast.success("Connection successful");
        void loadModels(true);
      } else {
        toast.error(result.error || "Connection failed");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Connection test failed.";
      setTestResult({ ok: false, error: message });
      toast.error(message);
    } finally {
      setTesting(false);
    }
  };

  if (!provider) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            role="dialog" aria-modal="true" aria-label="Model providers" className="studio-sheet fixed left-4 right-4 top-[5%] z-50 mx-auto max-w-lg"
          >
            <GlassCard
              variant="clean"
              className="flex max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-white/10 shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/5 p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-white/5 p-2">
                    <Key size={16} className="text-foreground" />
                  </div>

                  <div>
                    <h2 className="font-medium text-foreground">
                      Connect a model
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Paste a key — the service is detected for you
                    </p>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 space-y-6 overflow-y-auto p-5">
                {/* API Key */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm text-muted-foreground">
                      {provider.apiKeyLabel}
                    </Label>

                    {provider.apiKeyUrl && (
                      <a
                        href={provider.apiKeyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                      >
                        Get key
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>

                  <div className="relative">
                    <Input
                      type={showKey ? "text" : "password"}
                      value={form.apiKey}
                      onChange={(e) => handleKeyChange(e.target.value)}
                      placeholder={provider.apiKeyHint}
                      autoComplete="off"
                      spellCheck={false}
                      className="rounded-xl border-white/10 bg-white/5 pr-10 focus:border-white/20"
                    />

                    <button
                      type="button"
                      onClick={() => setShowKey((value) => !value)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                    >
                      {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>

                  {detected ? (
                    <p className="flex items-center gap-1.5 text-[11px] text-neutral-300">
                      <Check size={11} />
                      Recognised as {detected}
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground/70">
                      Your key stays in this browser only.
                    </p>
                  )}
                </div>

                {/* Providers */}
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">
                    Service
                  </Label>

                  <div className="grid grid-cols-2 gap-2">
                    {allProviders.map((p) => {
                      const selected = selectedId === p.id;
                      const active =
                        state.activeProviderId === p.id &&
                        (Boolean(state.providers[p.id]?.apiKey) ||
                          p.id === "ollama");

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            applyProvider(p.id);
                            setDetected(null);
                          }}
                          className={[
                            "rounded-xl border p-3 text-left transition-all",
                            selected
                              ? "border-white/25 bg-white/10"
                              : "border-white/5 bg-white/5 hover:bg-white/10",
                          ].join(" ")}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {p.name}
                            </span>

                            {active && (
                              <span className="rounded bg-neutral-500/15 px-1.5 py-0.5 text-[10px] text-neutral-300">
                                Active
                              </span>
                            )}
                          </div>

                          <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
                            {p.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Base URL */}
                {provider.baseUrlEditable && (
                  <div className="space-y-2">
                    <Label className="text-sm text-muted-foreground">
                      Base URL
                    </Label>

                    <Input
                      value={form.baseUrl || ""}
                      onChange={(e) => updateForm({ baseUrl: e.target.value })}
                      placeholder={provider.defaultBaseUrl}
                      className="rounded-xl border-white/10 bg-white/5 font-mono text-xs"
                    />

                    {selectedId === "ollama" && (
                      <p className="text-[11px] text-muted-foreground/70">
                        Ollama should be running locally:{" "}
                        <code className="rounded bg-white/5 px-1 font-mono">
                          ollama serve
                        </code>
                      </p>
                    )}
                  </div>
                )}

                {/* Model */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm text-muted-foreground">
                      Model
                    </Label>

                    {provider.listModels && (
                      <button
                        type="button"
                        onClick={() => void loadModels()}
                        disabled={loadingModels}
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
                      >
                        <RefreshCw
                          size={11}
                          className={loadingModels ? "animate-spin" : ""}
                        />
                        {loadingModels ? "Loading" : "Refresh list"}
                      </button>
                    )}
                  </div>

                  <Input
                    value={form.model}
                    onChange={(e) => updateForm({ model: e.target.value })}
                    placeholder={provider.defaultModels?.[0] || "model-name"}
                    className="rounded-xl border-white/10 bg-white/5 font-mono text-xs"
                  />

                  {(remoteModels.length > 8 || modelQuery) && (
                    <div className="relative">
                      <Search
                        size={12}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        value={modelQuery}
                        onChange={(e) => setModelQuery(e.target.value)}
                        placeholder="Search models"
                        className="rounded-xl border-white/10 bg-white/5 pl-8 text-xs"
                      />
                    </div>
                  )}

                  {modelOptions.length > 0 && (
                    <div className="max-h-40 space-y-1 overflow-y-auto pt-1">
                      {modelOptions.slice(0, 60).map((model) => (
                        <button
                          key={model}
                          type="button"
                          onClick={() => updateForm({ model })}
                          className={[
                            "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left font-mono text-[11px] transition-all",
                            form.model === model
                              ? "border-white/25 bg-white/15 text-foreground"
                              : "border-white/5 bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground",
                          ].join(" ")}
                        >
                          <span className="truncate">{model}</span>
                          {form.model === model && (
                            <Check size={12} className="shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Test result */}
                {testResult && (
                  <div
                    className={[
                      "flex items-start gap-2 rounded-xl border p-3 text-xs",
                      testResult.ok
                        ? "border-neutral-500/20 bg-neutral-500/10 text-neutral-200"
                        : "border-destructive/20 bg-destructive/10 text-destructive",
                    ].join(" ")}
                  >
                    {testResult.ok ? (
                      <Check size={14} className="mt-0.5 shrink-0" />
                    ) : (
                      <AlertCircle size={14} className="mt-0.5 shrink-0" />
                    )}

                    <span>
                      {testResult.ok
                        ? "Connection works."
                        : testResult.error || "Connection failed."}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex gap-2 border-t border-white/5 p-4">
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={
                    testing || (!form.apiKey && provider.id !== "ollama")
                  }
                  className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-foreground transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {testing ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 size={14} className="animate-spin" />
                      Testing
                    </span>
                  ) : (
                    "Test connection"
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="flex-1 rounded-xl bg-foreground px-4 py-2.5 text-sm font-medium text-background transition hover:opacity-90"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Check size={14} />
                    Save &amp; use
                  </span>
                </button>
              </div>
            </GlassCard>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

<<<<<<< HEAD
import { useEffect, useState } from "react";
import {
  X,
  Eye,
  EyeOff,
  ExternalLink,
  Check,
  AlertCircle,
  Loader2,
  Key,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GlassCard } from "@/components/GlassCard";

import {
  useProviders,
  type ProviderSettings as StoredProviderSettings,
} from "@/hooks/useProviders";

=======
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Eye, EyeOff, ExternalLink, Check, AlertCircle, Loader2, Key } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GlassCard } from "@/components/GlassCard";
import { useProviders } from "@/hooks/useProviders";
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
import { getProvider } from "@/lib/providers";
import { toast } from "sonner";

interface ProviderSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  initialProviderId?: string;
}

export const ProviderSettings = ({
  isOpen,
  onClose,
  initialProviderId,
}: ProviderSettingsProps) => {
<<<<<<< HEAD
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
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    error?: string;
  } | null>(null);

  const provider = getProvider(selectedId);

  /*
   * Load provider settings into local form whenever the
   * selected provider changes or the modal opens.
   */
  useEffect(() => {
    if (!isOpen) return;

    const id = initialProviderId || activeProviderId;
    setSelectedId(id);

    const p = getProvider(id);

    const saved = state.providers[id];

    setForm({
      apiKey: saved?.apiKey || "",
      baseUrl:
        saved?.baseUrl ||
        p?.defaultBaseUrl ||
        "",
      model:
        saved?.model ||
        p?.defaultModels?.[0] ||
        "",
    });

    setShowKey(false);
    setTestResult(null);
  }, [
    isOpen,
    initialProviderId,
    activeProviderId,
    state.providers,
  ]);

  /*
   * Change provider.
   */
  const handleProviderChange = (providerId: string) => {
    const p = getProvider(providerId);

    if (!p) return;

    const saved = state.providers[providerId];

    setSelectedId(providerId);

    setForm({
      apiKey: saved?.apiKey || "",
      baseUrl:
        saved?.baseUrl ||
        p.defaultBaseUrl ||
        "",
      model:
        saved?.model ||
        p.defaultModels?.[0] ||
        "",
    });

    setTestResult(null);
    setShowKey(false);
  };

  /*
   * Update only local form state.
   */
  const updateForm = (
    updates: Partial<StoredProviderSettings>
  ) => {
    setForm((current) => ({
      ...current,
      ...updates,
    }));
  };

  /*
   * Save everything at once.
   */
  const handleSave = () => {
    if (!provider) return;

    const apiKey = form.apiKey.trim();
    const model = form.model.trim();

    if (!model) {
      toast.error("Please enter a model name.");
      return;
    }

    if (!apiKey && provider.id !== "ollama") {
      toast.error(
        `Please enter your ${provider.apiKeyLabel}.`
      );
      return;
    }

    updateProvider(selectedId, {
      apiKey,
      baseUrl: form.baseUrl?.trim(),
      model,
    });

    setActiveProvider(selectedId);

    toast.success(`${provider.name} connected`);

    onClose();
  };

  /*
   * Test using the values currently typed in the form.
   *
   * This is important:
   * Test does NOT depend on localStorage.
   */
  const handleTest = async () => {
    if (!provider) return;

    const apiKey = form.apiKey.trim();
    const model = form.model.trim();

    if (!model) {
      toast.error("Please enter a model name.");
      return;
    }

    if (!apiKey && provider.id !== "ollama") {
      toast.error(
        `Please enter your ${provider.apiKeyLabel}.`
      );
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const result = await provider.testConnection({
        apiKey:
          apiKey ||
          (provider.id === "ollama" ? "ollama" : ""),
        baseUrl: form.baseUrl,
        model,
      });

      setTestResult(result);

      if (result.ok) {
        toast.success("Connection successful");
      } else {
        toast.error(
          result.error || "Connection failed"
        );
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Connection test failed.";

      setTestResult({
        ok: false,
        error: message,
      });

      toast.error(message);
=======
  const { state, activeProviderId, updateProvider, setActiveProvider, allProviders } =
    useProviders();

  const [selectedId, setSelectedId] = useState(initialProviderId || activeProviderId);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null);

  const provider = getProvider(selectedId);
  const settings = state.providers[selectedId] || {
    apiKey: "",
    baseUrl: provider?.defaultBaseUrl,
    model: provider?.defaultModels[0] || "",
  };

  useEffect(() => {
    if (isOpen) {
      setSelectedId(initialProviderId || activeProviderId);
      setTestResult(null);
      setShowKey(false);
    }
  }, [isOpen, initialProviderId, activeProviderId]);

  if (!provider) return null;

  // Infer the provider from the shape of the pasted key so the user never has
  // to match the key to the right service name manually.
  const detectProviderFromKey = (key: string): string | null => {
    const k = key.trim();
    if (!k) return null;
    if (k.startsWith("sk-ant-")) return "anthropic";
    if (k.startsWith("sk-or-")) return "openrouter";
    if (k.startsWith("gsk_")) return "groq";
    if (k.startsWith("AIza")) return "google";
    if (k.startsWith("sk-proj-") || k.startsWith("sk-")) return "openai";
    return null;
  };

  const handleKeyChange = (value: string) => {
    const detected = detectProviderFromKey(value);
    const targetId = detected && detected !== selectedId ? detected : selectedId;
    if (targetId !== selectedId) {
      setSelectedId(targetId);
      setTestResult(null);
      toast.info(`Detected ${getProvider(targetId)?.name} key`);
    }
    const target = getProvider(targetId);
    const existing = state.providers[targetId];
    updateProvider(targetId, {
      apiKey: value,
      model: existing?.model || target?.defaultModels[0] || "",
      baseUrl: existing?.baseUrl || target?.defaultBaseUrl,
    });
  };

  const handleSave = () => {
    const model = settings.model || provider.defaultModels[0] || "";
    if (!model) {
      toast.error("Please choose a model");
      return;
    }
    if (!settings.apiKey && provider.id !== "ollama") {
      toast.error("API key is required");
      return;
    }
    updateProvider(selectedId, {
      apiKey: settings.apiKey,
      model,
      baseUrl: settings.baseUrl || provider.defaultBaseUrl,
    });
    setActiveProvider(selectedId);
    toast.success(`${provider.name} connected`);
    onClose();
  };


  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await provider.testConnection({
        apiKey: settings.apiKey || (provider.id === "ollama" ? "ollama" : ""),
        baseUrl: settings.baseUrl,
        model: settings.model,
      });
      setTestResult(res);
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    } finally {
      setTesting(false);
    }
  };

<<<<<<< HEAD
  if (!provider) return null;

=======
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
<<<<<<< HEAD
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{
              opacity: 0,
              scale: 0.96,
              y: 12,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              scale: 0.96,
              y: 12,
            }}
            transition={{
              duration: 0.2,
              ease: "easeOut",
            }}
            className="fixed left-4 right-4 top-[5%] z-50 mx-auto max-w-lg"
          >
            <GlassCard
              variant="clean"
              className="flex max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-white/10 shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/5 p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-white/5 p-2">
                    <Key
                      size={16}
                      className="text-foreground"
                    />
                  </div>

                  <div>
                    <h2 className="font-medium text-foreground">
                      Connect a Model
                    </h2>

                    <p className="text-xs text-muted-foreground">
                      Configure your AI provider
                    </p>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
=======
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed left-4 right-4 top-[6%] z-50 mx-auto max-w-lg"
          >
            <GlassCard
              variant="clean"
              className="flex flex-col max-h-[calc(100dvh-4rem)] overflow-hidden border border-white/10 rounded-2xl shadow-2xl"
            >
              {/* Header */}
              <div className="flex-shrink-0 flex items-center justify-between p-4 border-b border-white/5">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-white/5">
                    <Key size={16} className="text-foreground" />
                  </div>
                  <h2 className="font-medium text-foreground">Connect a Model</h2>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground"
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                >
                  <X size={18} />
                </button>
              </div>

<<<<<<< HEAD
              {/* Body */}
              <div className="flex-1 space-y-6 overflow-y-auto p-5">
                {/* Providers */}
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">
                    Provider
                  </Label>

                  <div className="grid grid-cols-2 gap-2">
                    {allProviders.map((p) => {
                      const configured =
                        Boolean(
                          state.providers[p.id]?.apiKey
                        ) || p.id === "ollama";

                      const selected =
                        selectedId === p.id;

                      const active =
                        state.activeProviderId ===
                          p.id && configured;

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            handleProviderChange(p.id)
                          }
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
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
=======
              {/* Content */}
              <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-5">
                {/* Provider grid */}
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Provider</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {allProviders.map((p) => {
                      const configured = !!state.providers[p.id]?.apiKey || p.id === "ollama";
                      const active = state.activeProviderId === p.id && configured;
                      const selected = selectedId === p.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSelectedId(p.id);
                            setTestResult(null);
                          }}
                          className={`text-left p-3 rounded-xl border transition-all ${
                            selected
                              ? "bg-white/10 border-white/25"
                              : "bg-white/5 border-white/5 hover:bg-white/10"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-foreground font-medium">{p.name}</span>
                            {active && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                                Active
                              </span>
                            )}
                          </div>
<<<<<<< HEAD

                          <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
=======
                          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                            {p.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

<<<<<<< HEAD
                {/* API Key */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm text-muted-foreground">
                      {provider.apiKeyLabel}
                    </Label>

=======
                {/* API key */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm text-muted-foreground">{provider.apiKeyLabel}</Label>
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                    {provider.apiKeyUrl && (
                      <a
                        href={provider.apiKeyUrl}
                        target="_blank"
                        rel="noreferrer"
<<<<<<< HEAD
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                      >
                        Get key
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>

                  <div className="relative">
                    <Input
                      type={
                        showKey ? "text" : "password"
                      }
                      value={form.apiKey}
                      onChange={(e) =>
                        updateForm({
                          apiKey: e.target.value,
                        })
                      }
                      placeholder={
                        provider.apiKeyHint
                      }
                      autoComplete="off"
                      spellCheck={false}
                      className="rounded-xl border-white/10 bg-white/5 pr-10 focus:border-white/20"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowKey((value) => !value)
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                    >
                      {showKey ? (
                        <EyeOff size={14} />
                      ) : (
                        <Eye size={14} />
                      )}
                    </button>
                  </div>

                  <p className="text-[11px] text-muted-foreground/70">
                    Your key is stored locally in this
                    browser.
=======
                        className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                      >
                        Get key <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                  <div className="relative">
                    <Input
                      type={showKey ? "text" : "password"}
                      value={settings.apiKey}
                      onChange={(e) => handleKeyChange(e.target.value)}

                      placeholder={provider.apiKeyHint}
                      className="bg-white/5 border-white/10 focus:border-white/20 rounded-xl pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/10"
                    >
                      {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground/70">
                    Stored only on this device. Never sent anywhere except the provider.
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                  </p>
                </div>

                {/* Base URL */}
                {provider.baseUrlEditable && (
                  <div className="space-y-2">
<<<<<<< HEAD
                    <Label className="text-sm text-muted-foreground">
                      Base URL
                    </Label>

                    <Input
                      value={form.baseUrl || ""}
                      onChange={(e) =>
                        updateForm({
                          baseUrl: e.target.value,
                        })
                      }
                      placeholder={
                        provider.defaultBaseUrl
                      }
                      className="rounded-xl border-white/10 bg-white/5 font-mono text-xs"
                    />

                    {selectedId === "ollama" && (
                      <p className="text-[11px] text-muted-foreground/70">
                        Ollama should be running locally:
                        {" "}
                        <code className="rounded bg-white/5 px-1 font-mono">
                          ollama serve
                        </code>
=======
                    <Label className="text-sm text-muted-foreground">Base URL</Label>
                    <Input
                      value={settings.baseUrl || provider.defaultBaseUrl}
                      onChange={(e) =>
                        updateProvider(selectedId, { baseUrl: e.target.value })
                      }
                      placeholder={provider.defaultBaseUrl}
                      className="bg-white/5 border-white/10 focus:border-white/20 rounded-xl font-mono text-xs"
                    />
                    {selectedId === "ollama" && (
                      <p className="text-[11px] text-muted-foreground/70">
                        Make sure Ollama is running:{" "}
                        <code className="font-mono bg-white/5 px-1 rounded">ollama serve</code>
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                      </p>
                    )}
                  </div>
                )}

                {/* Model */}
                <div className="space-y-2">
<<<<<<< HEAD
                  <Label className="text-sm text-muted-foreground">
                    Model
                  </Label>

                  <Input
                    value={form.model}
                    onChange={(e) =>
                      updateForm({
                        model: e.target.value,
                      })
                    }
                    placeholder={
                      provider.defaultModels?.[0] ||
                      "model-name"
                    }
                    className="rounded-xl border-white/10 bg-white/5 font-mono text-xs"
                  />

                  {provider.defaultModels?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {provider.defaultModels.map(
                        (model) => (
                          <button
                            key={model}
                            type="button"
                            onClick={() =>
                              updateForm({
                                model,
                              })
                            }
                            className={[
                              "rounded-md border px-2 py-1 text-[10px] transition-all",
                              form.model === model
                                ? "border-white/25 bg-white/15 text-foreground"
                                : "border-white/10 bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground",
                            ].join(" ")}
                          >
                            {model}
                          </button>
                        )
                      )}
=======
                  <Label className="text-sm text-muted-foreground">Model</Label>
                  <Input
                    value={settings.model || ""}
                    onChange={(e) => updateProvider(selectedId, { model: e.target.value })}
                    placeholder={provider.defaultModels[0] || "model-name"}
                    className="bg-white/5 border-white/10 focus:border-white/20 rounded-xl font-mono text-xs"
                  />
                  {provider.defaultModels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {provider.defaultModels.map((m) => (
                        <button
                          key={m}
                          onClick={() => updateProvider(selectedId, { model: m })}
                          className={`text-[10px] px-2 py-1 rounded-md border transition-all ${
                            settings.model === m
                              ? "bg-white/15 border-white/25 text-foreground"
                              : "bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                    </div>
                  )}
                </div>

                {/* Test result */}
                {testResult && (
                  <div
<<<<<<< HEAD
                    className={[
                      "flex items-start gap-2 rounded-xl border p-3 text-xs",
                      testResult.ok
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-200"
                        : "border-rose-500/20 bg-rose-500/10 text-rose-200",
                    ].join(" ")}
                  >
                    {testResult.ok ? (
                      <Check
                        size={14}
                        className="mt-0.5 shrink-0"
                      />
                    ) : (
                      <AlertCircle
                        size={14}
                        className="mt-0.5 shrink-0"
                      />
                    )}

                    <span>
                      {testResult.ok
                        ? "Connection works."
                        : testResult.error ||
                          "Connection failed."}
=======
                    className={`flex items-start gap-2 p-3 rounded-xl text-xs border ${
                      testResult.ok
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-200"
                        : "bg-rose-500/10 border-rose-500/20 text-rose-200"
                    }`}
                  >
                    {testResult.ok ? (
                      <Check size={14} className="mt-0.5 flex-shrink-0" />
                    ) : (
                      <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                    )}
                    <span>
                      {testResult.ok
                        ? "Connection works."
                        : `Failed: ${testResult.error || "unknown error"}`}
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                    </span>
                  </div>
                )}
              </div>

              {/* Footer */}
<<<<<<< HEAD
              <div className="flex gap-2 border-t border-white/5 p-4">
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={
                    testing ||
                    (!form.apiKey &&
                      provider.id !== "ollama")
                  }
                  className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-foreground transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {testing ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2
                        size={14}
                        className="animate-spin"
                      />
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
                    Save & Use
                  </span>
=======
              <div className="flex-shrink-0 p-4 border-t border-white/5 flex gap-2">
                <button
                  onClick={handleTest}
                  disabled={testing || (!settings.apiKey && provider.id !== "ollama")}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-sm text-foreground border border-white/10 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {testing ? <Loader2 size={14} className="animate-spin" /> : null}
                  Test
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-foreground text-background hover:opacity-90 transition-all text-sm font-medium flex items-center justify-center gap-2"
                >
                  <Check size={14} />
                  Save & Use
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
                </button>
              </div>
            </GlassCard>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
<<<<<<< HEAD
};
=======
};
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295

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
                >
                  <X size={18} />
                </button>
              </div>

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
                  </p>
                </div>

                {/* Base URL */}
                {provider.baseUrlEditable && (
                  <div className="space-y-2">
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
                      </p>
                    )}
                  </div>
                )}

                {/* Model */}
                <div className="space-y-2">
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
                    </div>
                  )}
                </div>

                {/* Test result */}
                {testResult && (
                  <div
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
                </button>
              </div>
            </GlassCard>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

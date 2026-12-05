import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, Cpu, Settings2, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { GlassCard } from "./GlassCard";
import { ModelSettings } from "./ModelSettings";
import { useProviders } from "@/hooks/useProviders";

interface ModelPopupProps {
  isOpen: boolean;
  onClose: () => void;
  selectedModel: string;
  customPrompt: string;
  temperature: number;
  topP: number;
  maxTokens: number;
  onSave: (settings: {
    model: string;
    customPrompt: string;
    temperature: number;
    topP: number;
    maxTokens: number;
  }) => void;
}

export const ModelPopup = ({
  isOpen,
  onClose,
  selectedModel,
  customPrompt,
  temperature,
  topP,
  maxTokens,
  onSave,
}: ModelPopupProps) => {
  const { activeProvider, activeSettings } = useProviders();
  const [showSettings, setShowSettings] = useState(false);
  const [localModel, setLocalModel] = useState(selectedModel || "");
  const [localCustomModel, setLocalCustomModel] = useState("");
  const [localPrompt, setLocalPrompt] = useState(customPrompt || "");
  const [localTemperature, setLocalTemperature] = useState(temperature);
  const [localTopP, setLocalTopP] = useState(topP);
  const [localMaxTokens, setLocalMaxTokens] = useState(maxTokens);

  // Sync from props when popup opens
  useEffect(() => {
    if (isOpen) {
      const effective = selectedModel || activeSettings?.model || "";
      setLocalModel(effective);
      setLocalCustomModel("");
      setLocalPrompt(customPrompt || "");
      setLocalTemperature(temperature);
      setLocalTopP(topP);
      setLocalMaxTokens(maxTokens);
      setShowSettings(false);
    }
  }, [isOpen, selectedModel, customPrompt, temperature, topP, maxTokens, activeSettings?.model]);

  const providerModels = activeProvider?.defaultModels ?? [];
  // Determine the effective active model: custom input overrides chip selection
  const effectiveModel = localCustomModel.trim() || localModel;

  const handleSave = () => {
    onSave({
      model: effectiveModel || selectedModel,
      customPrompt: localPrompt,
      temperature: localTemperature,
      topP: localTopP,
      maxTokens: localMaxTokens,
    });
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            onClick={handleCancel}
          />

          {/* Popup */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            role="dialog" aria-label="Model and prompt" className="studio-sheet fixed left-4 right-4 top-[8%] z-50 mx-auto max-w-sm"
          >
            <GlassCard
              variant="clean"
              className="flex flex-col max-h-[calc(100dvh-6rem)] overflow-hidden border border-white/10 rounded-2xl shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 pb-3 border-b border-white/5 flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-white/5">
                    <Cpu size={16} className="text-foreground" />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground text-sm">Model & Prompt</h3>
                    {activeProvider && (
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Provider: {activeProvider.name}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  aria-label="Close model settings" onClick={handleCancel}
                  className="p-1.5 rounded-lg hover:bg-white/10 transition-all duration-200"
                >
                  <X size={16} className="text-muted-foreground" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 min-h-0 overflow-y-auto">
                {/* Provider model chips */}
                {providerModels.length > 0 && (
                  <div className="p-3 space-y-2">
                    <p className="text-[11px] text-muted-foreground/70 uppercase tracking-wider px-1">
                      {activeProvider?.name} models
                    </p>
                    <div className="space-y-1">
                      {providerModels.map((modelId) => (
                        <button
                          key={modelId}
                          onClick={() => {
                            setLocalModel(modelId);
                            setLocalCustomModel(""); // clear custom override
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-150 group ${
                            effectiveModel === modelId && !localCustomModel.trim()
                              ? "bg-white/10 border border-white/20"
                              : "hover:bg-white/5 border border-transparent hover:border-white/10"
                          }`}
                        >
                          <span className="text-sm font-mono text-foreground group-hover:text-white transition-colors">
                            {modelId}
                          </span>
                          {effectiveModel === modelId && !localCustomModel.trim() && (
                            <Check size={14} className="text-foreground flex-shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mx-3 border-t border-white/5" />

                {/* Custom model field */}
                <div className="p-3 space-y-2">
                  <p className="text-sm font-medium text-foreground">Custom model ID</p>
                  <p className="text-[11px] text-muted-foreground/70">
                    Any OpenAI-compatible model name — overrides the selection above.
                  </p>
                  <Input
                    value={localCustomModel}
                    onChange={(e) => setLocalCustomModel(e.target.value)}
                    placeholder={localModel || "e.g. llama3.2, gpt-4o-mini, claude-3-5-haiku-latest"}
                    className="bg-white/5 border-white/10 focus:border-white/20 rounded-xl font-mono text-xs"
                  />
                  {localCustomModel.trim() && (
                    <p className="text-[11px] text-emerald-400/80">
                      Will use: <span className="font-mono">{localCustomModel.trim()}</span>
                    </p>
                  )}
                </div>

                <div className="mx-3 border-t border-white/5" />

                {/* Custom assistant prompt */}
                <div className="p-3 space-y-2">
                  <p className="text-sm font-medium text-foreground">Assistant behavior prompt</p>
                  <textarea
                    value={localPrompt}
                    onChange={(e) => setLocalPrompt(e.target.value)}
                    placeholder="Tell Enma how to behave for this conversation..."
                    className="w-full min-h-[100px] resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-white/20 focus:outline-none"
                  />
                  <p className="text-[11px] text-muted-foreground/60">
                    Prepended to the system prompt for this conversation only.
                  </p>
                </div>

                <div className="mx-3 border-t border-white/5" />

                {/* Fine-tune toggle */}
                <div className="p-3">
                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/8 transition-all duration-200 border border-white/5 hover:border-white/10"
                  >
                    <div className="flex items-center gap-2.5">
                      <Settings2 size={14} className="text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Fine-tune settings</span>
                    </div>
                    <motion.div
                      animate={{ rotate: showSettings ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronDown size={14} className="text-muted-foreground" />
                    </motion.div>
                  </button>

                  <AnimatePresence>
                    {showSettings && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-3 px-1">
                          <ModelSettings
                            temperature={localTemperature}
                            topP={localTopP}
                            maxTokens={localMaxTokens}
                            onTemperatureChange={setLocalTemperature}
                            onTopPChange={setLocalTopP}
                            onMaxTokensChange={setLocalMaxTokens}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Footer */}
              <div className="border-t border-white/5 px-4 py-3 flex items-center justify-end gap-2 bg-background/70 flex-shrink-0">
                <button
                  onClick={handleCancel}
                  className="px-4 py-2 rounded-xl bg-white/5 text-muted-foreground hover:bg-white/10 transition-all text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-4 py-2 rounded-xl bg-foreground text-background font-semibold hover:bg-foreground/90 transition-all text-sm"
                >
                  Apply
                </button>
              </div>
            </GlassCard>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

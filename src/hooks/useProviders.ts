import { useState, useEffect, useCallback } from "react";
import { PROVIDERS, getProvider } from "@/lib/providers";

export interface ProviderSettings {
  apiKey: string;
  baseUrl?: string;
  model: string;
}

export interface ProvidersState {
  activeProviderId: string;
  providers: Record<string, ProviderSettings>;
}

const STORAGE_KEY = "enma_providers";

const normalizeOllamaBaseUrl = (baseUrl?: string): string => {
  const fallback = getProvider("ollama")?.defaultBaseUrl || "http://localhost:11434/v1";
  if (!baseUrl) return fallback;

  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return fallback;
  if (/\/v1$/i.test(trimmed)) return trimmed;
  return `${trimmed}/v1`;
};

const DEFAULT_STATE: ProvidersState = {
  activeProviderId: "ollama",
  providers: {
    ollama: {
      apiKey: "",
      baseUrl: normalizeOllamaBaseUrl(
        import.meta.env.VITE_OLLAMA_URL || import.meta.env.OLLAMA_URL || getProvider("ollama")?.defaultBaseUrl || "http://localhost:11434/v1"
      ),
      model: "qwen:latest",
    },
  },
};

const normalizeProviderSettings = (providerId: string, settings: ProviderSettings): ProviderSettings => {
  if (providerId !== "ollama") return settings;

  const model = settings.model?.trim();
  const normalizedModel = model === "qwen" || model === "qwen2.5" ? "qwen:latest" : model;
  return {
    apiKey: settings.apiKey || "",
    baseUrl: normalizeOllamaBaseUrl(settings.baseUrl),
    model: normalizedModel || "qwen:latest",
  };
};

const load = (): ProvidersState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ProvidersState>;
    const normalizedProviders: Record<string, ProviderSettings> = {};

    if (parsed.providers) {
      for (const [providerId, settings] of Object.entries(parsed.providers)) {
        normalizedProviders[providerId] = normalizeProviderSettings(providerId, {
          apiKey: settings.apiKey || '',
          baseUrl: settings.baseUrl,
          model: settings.model || getProvider(providerId)?.defaultModels[0] || '',
        });
      }
    }

    const activeProviderId = parsed.activeProviderId && normalizedProviders[parsed.activeProviderId]
      ? parsed.activeProviderId
      : DEFAULT_STATE.activeProviderId;

    const fallbackActiveProviderId =
      activeProviderId !== 'ollama' &&
      normalizedProviders[activeProviderId] &&
      !normalizedProviders[activeProviderId]?.apiKey
        ? DEFAULT_STATE.activeProviderId
        : activeProviderId;

    return {
      ...DEFAULT_STATE,
      ...parsed,
      activeProviderId: fallbackActiveProviderId,
      providers: Object.keys(normalizedProviders).length ? { ...DEFAULT_STATE.providers, ...normalizedProviders } : DEFAULT_STATE.providers,
    };
  } catch {
    return DEFAULT_STATE;
  }
};

const save = (state: ProvidersState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
};

// Module-level subscribers so all hook instances stay in sync
const listeners = new Set<() => void>();
let cached: ProvidersState | null = null;
const getState = (): ProvidersState => {
  if (!cached) cached = load();
  return cached;
};
const setState = (next: ProvidersState) => {
  cached = next;
  save(next);
  listeners.forEach((l) => l());
};

export const useProviders = () => {
  const [state, setLocal] = useState<ProvidersState>(getState);

  useEffect(() => {
    const l = () => setLocal(getState());
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  const updateProvider = useCallback(
    (providerId: string, updates: Partial<ProviderSettings>) => {
      const current = getState();
      const existing = current.providers[providerId] || {
        apiKey: "",
        model: getProvider(providerId)?.defaultModels[0] || "",
      };
      const nextSettings = { ...existing, ...updates };
      setState({
        ...current,
        providers: {
          ...current.providers,
          [providerId]:
            providerId === "ollama"
              ? normalizeProviderSettings(providerId, nextSettings)
              : nextSettings,
        },
      });
    },
    []
  );

  const setActiveProvider = useCallback((providerId: string) => {
    setState({ ...getState(), activeProviderId: providerId });
  }, []);

  const removeProvider = useCallback((providerId: string) => {
    const current = getState();
    const next = { ...current.providers };
    delete next[providerId];
    setState({ ...current, providers: next });
  }, []);

  const activeProvider = getProvider(state.activeProviderId);
  const activeSettings = state.providers[state.activeProviderId];
  const isConfigured = !!(
    activeProvider &&
    activeSettings?.apiKey &&
    activeSettings?.model
  );
  // Ollama allows empty apiKey
  const isReady = !!(
    activeProvider &&
    activeSettings?.model &&
    (activeSettings.apiKey || activeProvider.id === "ollama")
  );

  return {
    state,
    activeProviderId: state.activeProviderId,
    activeProvider,
    activeSettings,
    isConfigured,
    isReady,
    updateProvider,
    setActiveProvider,
    removeProvider,
    allProviders: PROVIDERS,
  };
};

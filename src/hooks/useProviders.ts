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
<<<<<<< HEAD
  const fallback =
    getProvider("ollama")?.defaultBaseUrl ||
    "http://localhost:11434/v1";

  if (!baseUrl) return fallback;

  const trimmed = baseUrl.trim().replace(/\/+$/, "");

  if (!trimmed) return fallback;

  if (/\/v1$/i.test(trimmed)) {
    return trimmed;
  }

  return `${trimmed}/v1`;
};

const getDefaultSettings = (providerId: string): ProviderSettings => {
  const provider = getProvider(providerId);

  return {
    apiKey: "",
    baseUrl:
      providerId === "ollama"
        ? normalizeOllamaBaseUrl(provider?.defaultBaseUrl)
        : provider?.defaultBaseUrl,
    model: provider?.defaultModels?.[0] || "",
  };
};

const normalizeProviderSettings = (
  providerId: string,
  settings: Partial<ProviderSettings> = {}
): ProviderSettings => {
  const defaults = getDefaultSettings(providerId);

  if (providerId === "ollama") {
    const model = settings.model?.trim();

    return {
      apiKey: settings.apiKey || "",
      baseUrl: normalizeOllamaBaseUrl(
        settings.baseUrl || defaults.baseUrl
      ),
      model:
        model === "qwen" || model === "qwen2.5"
          ? "qwen:latest"
          : model || "qwen:latest",
    };
  }

  return {
    apiKey: settings.apiKey || "",
    baseUrl: settings.baseUrl ?? defaults.baseUrl,
    model: settings.model?.trim() || defaults.model,
  };
};

const createDefaultState = (): ProvidersState => ({
  activeProviderId: "ollama",
  providers: {
    ollama: getDefaultSettings("ollama"),
  },
});

const DEFAULT_STATE = createDefaultState();
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295

const load = (): ProvidersState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
<<<<<<< HEAD

    if (!raw) {
      return DEFAULT_STATE;
    }

    const parsed = JSON.parse(raw) as Partial<ProvidersState>;

    const normalizedProviders: Record<string, ProviderSettings> = {};

    if (parsed.providers && typeof parsed.providers === "object") {
      for (const [providerId, settings] of Object.entries(
        parsed.providers
      )) {
        if (!settings) continue;

        normalizedProviders[providerId] = normalizeProviderSettings(
          providerId,
          settings
        );
      }
    }

    // Always preserve Ollama as an available provider.
    if (!normalizedProviders.ollama) {
      normalizedProviders.ollama = getDefaultSettings("ollama");
    }

    const requestedActive = parsed.activeProviderId;

    const activeProviderId =
      requestedActive &&
      normalizedProviders[requestedActive]
        ? requestedActive
        : DEFAULT_STATE.activeProviderId;

    return {
      activeProviderId,
      providers: normalizedProviders,
    };
  } catch (error) {
    console.error("Failed to load provider settings:", error);
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    return DEFAULT_STATE;
  }
};

const save = (state: ProvidersState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
<<<<<<< HEAD
  } catch (error) {
    console.error("Failed to save provider settings:", error);
  }
};

const listeners = new Set<() => void>();

let cached: ProvidersState | null = null;

const getState = (): ProvidersState => {
  if (!cached) {
    cached = load();
  }

  return cached;
};

const setState = (next: ProvidersState) => {
  cached = next;
  save(next);

  listeners.forEach((listener) => listener());
};

export const useProviders = () => {
  const [state, setLocalState] = useState<ProvidersState>(getState);

  useEffect(() => {
    const listener = () => {
      setLocalState(getState());
    };

    listeners.add(listener);

    return () => {
      listeners.delete(listener);
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
    };
  }, []);

  const updateProvider = useCallback(
<<<<<<< HEAD
    (
      providerId: string,
      updates: Partial<ProviderSettings>
    ) => {
      const current = getState();

      const existing =
        current.providers[providerId] ||
        getDefaultSettings(providerId);

      const nextSettings = normalizeProviderSettings(providerId, {
        ...existing,
        ...updates,
      });

=======
    (providerId: string, updates: Partial<ProviderSettings>) => {
      const current = getState();
      const existing = current.providers[providerId] || {
        apiKey: "",
        model: getProvider(providerId)?.defaultModels[0] || "",
      };
      const nextSettings = { ...existing, ...updates };
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
      setState({
        ...current,
        providers: {
          ...current.providers,
<<<<<<< HEAD
          [providerId]: nextSettings,
=======
          [providerId]:
            providerId === "ollama"
              ? normalizeProviderSettings(providerId, nextSettings)
              : nextSettings,
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
        },
      });
    },
    []
  );

<<<<<<< HEAD
  const setActiveProvider = useCallback(
    (providerId: string) => {
      const current = getState();

      if (!current.providers[providerId]) {
        console.warn(
          `Cannot activate unknown provider: ${providerId}`
        );
        return;
      }

      setState({
        ...current,
        activeProviderId: providerId,
      });
    },
    []
  );

  const removeProvider = useCallback(
    (providerId: string) => {
      const current = getState();

      // Don't remove Ollama.
      if (providerId === "ollama") {
        return;
      }

      const nextProviders = { ...current.providers };

      delete nextProviders[providerId];

      let activeProviderId = current.activeProviderId;

      if (activeProviderId === providerId) {
        activeProviderId = "ollama";
      }

      if (!nextProviders[activeProviderId]) {
        nextProviders.ollama = getDefaultSettings("ollama");
        activeProviderId = "ollama";
      }

      setState({
        activeProviderId,
        providers: nextProviders,
      });
    },
    []
  );

  const activeProvider = getProvider(state.activeProviderId);

  const activeSettings =
    state.providers[state.activeProviderId];

  const isConfigured = Boolean(
    activeProvider &&
      activeSettings?.apiKey &&
      activeSettings?.model
  );

  const isReady = Boolean(
    activeProvider &&
      activeSettings?.model &&
      (
        activeProvider.id === "ollama" ||
        Boolean(activeSettings.apiKey)
      )
=======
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
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295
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
<<<<<<< HEAD
};
=======
};
>>>>>>> 52a1297c31e0e41fdec8558917a9db061cdd2295

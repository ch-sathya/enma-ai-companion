const KEY = "enma_model_cache";

type Cache = Record<string, string[]>;

const read = (): Cache => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Cache) : {};
  } catch {
    return {};
  }
};

export const getCachedModels = (providerId: string): string[] =>
  read()[providerId] ?? [];

export const setCachedModels = (providerId: string, models: string[]) => {
  try {
    const next = { ...read(), [providerId]: models };
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("enma:models-change"));
  } catch {
    // Storage is optional.
  }
};

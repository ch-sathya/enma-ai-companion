import type { Plugin } from 'vite';

export function componentTagger(): Plugin {
  return {
    name: 'enma-tagger',
    enforce: 'post',
    // Minimal stub plugin: reserved for future JSX tagging logic.
    transform(code: string, id: string) {
      return null;
    },
  };
}

export default componentTagger;

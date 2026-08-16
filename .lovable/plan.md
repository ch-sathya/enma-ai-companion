# Enma: voice fix, orb clipping fix, Claude-style chat

Three fixes, all frontend. Voice stays 100% browser-local (no backend), the assistant keeps speaking only for voice-initiated messages, and the chat surface gets a full Claude/ChatGPT-style redesign in the existing dark Enma palette.

## 1. Voice input and output — make local voice actually work

The mic and speech currently fail for reasons that are recoverable in the browser:

- Speech recognition is only reachable in Chrome/Edge and is routinely blocked inside the embedded preview iframe (no microphone permission delegated to the frame).
- Recognition is started 80ms after creation and torn down on every `onend`, so natural pauses and Chrome's silent auto-stop end the session instead of continuing it.
- Speech synthesis is unlocked on the first gesture, but the unlock utterance is fired even when no voices have loaded yet, and Chrome drops the first real utterance when it follows a `cancel()` too closely.

Changes:

- Add `allow="microphone"` delegation support and detect iframe context; when the mic is unavailable because of the frame, show a clear inline banner with an "Open in new tab" action instead of a generic toast.
- Make listening session-based: a single logical session survives `onend` by auto-restarting recognition while the user has not stopped it, so pauses no longer kill the mic. Keep the silence timer as the auto-send trigger.
- Request mic permission once up front on the first mic click, cache the result, and surface a persistent denied state with recovery instructions.
- Harden TTS: wait for the voice list before the first utterance, queue-and-flush instead of speaking immediately after `cancel()`, and retry once if `speechSynthesis` reports no progress within a short window.
- Add a small voice status surface: supported / permission / listening / speaking, so failures are visible instead of silent.
- Keep the rule that the assistant only speaks when the message was voice-initiated, plus a mute control.

## 2. Landing 3D object clipping

The orb is clipped because the WebGL canvas is exactly the size of the object's projected bounds: the icosahedron carries a 1.35-radius wireframe shell, distortion pushes vertices further out, and `Float` translates it — all inside a square canvas at fov 38 with the camera at 4.2.

Fix by giving the object headroom rather than shrinking it: pull the camera back, reduce the float/rotation travel slightly, and pad the canvas container so the wireframe and distortion peaks stay inside the frame at every viewport width. Also remove the clipping introduced by the surrounding fixed-size wrapper and its blur ring.

## 3. Claude/ChatGPT-style chat surface

Full redesign of the chat area, keeping the Enma dark monochrome identity and purple/gold accents.

- Centered single reading column with a comfortable max width and generous vertical rhythm.
- Assistant messages become plain text on the page background — no bubble, no glass card. User messages keep a compact, high-contrast bubble.
- Avatars simplified: small Enma mark for the assistant, subtle initial for the user; no per-message chrome until hover.
- Message actions (copy, regenerate, edit) move to a quiet hover row under the message.
- Typography tuned for reading: larger body size, tighter markdown spacing, cleaner code blocks with a slim header and copy affordance.
- Composer restyled as a centered, rounded, single-surface input pinned to the bottom with a soft fade above it; icon buttons aligned right, submit as a fixed-size icon button.
- Empty state becomes a centered greeting plus a few suggestion chips, replacing the current heavier briefing block on first load.
- Top bar slims down to logo, model/provider pill, and settings; sidebar spacing aligned to the new rhythm.

## Technical notes

- Files touched: `src/hooks/useVoice.ts`, `src/pages/Chat.tsx`, `src/components/ChatMessage.tsx`, `src/components/ChatInput.tsx`, `src/components/VoiceOrb.tsx`, `src/pages/Landing.tsx`, plus token/spacing tweaks in `src/index.css`.
- No backend, no new dependencies. All colors go through existing semantic tokens.
- Voice logic stays inside `useVoice`; `Chat.tsx` only consumes state.

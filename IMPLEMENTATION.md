# ENMA implementation checklist

## First increment

- [x] Review app entry points, platform wrappers, model adapters, storage hooks and the local proxy at baseline 83660af.
- [x] Replace the promotional landing screen with a responsive command center.
- [x] Resume any of the five most recently updated conversations through the existing chat route.
- [x] Create and complete tasks through the same persistent store used by chat.
- [x] Exercise both interactions in component tests.

## Architecture and open work

The React/Vite web app and Electron shell share a hash router. Provider adapters already cover OpenAI-compatible endpoints, Anthropic, Google and Ollama. Tasks, notes, memory and conversation history have device-local implementations. The standalone Express service forwards Ollama requests. Capacitor configuration and Supabase client scaffolding exist.

- [ ] Introduce an authenticated, versioned API for conversations and tasks before starting native clients. Scope each record to its owner and support idempotent import of existing local IDs. Test migration, retry and cross-device conflicts.
- [ ] Move hosted-provider credentials and routing behind the API. Preserve explicitly configured local model access.
- [ ] Add document ingestion and retrieval with per-user access controls and source references.
- [ ] Persist agent runs, approval decisions and execution events before displaying agent activity in the dashboard.
- [ ] Connect AI core states to voice and model events. Test microphone interruption and playback on supported devices.
- [ ] Develop Expo screens against the shared contracts and verify native permissions and notifications on devices.
- [ ] Complete branding, accessibility checks, deployment and production validation.

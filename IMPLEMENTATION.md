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

## Document library and web deployment

- [x] Import UTF-8 text and Markdown into device-local IndexedDB. Search ranked passages with source names and passage numbers. Open a selected excerpt as an editable chat draft and remove indexed documents.
- [x] Package the production web build in an unprivileged Nginx image. Run `npm ci --legacy-peer-deps && npm run build`, then build with `docker build -t enma-web .` and run with `docker run --rm -p 8080:8080 enma-web`.
The image serves the web client. Set public Supabase configuration before running the Vite build. Inference and synchronized storage need separate services.
- [ ] Validate semantic retrieval and additional document formats against representative files.

## Account tasks on web and native mobile

Apply the migration in `supabase/migrations` to your Supabase project and provision an email/password test user in Supabase Auth. Use only the project's public client key in build configuration.

| Client | Project URL | Public key | Launch |
| --- | --- | --- | --- |
| Web | VITE_SUPABASE_URL | VITE_SUPABASE_PUBLISHABLE_KEY | Run the root Vite app, then select Account tasks. |
| Expo | EXPO_PUBLIC_SUPABASE_URL | EXPO_PUBLIC_SUPABASE_KEY | In mobile/, run npm ci and npm start. Open on a compatible SDK 54 development client or simulator. |

Both clients call the same Auth and PostgREST endpoints. Sign in, add a task, refresh the second client, and toggle completion. A revision conflict requires a refresh. Session tokens stay in memory. Restarting or expiry requires signing in again. Existing device-local dashboard tasks remain available independently.

Pending acceptance includes live cross-device verification, conversation and preference sync, automatic refresh, offline edits, native voice, notifications, biometric access, release signing and device testing.

## Model-proposed local actions

Task, memory and note directives from model output display their proposed content for approval before changing device storage. A stopped response cannot approve an action. Explicit slash commands continue to run directly.

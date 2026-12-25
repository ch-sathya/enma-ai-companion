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

- [x] Import UTF-8 text, Markdown and JSON Lines into device-local IndexedDB. Search ranked passages with source names and passage numbers. Open a selected excerpt as an editable chat draft and remove indexed documents.
- [x] Package the production web build in an unprivileged Nginx image. Run `npm ci --legacy-peer-deps && npm run build`, then build with `docker build -t enma-web .` and run with `docker run --rm -p 8080:8080 enma-web`.
The image serves the web client. Set public Supabase configuration before running the Vite build. Inference and synchronized storage need separate services.
- [ ] Validate semantic retrieval and additional document formats against representative files.

## Account tasks on web and native mobile

Apply the migration in `supabase/migrations` to your Supabase project and provision an email/password test user in Supabase Auth. Use only the project's public client key in build configuration.

| Client | Project URL | Public key | Launch |
| --- | --- | --- | --- |
| Web | VITE_SUPABASE_URL | VITE_SUPABASE_PUBLISHABLE_KEY | Run the root Vite app, then select Account tasks. |
| Expo | EXPO_PUBLIC_SUPABASE_URL | EXPO_PUBLIC_SUPABASE_KEY | In mobile/, run npm ci and npm start. Open on a compatible SDK 54 development client or simulator. |

Both clients call the same Auth and PostgREST endpoints. Sign in, add a task, refresh the second client, and toggle completion. Clients poll every 30 seconds while mounted and refresh after a conflict without replaying the edit. Deletion writes a tombstone. Web users can confirm copying local IDs, titles and completion flags. Existing IDs win, including deleted records. Retrying the same title in the mounted session reuses its ID after a failed add. Session tokens stay in memory. Restarting or expiry requires signing in again. Existing device-local dashboard tasks remain available independently.

Pending acceptance includes live cross-device verification, conversation and preference sync, durable offline edits, native voice, notifications, biometric access, release signing and device testing.

## Model-proposed local actions

Task, memory and note directives from model output display their proposed content for approval before changing device storage. A stopped response cannot approve an action. Explicit slash commands continue to run directly.

## Release gates for PR #2

Keep the PR in draft pending evidence for the intended release scope. The checks below use synthetic data. Never put passwords or privileged keys in Vite or Expo variables.

| Order | Risk and dependency | Acceptance |
| --- | --- | --- |
| 1 | Critical · Owner isolation and API behavior. Requires a migrated staging project and two dedicated users. | Run the database and account checks below. A second session sees the same UUID. B cannot read or change A's row. Stale writes fail and repeated inserts preserve completion and tombstones. Repeat on web and Expo, confirming changes within one successful poll. |
| 2 | Critical · Data loss and privacy during recovery. Depends on gate 1. | Copy local tasks twice and verify one record per ID with no private notes. Interrupt an add after commit and retry in the same session. Race completion against deletion and verify the losing client refreshes without overwriting. Before enabling durable offline sync, repeat across restart, token expiry and user switch for tasks, conversations and preferences. No silent loss or cross-account replay. |
| 3 | High · Document access and retrieval. Account storage depends on gate 1. | Run the library tests. Import a multi-record JSONL file, select a known record, verify filename, passage number and exact excerpt in the chat draft. Delete, reload and confirm zero hits. Before account use, verify isolation on a shared browser. For semantic search, evaluate paraphrases against labeled expected passages and report top-1 and top-8 recall against keyword search. |
| 4 | High · Hosted models, tools and integrations. Requires an authenticated backend and per-owner storage. | Keep hosted secrets server-side. Benchmark latency, quality and fallback on target hardware. Persist run and approval history. Exercise rejected, cancelled and retried actions with scoped test integrations and verify no duplicate side effects. |
| 5 | High · Native readiness. Depends on stable APIs and signed builds. | On Android and iOS test microphone denial, interruption, speech latency, biometric lock, notifications, uploads and background recovery. Verify accessible controls, keyboard, reduced motion and brand states. |
| 6 | Critical · Production rollout. Depends on prior in-scope checks. | Run the image check below on staging. Verify TLS, rate limits, logging without secrets, dependency and model licenses, backup restore and rollback to the previous image. Record results before rollout. |

### Reproducible checks

- In an empty disposable PostgreSQL database only, run `psql -X -v ON_ERROR_STOP=1 -d enma_test -f checks/workspace.sql`. The transaction creates mock auth roles and rolls back. It does not exercise Supabase Auth or HTTP.
- With Node 24, set `ENMA_TEST_TARGET=staging`, `ENMA_TEST_URL`, `ENMA_TEST_PUBLIC_KEY`, `ENMA_TEST_EMAIL_A`, `ENMA_TEST_PASSWORD_A`, `ENMA_TEST_EMAIL_B` and `ENMA_TEST_PASSWORD_B` in the test process. Run `node checks/accounts.mjs`. Use empty test accounts with multiple sessions allowed. One synthetic tombstone remains in A.
- Run `npm test`, `npx tsc --noEmit -p tsconfig.app.json` and `npm run build`. Build and serve the image as above, then run `node checks/web.mjs http://127.0.0.1:8080/`. In a separate mobile checkout run `npm ci && npm run bundle` from mobile/.
- Local evidence for this increment includes 14 passing tests, TypeScript, Vite production build, both Expo exports, the database fixture in embedded PostgreSQL and the HTTP check on local Nginx with the document root and listener adapted. Live staging, Docker image execution for this revision, physical devices and production remain unverified. Search is lexical and IndexedDB is shared by this browser profile. Account sign-out does not erase device-local data.

# ENMA product and acceptance draft

ENMA is a private, voice-first personal assistant for web, Android and iOS. A release should let a user resume a conversation across devices, delegate an approved workflow, inspect what happened and retrieve the sources used in an answer.

| Workstream | Required outcome and acceptance evidence | Starting point |
| --- | --- | --- |
| Web command center | Responsive monochrome glass screens for chat, voice, agents, workflows, knowledge, files, models, integrations, diagnostics and settings. Show actual activity, actionable notifications and recent chats. Test keyboard, touch and reduced motion. | Dashboard, recent chats, tasks and settings exist. |
| Brand | Original blade/core crest, wordmark, light and dark treatments, favicon, mobile icon, splash and loading animation. Verify small sizes and core states for idle, listening, thinking, speaking, execution and approval. | Existing ENMA assets and animated orb. |
| Platform | Installable web client and genuine native Android/iOS clients sharing authenticated API contracts. Exercise uploads, biometrics, microphone, push and platform-permitted background work on devices. | Vite/React and Electron clients, Capacitor configuration. |
| Account and sync | Owner-scoped preferences, tasks and conversations. Preserve local IDs, make retries safe, detect stale updates and propagate deletions. Test two users and two devices. | Supabase migration with revisions and tombstones. |
| Intelligence | Route reasoning, code, math, research, extraction, planning and multilingual requests to configured local or hosted models. Stream responses and measure latency, fallback behavior, memory use and answer quality. Evaluate Qwen, DeepSeek and Llama on target hardware. | Provider adapters and streaming chat. |
| Memory and knowledge | Distinguish current context, explicit preferences, episodes and long-term facts. Ingest documents, retrieve cited passages, summarize, edit, delete and export. Evaluate semantic retrieval and graph links against representative questions. | Local profile, chat history and editable memory. |
| Orchestration | Plan and assign bounded tools for research, coding, debugging, productivity, scheduling, documents, browser, analysis, knowledge, mail, monitoring and workflows. Persist run state, approvals and audit events. Exercise cancellation, recovery and output validation. | Local assistant commands and task primitives. |
| Voice | Interchangeable speech recognition and synthesis, streaming, interruption, speed and voice selection, VAD, noise handling and supported wake words. Evaluate speaker identity where beneficial. Benchmark ElevenLabs, Whisper/faster-whisper, sherpa-onnx, Kokoro, Piper and Qwen3-TTS for latency, language coverage, cost, license and offline use. | Browser voice hooks. |
| Integrations | Calendar, email, reminders, files, reports, web research, browser actions, notifications and custom workflows. Verify authorization scope and explicit approval for sensitive external actions. | Local tasks, notes and reminders. |
| Operations | Self-hostable deployment, migrations, background workers, validated API contracts, encrypted secrets, scoped access, sandboxed execution, rate limits, diagnostics, automated tests and recovery procedures. Review dependency and model licenses before distribution. | Web build, test harness, local model proxy and first database migration. |

## Delivery sequence

1. Preserve local workflows and establish authenticated records and conflict handling.
2. Connect web and native clients to shared contracts, including offline recovery.
3. Add source-aware knowledge retrieval and evaluate model routing.
4. Register permission-scoped tools and persist approvals and run history.
5. Benchmark voice engines and validate device-specific capabilities.
6. Exercise cross-device scenarios, packaging, security and restore procedures before release.

The existing React clients and PostgreSQL schema are the baseline. Adopt additional services such as Qdrant, Redis or a workflow runner when a measured workload warrants their operating cost. Track implementation evidence separately in IMPLEMENTATION.md.

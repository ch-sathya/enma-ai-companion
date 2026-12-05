# Enma - AI Assistant Platform

Enma is a privacy-focused local-first AI assistant interface with a glassy black-and-white experience. It supports local Ollama models, conversation history, custom prompts, and a lightweight assistant workflow designed to feel responsive.

## Features

- 🤖 **Local and cloud models** - Use Ollama locally or connect another OpenAI-compatible provider
- 🎭 **Custom assistant prompts** - Set a per-conversation persona or instruction style
- 🎛️ **Model controls** - Adjust temperature, top-p, and max tokens from the UI
- 📎 **File attachments** - Send images and other supported files with your prompt
- 🌊 **Streaming replies** - Watch responses appear incrementally in the chat
- 💾 **Conversation history** - Save and resume chats locally in the browser
- 🎨 **Minimal UI** - Clean black-and-white interface with a katana-inspired visual identity
- 📱 **Responsive layout** - Works well on desktop and mobile-sized screens

---

## Running Locally

Use Node.js 22 and npm. The command-center implementation is on the feature branch.

```bash
git clone --branch feature/command-center https://github.com/ch-sathya/enma-ai-companion.git
cd enma-ai-companion
npm ci --legacy-peer-deps --ignore-scripts
npm run dev -- --port 5173 --strictPort
```

Open http://localhost:5173. Try adding a dashboard task or importing a Markdown file in Document library. Model-generated replies require a configured provider in chat settings. Account tasks require a Supabase project with the workspace migration and an email/password user. See [IMPLEMENTATION.md](IMPLEMENTATION.md) for the web environment variables, Docker deployment and native mobile setup.


### Environment Setup

For local Ollama usage, create a `.env.local` file and point the frontend at your local endpoint:

```env
OLLAMA_URL=http://localhost:11434
VITE_OLLAMA_URL=http://localhost:11434
```

#### Using Ollama locally

1. Install Ollama from the official docs: https://ollama.com/download
2. Pull a model such as Qwen:

```bash
ollama pull qwen
```

3. Start the model if needed:

```bash
ollama run qwen
```

4. In the app UI, open the provider settings and select `Ollama (local)`. The app will use `http://localhost:11434/v1` by default, and you can choose a model such as `qwen:latest`.

#### Why replies were slow

The chat flow now trims the prompt and recent history sent to the model so replies feel faster while remaining useful. If you use a very large prompt or many long past messages, the model may still take longer to answer, especially on a local machine.

#### Optional proxy

If you need a proxy for CORS or custom routing, point `VITE_OLLAMA_URL` to your proxy endpoint instead of the raw Ollama host.

> **Note:** Without a real model connection, the app can still show simulated responses in demo mode. For actual AI output, connect Ollama or another OpenAI-compatible provider.

---

## Building Desktop App

After installing dependencies as described above, launch the Electron development shell with the following command.

```bash
npm run electron:dev
```

Environment
- Use `.env.local` to override local endpoints:

```env
VITE_OLLAMA_URL=http://localhost:11434
OLLAMA_URL=http://localhost:11434
```

Voice input & TTS
- The app uses the Web Speech API for recognition and speech synthesis. For best results use Chrome or Edge when running the dev web server.
- Electron builds may require additional Chromium flags or permissions; during development the app sets a dev-only permission handler to ease testing.

Building
- Web build:

```bash
npm run build
```

- Electron build (packager + builder):

```bash
npm run electron:build
```

Troubleshooting
- If voice input fails in Electron: run the web app in Chrome to verify the Web Speech API works, then check renderer console logs.
- If a provider fails to connect, open `Provider Settings` in the UI and verify `Base URL` and `API key` (Ollama can work without a key for some setups).

Contributing
- Open a PR against `main`. Keep changes scoped and run `npm run lint` and `npm run test` where applicable.

License
- MIT

---

If you want, I can now:
- remove the `dist/` output and other generated files safely, or
- add a CONTRIBUTING.md and CODE_OF_CONDUCT, or
- run a quick repo cleanup to remove tracked build artifacts. 
├── android/            # Android native project (after cap add)
├── ios/                # iOS native project (after cap add)
├── electron/           # Electron main process (if using)
└── capacitor.config.ts # Native app config
```

---

## Technologies

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS
- **UI Components:** shadcn/ui, Framer Motion
- **Backend:** Ollama (local) or your own backend
- **Native Apps:** Capacitor
- **Desktop Apps:** Electron or Tauri (optional)
- **Voice:** Web Speech API (free)

---

## Troubleshooting

### Voice Not Working
- Ensure you're using Chrome, Edge, or Safari
- Grant microphone permissions when prompted
- Check that your system audio is working

### Build Errors
- Run `npm install` to ensure all dependencies are installed
- Clear build cache: `rm -rf node_modules/.vite dist`
- For Android: Ensure Java 17+ is installed

### Mobile App Issues
- Run `npx cap sync` after any code changes
- Ensure Android Studio / Xcode are up to date
- Check Capacitor logs: `npx cap run android --verbose`

---

## Learn More

- [Ollama Documentation](https://ollama.ai/docs)
- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Electron Documentation](https://www.electronjs.org/docs)
- [Tauri Documentation](https://tauri.app/v1/guides/)
- [Ollama Documentation](https://ollama.ai/docs)

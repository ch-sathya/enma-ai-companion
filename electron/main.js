const { app, BrowserWindow, shell, Tray, Menu, nativeImage, ipcMain } = require("electron");
const { session } = require("electron");
const path = require("path");
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");

const isDev = !app.isPackaged;
const DEV_URL = "http://localhost:8080";

let ollamaProxy = null;
let mainWindow = null;
let tray = null;

// ─── Performance flags ────────────────────────────────────────────────────────
// These are set before app is ready — must come before app.whenReady()
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");
// Enable experimental web platform features and SpeechRecognition in dev
app.commandLine.appendSwitch("enable-experimental-web-platform-features");
app.commandLine.appendSwitch("enable-blink-features", "SpeechRecognition");
// Hardware acceleration helps Electron render the UI faster
// (leave enabled — only disable if you hit GPU crashes)

// ─── Ollama proxy ─────────────────────────────────────────────────────────────
function startOllamaProxy() {
  const proxyPath = isDev
    ? path.join(__dirname, "..", "server", "ollama-proxy.js")
    : path.join(process.resourcesPath, "server", "ollama-proxy.js");

  if (!fs.existsSync(proxyPath)) {
    console.warn("[enma] Ollama proxy not found:", proxyPath);
    return;
  }

  ollamaProxy = spawn(process.execPath, [proxyPath], {
    env: {
      ...process.env,
      PORT: "3001",
      OLLAMA_URL: process.env.OLLAMA_URL || "http://localhost:11434",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  ollamaProxy.stdout?.on("data", (d) =>
    console.log("[proxy]", d.toString().trim())
  );
  ollamaProxy.stderr?.on("data", (d) =>
    console.error("[proxy]", d.toString().trim())
  );
  ollamaProxy.on("exit", (code) => {
    console.log("[proxy] exited", code);
    ollamaProxy = null;
  });
}

function stopOllamaProxy() {
  if (ollamaProxy && !ollamaProxy.killed) {
    ollamaProxy.kill();
    ollamaProxy = null;
  }
}

// ─── Dev-server readiness poll ────────────────────────────────────────────────
// Polls http://localhost:8080 up to 30 times (15s) before giving up.
// This replaces the wait-on npm package and is faster (no subprocess spawn).
function waitForDevServer(url, maxTries = 30, intervalMs = 500) {
  return new Promise((resolve) => {
    let tries = 0;
    const check = () => {
      tries++;
      http.get(url, (res) => {
        res.resume();
        resolve();
      }).on("error", () => {
        if (tries >= maxTries) {
          console.warn("[enma] Dev server not ready after", maxTries, "tries — loading anyway");
          resolve();
        } else {
          setTimeout(check, intervalMs);
        }
      });
    };
    check();
  });
}

// ─── Main window ──────────────────────────────────────────────────────────────
async function createWindow() {
  const iconPath = isDev
    ? path.join(__dirname, "..", "public", "enma-katana-logo.png")
    : path.join(process.resourcesPath, "public", "enma-katana-logo.png");

  const icon =
    fs.existsSync(iconPath) ? nativeImage.createFromPath(iconPath) : undefined;

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 760,
    minHeight: 560,
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    backgroundColor: "#09090b", // matches the app's --background CSS variable
    icon,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      // Allows localStorage/sessionStorage in the renderer
      sandbox: false,
    },
    // Show immediately — the black backgroundColor prevents the white flash
    show: true,
  });

  if (isDev) {
    // Wait for Vite dev server to be up before loading
    await waitForDevServer(DEV_URL);
    mainWindow.loadURL(DEV_URL);
    // Only open DevTools if explicitly requested via env var — opening them
    // unconditionally on every launch adds ~1-2s GPU overhead
    if (process.env.ENMA_DEVTOOLS === "1") {
      mainWindow.webContents.openDevTools({ mode: "detach" });
    }
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  // Open external links in the system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// ─── System tray ──────────────────────────────────────────────────────────────
function createTray() {
  const iconPath = isDev
    ? path.join(__dirname, "..", "public", "enma-katana-logo.png")
    : path.join(process.resourcesPath, "public", "enma-katana-logo.png");

  const trayIcon = fs.existsSync(iconPath)
    ? nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
    : nativeImage.createEmpty();

  tray = new Tray(trayIcon);
  tray.setToolTip("Enma AI");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: "Open Enma",
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          } else {
            createWindow();
          }
        },
      },
      { type: "separator" },
      { label: "Quit", click: () => app.quit() },
    ])
  );

  tray.on("click", () => {
    if (mainWindow) {
      mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
    } else {
      createWindow();
    }
  });
}

// ─── IPC handlers ─────────────────────────────────────────────────────────────
ipcMain.handle("get-platform", () => {
  const p = process.platform;
  // Map Node's platform identifiers to friendlier names expected by the UI
  if (p === "win32") return "windows";
  if (p === "darwin") return "macos";
  return p; // linux, aix, etc.
});
ipcMain.handle("get-app-version", () => app.getVersion());
ipcMain.handle("open-external", (_e, url) => shell.openExternal(url));

// ─── App lifecycle ─────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  // Start the Ollama proxy in parallel — don't await it
  startOllamaProxy();

  // In development, auto-allow microphone permission so voice flows work without manual prompts
  if (isDev) {
    try {
      const s = session.defaultSession;
      s.setPermissionRequestHandler((webContents, permission, callback) => {
        if (permission === "media") return callback(true);
        return callback(false);
      });
    } catch (e) {
      console.warn("[enma] Could not set permission handler:", e?.message || e);
    }
  }

  // Create window (awaits dev server poll internally)
  await createWindow();

  // Tray is lightweight — create after window
  try { createTray(); } catch (e) { console.warn("[enma] Tray unavailable:", e.message); }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", stopOllamaProxy);
app.on("will-quit", stopOllamaProxy);

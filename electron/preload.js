// Preload script — runs in the renderer process before web content loads.
// contextIsolation: true means we must use contextBridge to expose APIs.
// Keep this surface minimal — no filesystem, no Node built-ins.

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  /** Current OS platform: 'windows' | 'macos' | 'linux' */
  getPlatform: () => ipcRenderer.invoke("get-platform"),

  /** Packaged app version from package.json */
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),

  /**
   * Open a URL in the user's default browser.
   * Use this instead of window.open for external links.
   */
  openExternal: (url) => ipcRenderer.invoke("open-external", url),

  /** True when running inside Electron */
  isElectron: true,
});

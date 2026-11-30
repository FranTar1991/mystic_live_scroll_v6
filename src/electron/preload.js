const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("mysticDesktop", {
  isDesktop: true,
  quitApplication: () => ipcRenderer.invoke("app:quit"),
  focusOverlay: () => ipcRenderer.invoke("window:focus-overlay"),
  getServerInfo: () => ipcRenderer.invoke("server:info")
});

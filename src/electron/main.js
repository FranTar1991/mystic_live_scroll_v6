const { app, BrowserWindow, ipcMain, powerSaveBlocker, screen } = require("electron");
const { createServer } = require("node:http");
const { timingSafeEqual } = require("node:crypto");
const path = require("node:path");
const { createMysticServer } = require("../server");

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("disable-backgrounding-occluded-windows");

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  let controlWindow = null;
  let overlayWindow = null;
  let shutdownServer = null;
  let mysticServer = null;
  let powerSaveBlockerId = null;
  let serverInfo = { port: 3000, url: "http://127.0.0.1:3000" };
  let isShuttingDown = false;

  const shutdownPort = Number(process.env.MYSTIC_SHUTDOWN_PORT || 47832);
  const shutdownToken = process.env.MYSTIC_SHUTDOWN_TOKEN || "";

  function createWindows() {
    const preload = path.join(__dirname, "preload.js");
    const workArea = screen.getPrimaryDisplay().workArea;

    const controlWidth = Math.min(1100, Math.max(820, workArea.width - 560));
    const controlHeight = Math.min(820, workArea.height - 40);
    const overlayHeight = Math.min(920, workArea.height - 40);
    const overlayWidth = Math.round((overlayHeight * 9) / 16);

    const totalWidth = controlWidth + overlayWidth + 24;
    const startX =
      totalWidth <= workArea.width
        ? workArea.x + Math.round((workArea.width - totalWidth) / 2)
        : workArea.x + 20;
    const startY = workArea.y + Math.max(12, Math.round((workArea.height - Math.max(controlHeight, overlayHeight)) / 2));

    controlWindow = new BrowserWindow({
      x: startX,
      y: startY,
      width: controlWidth,
      height: controlHeight,
      minWidth: 720,
      minHeight: 600,
      title: "Mystic Live Scroll · Control Panel",
      backgroundColor: "#0c0d16",
      webPreferences: {
        preload,
        contextIsolation: true,
        nodeIntegration: false
      }
    });

    controlWindow.on("closed", () => {
      controlWindow = null;
    });

    overlayWindow = new BrowserWindow({
      x: Math.min(startX + controlWidth + 24, workArea.x + workArea.width - overlayWidth - 12),
      y: startY,
      width: overlayWidth,
      height: overlayHeight,
      useContentSize: true,
      minWidth: 360,
      minHeight: 640,
      title: "Mystic Live Scroll · Overlay 9:16",
      backgroundColor: "#070914",
      webPreferences: {
        preload,
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: false
      }
    });

    overlayWindow.setAspectRatio(9 / 16);
    overlayWindow.webContents.setBackgroundThrottling(false);
    overlayWindow.on("closed", () => {
      overlayWindow = null;
    });

    controlWindow.loadURL(`${serverInfo.url}/control.html`);
    overlayWindow.loadURL(`${serverInfo.url}/`);
  }

  function closeShutdownServer() {
    if (!shutdownServer || !shutdownServer.listening) return Promise.resolve();
    const srv = shutdownServer;
    shutdownServer = null;
    return new Promise((resolve) => srv.close(() => resolve()));
  }

  async function shutdownApplication(reason) {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.info(`[MysticLiveScroll] Graceful shutdown requested (${reason}).`);

    if (mysticServer) {
      try {
        await mysticServer.close();
      } catch (error) {
        console.error("[MysticLiveScroll] Server shutdown failed:", error);
      }
      mysticServer = null;
    }

    await closeShutdownServer();

    if (powerSaveBlockerId !== null && powerSaveBlocker.isStarted(powerSaveBlockerId)) {
      powerSaveBlocker.stop(powerSaveBlockerId);
      powerSaveBlockerId = null;
    }

    for (const win of [controlWindow, overlayWindow]) {
      if (win && !win.isDestroyed()) win.close();
    }
    controlWindow = null;
    overlayWindow = null;
    app.quit();
  }

  function startShutdownServer() {
    shutdownServer = createServer((request, response) => {
      if (request.method !== "POST" || request.url !== "/shutdown") {
        response.writeHead(404).end("Not found");
        return;
      }
      if (!shutdownToken) {
        response.writeHead(503).end("Shutdown endpoint is not configured");
        return;
      }

      const supplied = Buffer.from(
        (request.headers.authorization || "").replace(/^Bearer\s+/i, "")
      );
      const expected = Buffer.from(shutdownToken);
      const authorized =
        supplied.length === expected.length && timingSafeEqual(supplied, expected);
      if (!authorized) {
        response.writeHead(401).end("Unauthorized");
        return;
      }

      response.writeHead(202, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Mystic Live Scroll graceful shutdown accepted\n");
      setTimeout(() => void shutdownApplication("stop script"), 75);
    });

    shutdownServer.on("error", (error) => {
      console.error("[MysticLiveScroll] Shutdown endpoint failed:", error);
    });

    shutdownServer.listen(shutdownPort, "127.0.0.1", () => {
      console.info(
        `[MysticLiveScroll] Local shutdown endpoint listening on 127.0.0.1:${shutdownPort}.`
      );
    });
  }

  app.on("second-instance", () => {
    if (controlWindow && !controlWindow.isDestroyed()) {
      if (controlWindow.isMinimized()) controlWindow.restore();
      controlWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    mysticServer = createMysticServer({
      host: "127.0.0.1",
      port: Number(process.env.PORT || 3000),
      allowPortFallback: true
    });

    try {
      serverInfo = await mysticServer.listen();
    } catch (error) {
      console.error("[MysticLiveScroll] Could not start local server:", error);
      await shutdownApplication("server-start-failed");
      return;
    }

    startShutdownServer();
    powerSaveBlockerId = powerSaveBlocker.start("prevent-app-suspension");
    createWindows();

    ipcMain.handle("app:quit", async () => {
      void shutdownApplication("control-panel-quit");
      return { ok: true };
    });

    ipcMain.handle("window:focus-overlay", () => {
      if (!overlayWindow || overlayWindow.isDestroyed()) {
        createWindows();
        return { ok: true };
      }
      if (overlayWindow.isMinimized()) overlayWindow.restore();
      overlayWindow.show();
      overlayWindow.focus();
      return { ok: true };
    });

    ipcMain.handle("server:info", () => ({ ...serverInfo }));

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0 && !isShuttingDown) {
        createWindows();
      }
    });
  });

  app.on("before-quit", (event) => {
    if (!isShuttingDown) {
      event.preventDefault();
      void shutdownApplication("application-quit");
    }
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      void shutdownApplication("all-windows-closed");
    }
  });

  process.once("SIGINT", () => void shutdownApplication("SIGINT"));
  process.once("SIGTERM", () => void shutdownApplication("SIGTERM"));
}

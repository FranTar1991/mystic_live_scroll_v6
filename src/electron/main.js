const { app, BrowserWindow, ipcMain, nativeImage, powerSaveBlocker, screen, session } = require("electron");
const { spawn } = require("node:child_process");
const { createServer } = require("node:http");
const { timingSafeEqual } = require("node:crypto");
const path = require("node:path");
const { createMysticServer } = require("../server");

const APP_ROOT = path.join(__dirname, "..", "..");
const ASSETS_DIR = path.join(APP_ROOT, "public", "assets");
const PRELOAD_PATH = path.join(__dirname, "preload.js");
const ORIGINAL_USER_DATA = path.join(app.getPath("appData"), "mystic-live-scroll");

const isOverlayProcess = process.argv.includes("--overlay-only");

function getArgValue(prefix) {
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : "";
}

function loadAppIcon(filename) {
  try {
    const img = nativeImage.createFromPath(path.join(ASSETS_DIR, filename));
    return img && !img.isEmpty() ? img : null;
  } catch {
    return null;
  }
}

function applyMacDockIcon(icon) {
  if (process.platform === "darwin" && app.dock && icon) {
    try {
      app.dock.setIcon(icon);
    } catch (error) {
      console.warn("[MysticLiveScroll] Could not set macOS Dock icon:", error.message);
    }
  }
}

function computeWindowLayout() {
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
  const startY =
    workArea.y +
    Math.max(12, Math.round((workArea.height - Math.max(controlHeight, overlayHeight)) / 2));

  return {
    controlBounds: {
      x: startX,
      y: startY,
      width: controlWidth,
      height: controlHeight
    },
    overlayBounds: {
      x: Math.min(startX + controlWidth + 24, workArea.x + workArea.width - overlayWidth - 12),
      y: startY,
      width: overlayWidth,
      height: overlayHeight
    }
  };
}

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("disable-backgrounding-occluded-windows");
app.commandLine.appendSwitch("disable-features", "CalculateNativeWinOcclusion");

if (isOverlayProcess) {
  // -------------------------------------------------------------------------
  // INDEPENDENT PROCESS 2: Overlay 9:16 Window (Own macOS Dock Icon & Focus)
  // -------------------------------------------------------------------------
  app.setName("Mystic Overlay 9:16");
  app.setPath("userData", path.join(app.getPath("appData"), "mystic-live-scroll-overlay"));

  const serverUrl = getArgValue("--server-url=") || "http://127.0.0.1:3000";
  let initialBounds = null;
  const rawBounds = getArgValue("--bounds=");
  if (rawBounds) {
    try {
      initialBounds = JSON.parse(rawBounds);
    } catch {
      initialBounds = null;
    }
  }

  let overlayWindow = null;
  let overlayPowerSaveId = null;
  let overlayIcon = null;
  let isClosingOverlay = false;

  function createOverlayWindow() {
    const bounds = initialBounds || computeWindowLayout().overlayBounds;
    overlayWindow = new BrowserWindow({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      useContentSize: true,
      minWidth: 360,
      minHeight: 640,
      title: "Mystic Live Scroll · Overlay 9:16",
      icon: overlayIcon || undefined,
      backgroundColor: "#070914",
      webPreferences: {
        preload: PRELOAD_PATH,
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

    overlayWindow.loadURL(`${serverUrl}/`);
  }

  function shutdownOverlay(reason) {
    if (isClosingOverlay) return;
    isClosingOverlay = true;
    console.info(`[MysticLiveScroll:Overlay] Shutting down (${reason}).`);

    if (overlayPowerSaveId !== null && powerSaveBlocker.isStarted(overlayPowerSaveId)) {
      powerSaveBlocker.stop(overlayPowerSaveId);
      overlayPowerSaveId = null;
    }

    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.close();
    }
    overlayWindow = null;
    app.quit();
  }

  app.whenReady().then(() => {
    // Allow camera/media access for the embedded LiveFX camera view inside the 9:16 Overlay.
    session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
      if (permission === "media" || permission === "camera" || permission === "microphone") {
        callback(true);
        return;
      }
      callback(false);
    });
    session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
      return permission === "media" || permission === "camera" || permission === "microphone";
    });

    overlayIcon = loadAppIcon("icon-overlay.png");
    applyMacDockIcon(overlayIcon);
    overlayPowerSaveId = powerSaveBlocker.start("prevent-app-suspension");
    createOverlayWindow();

    process.on("message", (msg) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "focus") {
        if (!overlayWindow || overlayWindow.isDestroyed()) {
          createOverlayWindow();
        } else {
          if (overlayWindow.isMinimized()) overlayWindow.restore();
          overlayWindow.show();
          overlayWindow.focus();
        }
        if (process.platform === "darwin") {
          app.focus({ steal: true });
        }
      } else if (msg.type === "shutdown") {
        shutdownOverlay("parent-shutdown");
      }
    });

    process.on("disconnect", () => {
      shutdownOverlay("parent-disconnected");
    });

    app.on("activate", () => {
      if (isClosingOverlay) return;
      if (!overlayWindow || overlayWindow.isDestroyed()) {
        createOverlayWindow();
      } else {
        if (overlayWindow.isMinimized()) overlayWindow.restore();
        overlayWindow.show();
        overlayWindow.focus();
      }
    });
  });

  app.on("before-quit", () => {
    if (!isClosingOverlay) {
      shutdownOverlay("overlay-quit");
    }
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      shutdownOverlay("overlay-window-closed");
    }
  });

  process.once("SIGINT", () => shutdownOverlay("SIGINT"));
  process.once("SIGTERM", () => shutdownOverlay("SIGTERM"));
} else {
  // -------------------------------------------------------------------------
  // PRIMARY PROCESS 1: Control Panel + Embedded Server (Own macOS Dock Icon)
  // -------------------------------------------------------------------------
  app.setName("Mystic Control Panel");
  // Keep original userData path so saved localStorage (hand calibration,
  // caption box position, drawing speed, TikTok username, API key) is preserved.
  app.setPath("userData", ORIGINAL_USER_DATA);

  const gotSingleInstanceLock = app.requestSingleInstanceLock();
  if (!gotSingleInstanceLock) {
    app.quit();
  } else {
    let controlWindow = null;
    let overlayProcess = null;
    let shutdownServer = null;
    let mysticServer = null;
    let powerSaveBlockerId = null;
    let controlIcon = null;
    let serverInfo = { port: 3000, url: "http://127.0.0.1:3000" };
    let isShuttingDown = false;

    const shutdownPort = Number(process.env.MYSTIC_SHUTDOWN_PORT || 47832);
    const shutdownToken = process.env.MYSTIC_SHUTDOWN_TOKEN || "";

    function createControlWindow(bounds) {
      const targetBounds = bounds || computeWindowLayout().controlBounds;
      controlWindow = new BrowserWindow({
        x: targetBounds.x,
        y: targetBounds.y,
        width: targetBounds.width,
        height: targetBounds.height,
        minWidth: 720,
        minHeight: 600,
        title: "Mystic Live Scroll · Control Panel",
        icon: controlIcon || undefined,
        backgroundColor: "#0c0d16",
        webPreferences: {
          preload: PRELOAD_PATH,
          contextIsolation: true,
          nodeIntegration: false
        }
      });

      controlWindow.on("closed", () => {
        controlWindow = null;
      });

      controlWindow.loadURL(`${serverInfo.url}/control.html`);
    }

    function launchOverlayProcess(bounds) {
      if (isShuttingDown) return;

      if (overlayProcess && !overlayProcess.killed && overlayProcess.exitCode === null) {
        if (overlayProcess.connected) {
          try {
            overlayProcess.send({ type: "focus" });
            return;
          } catch {}
        }
      }

      const targetBounds = bounds || computeWindowLayout().overlayBounds;
      const args = [
        APP_ROOT,
        "--overlay-only",
        `--server-url=${serverInfo.url}`,
        `--bounds=${JSON.stringify(targetBounds)}`
      ];

      const child = spawn(process.execPath, args, {
        cwd: APP_ROOT,
        env: { ...process.env },
        stdio: ["ignore", "inherit", "inherit", "ipc"]
      });

      overlayProcess = child;

      child.on("exit", () => {
        if (overlayProcess === child) {
          overlayProcess = null;
        }
      });

      child.on("error", (error) => {
        console.error("[MysticLiveScroll] Failed to launch independent Overlay process:", error);
      });
    }

    function stopOverlayProcess() {
      const child = overlayProcess;
      overlayProcess = null;
      if (!child || child.killed || child.exitCode !== null) {
        return Promise.resolve();
      }

      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(forceTimer);
          resolve();
        };

        child.once("exit", done);

        const forceTimer = setTimeout(() => {
          try {
            child.kill("SIGTERM");
          } catch {}
          done();
        }, 1200);

        if (child.connected) {
          try {
            child.send({ type: "shutdown" });
            return;
          } catch {}
        }

        try {
          child.kill("SIGTERM");
        } catch {}
      });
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

      await stopOverlayProcess();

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

      if (controlWindow && !controlWindow.isDestroyed()) {
        controlWindow.close();
      }
      controlWindow = null;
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
      controlIcon = loadAppIcon("icon-control.png");
      applyMacDockIcon(controlIcon);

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

      const layout = computeWindowLayout();
      createControlWindow(layout.controlBounds);
      launchOverlayProcess(layout.overlayBounds);

      ipcMain.handle("app:quit", async () => {
        void shutdownApplication("control-panel-quit");
        return { ok: true };
      });

      ipcMain.handle("window:focus-overlay", () => {
        launchOverlayProcess(computeWindowLayout().overlayBounds);
        return { ok: true };
      });

      ipcMain.handle("server:info", () => ({ ...serverInfo }));

      app.on("activate", () => {
        if (isShuttingDown) return;
        if (!controlWindow || controlWindow.isDestroyed()) {
          createControlWindow();
        } else {
          if (controlWindow.isMinimized()) controlWindow.restore();
          controlWindow.show();
          controlWindow.focus();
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
}

(function (global) {
  /**
   * Modular controller for Overlay Layout Modes (Battle Mode, VIP Spotlight,
   * GPU FLIP camera zoom) and Lower-Left Quick Controls (Battle, Pause, TikTok).
   */
  function create({
    stageContainer,
    paperSheet,
    battleModeToggle,
    overlayPauseToggle,
    overlayPauseLabel,
    overlayTikTokToggle,
    overlayTikTokLabel,
    socket,
    t,
    getState,
    onTogglePause,
    onParkHand,
    onSyncLeaderboardScroll,
    onApplyCaptionLayout
  }) {
    let overlayTikTokStatus = "disconnected";
    let lastTikTokInfo = null;
    let activeCameraZoomAnim = null;

    function syncPauseQuickButton() {
      if (!overlayPauseToggle) return;
      const paused = Boolean(getState()?.animationPaused);
      overlayPauseToggle.setAttribute("aria-pressed", paused ? "true" : "false");
      overlayPauseToggle.title = paused
        ? t("overlay.quick.resumeTitle")
        : t("overlay.quick.pauseTitle");
      const iconEl = overlayPauseToggle.querySelector(".quick-btn-icon");
      if (iconEl) iconEl.textContent = paused ? "▶" : "⏸";
      if (overlayPauseLabel) {
        overlayPauseLabel.textContent = paused ? t("overlay.quick.resume") : t("overlay.quick.pause");
      }
    }

    function syncTikTokQuickButton(info) {
      if (info) lastTikTokInfo = info;
      const src = info || lastTikTokInfo;
      const status = src?.status || (src?.connected ? "connected" : "disconnected");
      overlayTikTokStatus = status;
      if (!overlayTikTokToggle) return;
      overlayTikTokToggle.setAttribute("data-status", status);
      const userLabel = src?.username
        ? `@${String(src.username).replace(/^@/, "")}`
        : "TikTok LIVE";
      if (status === "connected") {
        if (overlayTikTokLabel) overlayTikTokLabel.textContent = t("overlay.quick.live");
        overlayTikTokToggle.title = t("overlay.quick.connectedTitle", { user: userLabel });
      } else if (status === "connecting") {
        if (overlayTikTokLabel) overlayTikTokLabel.textContent = t("overlay.quick.connecting");
        overlayTikTokToggle.title = t("overlay.quick.connectingTitle", { user: userLabel });
      } else if (status === "error") {
        if (overlayTikTokLabel) overlayTikTokLabel.textContent = t("overlay.quick.retry");
        overlayTikTokToggle.title = src?.message || t("overlay.quick.errorTitle");
      } else {
        if (overlayTikTokLabel) overlayTikTokLabel.textContent = t("overlay.quick.tiktok");
        overlayTikTokToggle.title = t("overlay.quick.connectTitle", { user: userLabel });
      }
    }

    function animateCanvasCameraZoom(applyLayoutChange) {
      if (
        !paperSheet ||
        typeof paperSheet.animate !== "function" ||
        paperSheet.classList.contains("slide-out") ||
        paperSheet.classList.contains("slide-in-prep")
      ) {
        applyLayoutChange();
        return false;
      }

      if (activeCameraZoomAnim) {
        try {
          activeCameraZoomAnim.cancel();
        } catch {}
        activeCameraZoomAnim = null;
      }

      const wasFull =
        stageContainer?.classList.contains("battle-mode") ||
        stageContainer?.classList.contains("vip-spotlight");
      const first = paperSheet.getBoundingClientRect();

      applyLayoutChange();

      const isFull =
        stageContainer?.classList.contains("battle-mode") ||
        stageContainer?.classList.contains("vip-spotlight");
      const last = paperSheet.getBoundingClientRect();

      if (!first.width || !last.width || !first.height || !last.height) return false;

      const dx = first.left + first.width / 2 - (last.left + last.width / 2);
      const dy = first.top + first.height / 2 - (last.top + last.height / 2);
      const sx = first.width / last.width;
      const sy = first.height / last.height;
      if (
        Math.abs(dx) < 1 &&
        Math.abs(dy) < 1 &&
        Math.abs(sx - 1) < 0.01 &&
        Math.abs(sy - 1) < 0.01
      ) {
        return false;
      }

      const startRot = wasFull ? 0 : 1.8;
      const endRot = isFull ? 0 : 1.8;

      activeCameraZoomAnim = paperSheet.animate(
        [
          {
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) rotate(${startRot}deg)`
          },
          {
            transform: `translate3d(0, 0, 0) scale(1, 1) rotate(${endRot}deg)`
          }
        ],
        {
          duration: 480,
          easing: "cubic-bezier(0.25, 0.9, 0.3, 1)"
        }
      );

      activeCameraZoomAnim.onfinish = () => {
        activeCameraZoomAnim = null;
      };
      activeCameraZoomAnim.oncancel = () => {
        activeCameraZoomAnim = null;
      };
      return true;
    }

    function notifyLiveFxFrameEnsureCamera() {
      const frame = document.getElementById("livefx-output-frame");
      try {
        frame?.contentWindow?.postMessage({ type: "livefx:ensure-camera" }, window.location.origin);
      } catch {}
    }

    function setBattleMode(enabled) {
      const next = Boolean(enabled);
      const wasActive = Boolean(stageContainer?.classList.contains("battle-mode"));
      if (stageContainer) {
        if (next !== wasActive) {
          animateCanvasCameraZoom(() => {
            stageContainer.classList.toggle("battle-mode", next);
          });
        }
      }
      if (battleModeToggle) {
        battleModeToggle.setAttribute("aria-checked", next ? "true" : "false");
        battleModeToggle.title = next
          ? t("overlay.quick.battleExitTitle")
          : t("overlay.quick.battleEnterTitle");
      }
      if (next !== wasActive && socket) {
        socket.emit("livefx:invoke", {
          method: next ? "session:start" : "session:stop",
          args: []
        });
        if (next) {
          setTimeout(notifyLiveFxFrameEnsureCamera, 350);
        }
      }
      if (!getState()?.isBusy && typeof onParkHand === "function") {
        onParkHand();
      }
      if (typeof onSyncLeaderboardScroll === "function") {
        requestAnimationFrame(onSyncLeaderboardScroll);
        setTimeout(onSyncLeaderboardScroll, 120);
      }
    }

    function setVipSpotlight(enabled) {
      if (!stageContainer) return false;
      const next = Boolean(enabled);
      const wasActive = stageContainer.classList.contains("vip-spotlight");
      if (next === wasActive) return false;
      const animated = animateCanvasCameraZoom(() => {
        stageContainer.classList.toggle("vip-spotlight", next);
      });
      if (typeof onApplyCaptionLayout === "function") {
        onApplyCaptionLayout();
      }
      if (!next && stageContainer.classList.contains("battle-mode")) {
        requestAnimationFrame(notifyLiveFxFrameEnsureCamera);
        setTimeout(notifyLiveFxFrameEnsureCamera, 280);
      }
      if (!next && typeof onSyncLeaderboardScroll === "function") {
        requestAnimationFrame(onSyncLeaderboardScroll);
        setTimeout(onSyncLeaderboardScroll, 120);
      }
      return Boolean(animated);
    }

    function refreshLanguage() {
      if (battleModeToggle) {
        const isBattle = stageContainer?.classList.contains("battle-mode");
        battleModeToggle.title = isBattle
          ? t("overlay.quick.battleExitTitle")
          : t("overlay.quick.battleEnterTitle");
      }
      syncPauseQuickButton();
      syncTikTokQuickButton();
    }

    if (battleModeToggle) {
      battleModeToggle.addEventListener("click", () => {
        const isActive = stageContainer?.classList.contains("battle-mode");
        setBattleMode(!isActive);
      });
    }

    if (overlayPauseToggle) {
      overlayPauseToggle.addEventListener("click", () => {
        if (typeof onTogglePause === "function") onTogglePause();
      });
    }

    if (overlayTikTokToggle && socket) {
      overlayTikTokToggle.addEventListener("click", () => {
        if (overlayTikTokStatus === "connected" || overlayTikTokStatus === "connecting") {
          socket.emit("tiktok:disconnect", (response) => {
            if (response?.status) syncTikTokQuickButton(response.status);
          });
        } else {
          syncTikTokQuickButton({ status: "connecting", connected: false });
          socket.emit("tiktok:connect", {}, (response) => {
            if (response?.status) {
              syncTikTokQuickButton(response.status);
            } else if (response && !response.ok) {
              syncTikTokQuickButton({
                status: "error",
                connected: false,
                message: response.error
              });
            }
          });
        }
      });
    }

    return {
      setBattleMode,
      setVipSpotlight,
      syncPauseQuickButton,
      syncTikTokQuickButton,
      refreshLanguage
    };
  }

  global.MysticOverlayModes = { create };
})(window);

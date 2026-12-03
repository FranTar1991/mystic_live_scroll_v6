(function (global) {
  /**
   * Single-responsibility coordinator that automatically pauses overlay portrait
   * drawing while the LiveFX Genkidama is being prepared, charged, launched, or
   * playing its attack video, and resumes drawing once everything completes.
   */
  const ACTIVE_GENKIDAMA_STATES = new Set([
    "COLLECTING_ENERGY",
    "READY_TO_THROW",
    "ATTACK_RELEASED"
  ]);

  function create({ socket, isPaused, onPause, onResume, onFullscreenChange }) {
    if (!socket || typeof isPaused !== "function") return null;

    let genkidamaState = "IDLE";
    let attackVideoPlaying = false;
    let pausedByGenkidama = false;
    let fullscreenActive = false;

    function isGenkidamaActive() {
      return ACTIVE_GENKIDAMA_STATES.has(genkidamaState) || attackVideoPlaying;
    }

    function reconcile() {
      const active = isGenkidamaActive();
      if (active !== fullscreenActive) {
        fullscreenActive = active;
        onFullscreenChange?.(active);
      }
      if (active) {
        if (!isPaused()) {
          pausedByGenkidama = true;
          onPause?.();
        }
      } else if (pausedByGenkidama) {
        pausedByGenkidama = false;
        if (isPaused()) {
          onResume?.();
        }
      }
    }

    function resetAll() {
      genkidamaState = "IDLE";
      attackVideoPlaying = false;
      reconcile();
    }

    socket.on("livefx:event", (msg) => {
      if (!msg || typeof msg.channel !== "string") return;

      if (msg.channel === "genkidama:state-changed") {
        genkidamaState = typeof msg.payload === "string" ? msg.payload : "IDLE";
        reconcile();
      } else if (msg.channel === "saiyan:audio-suppressed") {
        attackVideoPlaying = Boolean(msg.payload);
        reconcile();
      } else if (msg.channel === "session:status-changed" && msg.payload?.status === "stopped") {
        resetAll();
      } else if (
        msg.channel === "live:event" &&
        msg.payload?.type === "effect.stopped" &&
        msg.payload?.effectId === "super-saiyan"
      ) {
        resetAll();
      }
    });

    return {
      notifyManualToggle: () => {
        pausedByGenkidama = false;
      },
      isGenkidamaActive
    };
  }

  global.MysticOverlayGenkidamaSync = { create };
})(window);

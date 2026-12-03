(function (global) {
  /**
   * Single-responsibility coordinator that toggles the full 9:16 scene's
   * flashing neon party background while the LiveFX Party ("Fiesta") effect is active.
   */
  function create({ socket, onPartyModeChange }) {
    if (!socket || typeof onPartyModeChange !== "function") return null;

    let active = false;

    function setActive(next) {
      const normalized = Boolean(next);
      if (normalized === active) return;
      active = normalized;
      onPartyModeChange(active);
    }

    socket.on("livefx:event", (msg) => {
      if (!msg || typeof msg.channel !== "string") return;

      if (msg.channel === "live:event" && msg.payload) {
        if (msg.payload.type === "effect.triggered" && msg.payload.effectId === "party") {
          setActive(true);
        } else if (msg.payload.type === "effect.stopped" && msg.payload.effectId === "party") {
          setActive(false);
        }
      } else if (msg.channel === "session:status-changed" && msg.payload?.status === "stopped") {
        setActive(false);
      }
    });

    return {
      isActive: () => active,
      reset: () => setActive(false)
    };
  }

  global.MysticOverlayPartySync = { create };
})(window);

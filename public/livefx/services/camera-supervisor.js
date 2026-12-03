/**
 * Camera stream health supervisor for LiveFX Output.
 * Keeps the live <video> playing across full-screen VIP Spotlight transitions
 * and automatically reconnects with backoff if a camera track drops.
 */

const RECONNECT_DELAYS_MS = [600, 1200, 2000, 3500, 5000];

export function createCameraSupervisor({
  isSessionRunning,
  isStarting,
  getStream,
  getVideo,
  onStartCamera,
  onStopCamera,
  onReconnecting
}) {
  let reconnectTimer = null;
  let reconnectAttempts = 0;

  function clearReconnect() {
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function resetBackoff() {
    clearReconnect();
    reconnectAttempts = 0;
  }

  function scheduleReconnect(reason = "reconnect") {
    if (!isSessionRunning()) return;
    if (reconnectTimer !== null || isStarting()) return;
    const delayMs = RECONNECT_DELAYS_MS[Math.min(reconnectAttempts, RECONNECT_DELAYS_MS.length - 1)];
    reconnectAttempts += 1;
    onReconnecting?.(reason);
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      if (!isSessionRunning()) return;
      void onStartCamera();
    }, delayMs);
  }

  function ensurePlaying() {
    if (!isSessionRunning()) return;
    const stream = getStream();
    if (stream) {
      const track = stream.getVideoTracks()[0];
      if (!track || track.readyState === "ended") {
        onStopCamera(true);
        scheduleReconnect("track-ended");
        return;
      }
      const video = getVideo();
      if (video) {
        if (video.srcObject !== stream) {
          video.srcObject = stream;
        }
        if (video.paused) {
          void video.play().catch(() => void 0);
        }
      }
      return;
    }
    if (!isStarting() && reconnectTimer === null) {
      void onStartCamera();
    }
  }

  return {
    clearReconnect,
    resetBackoff,
    scheduleReconnect,
    ensurePlaying
  };
}

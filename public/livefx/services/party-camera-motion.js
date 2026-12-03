/**
 * Single-responsibility randomized camera zoom-in / zoom-out & tilt motion
 * controller for the Party ("Fiesta") effect.
 * Alternates between randomized zoom-in peaks (+30% to +85%) and zoom-outs,
 * driving GPU-composited CSS custom properties on the live <video> element.
 */

const ZOOM_IN_POOL = [1.8, 1.2, 1.4, 1.6, 1.85, 1.25, 1.35, 1.7, 1.5, 1.75, 1.45, 1.65];

export function startPartyCameraMotion({ getVideo }) {
  let disposed = false;
  let timerId = null;
  let zoomingIn = true;
  let lastZoom = 1.08;
  let rotDir = 1;

  function pickNextZoomIn() {
    const candidates = ZOOM_IN_POOL.filter((z) => Math.abs(z - lastZoom) >= 0.14);
    const pool = candidates.length > 0 ? candidates : ZOOM_IN_POOL;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    return Number((picked + (Math.random() - 0.5) * 0.06).toFixed(3));
  }

  function applyPose(scale, rotDeg, durationMs) {
    const video = getVideo();
    if (!video) return;
    video.style.setProperty("--party-scale", String(scale));
    video.style.setProperty("--party-rot", `${rotDeg.toFixed(2)}deg`);
    video.style.setProperty("--party-ms", `${Math.round(durationMs)}ms`);
  }

  function step() {
    if (disposed) return;

    let targetScale;
    let targetRot;
    let durationMs;

    if (zoomingIn) {
      targetScale = pickNextZoomIn();
      lastZoom = targetScale;
      rotDir = Math.random() < 0.72 ? -rotDir : rotDir;
      targetRot = rotDir * (4.2 + Math.random() * 4.2);
      durationMs = 540 + Math.random() * 180;
    } else {
      targetScale = Number((1.07 + Math.random() * 0.05).toFixed(3));
      targetRot = -rotDir * (1.0 + Math.random() * 2.2);
      durationMs = 520 + Math.random() * 180;
    }

    applyPose(targetScale, targetRot, durationMs);
    zoomingIn = !zoomingIn;

    timerId = window.setTimeout(step, durationMs);
  }

  // Kick off immediately on the next frame so the first punch-in feels instant
  timerId = window.setTimeout(step, 30);

  return () => {
    disposed = true;
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    const video = getVideo();
    if (video) {
      video.style.removeProperty("--party-scale");
      video.style.removeProperty("--party-rot");
      video.style.removeProperty("--party-ms");
    }
  };
}

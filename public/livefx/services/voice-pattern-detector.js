/**
 * Browser Web Audio microphone listener & acoustic-pattern detector
 * (sustained yell -> Super Saiyan, sharp hand clap -> Applause).
 * Runs inside Electron's granted media session as a reliable fallback
 * alongside the native macOS microphone helper.
 */

export function createVoicePatternDetector({
  isSessionRunning,
  isVoiceEnabled,
  onDetection
}) {
  let disposed = false;
  let active = false;
  let micStream = null;
  let audioCtx = null;
  let timer = null;

  function stop() {
    disposed = true;
    active = false;
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    micStream?.getTracks().forEach((track) => track.stop());
    micStream = null;
    if (audioCtx && audioCtx.state !== "closed") {
      void audioCtx.close().catch(() => void 0);
    }
    audioCtx = null;
  }

  async function start() {
    if (active || !isSessionRunning()) return;
    if (!navigator.mediaDevices?.getUserMedia) return;
    disposed = false;
    active = true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
        video: false
      });
      if (disposed || !isSessionRunning()) {
        stream.getTracks().forEach((track) => track.stop());
        active = false;
        return;
      }
      micStream = stream;

      const AudioCtx = window.AudioContext;
      if (!AudioCtx) {
        stop();
        return;
      }
      audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") {
        await audioCtx.resume().catch(() => void 0);
      }

      const source = audioCtx.createMediaStreamSource(micStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);

      const samples = new Float32Array(analyser.fftSize);
      let noiseFloor = 0.006;
      let clapCooldownUntil = 0;
      let yellStartedAt = null;
      let yellLastActiveAt = 0;
      let yellLatched = false;

      timer = window.setInterval(() => {
        if (disposed || !isSessionRunning() || !isVoiceEnabled()) return;
        analyser.getFloatTimeDomainData(samples);

        let sumSq = 0;
        let peak = 0;
        let crossings = 0;
        for (let i = 0; i < samples.length; i += 1) {
          const s = samples[i];
          const abs = Math.abs(s);
          sumSq += s * s;
          if (abs > peak) peak = abs;
          if (i > 0 && ((samples[i - 1] >= 0 && s < 0) || (samples[i - 1] < 0 && s >= 0))) {
            crossings += 1;
          }
        }

        const rms = Math.sqrt(sumSq / samples.length);
        const zcr = crossings / (samples.length - 1);
        const now = Date.now();
        const threshold = Math.max(0.026, noiseFloor * 3.6);
        const voicedEnergy = rms >= threshold && zcr >= 0.018 && zcr <= 0.34;
        const crestFactor = peak / Math.max(rms, 0.001);

        if (now >= clapCooldownUntil && peak >= 0.38 && rms >= 0.024 && crestFactor >= 4.2) {
          const confidence = Math.min(
            0.98,
            0.72 + Math.min(0.2, (peak - 0.38) * 0.3) + Math.min(0.06, (crestFactor - 4.2) * 0.015)
          );
          clapCooldownUntil = now + 950;
          onDetection("voice.hand-clap", confidence, `webaudio:clap:${now}`);
        }

        const yellEnergy =
          voicedEnergy && rms >= Math.max(0.036, noiseFloor * 4.2) && crestFactor < 5.8;
        if (yellEnergy) {
          if (yellLastActiveAt === 0 || now - yellLastActiveAt > 180) {
            yellStartedAt = now;
          }
          yellLastActiveAt = now;
          if (!yellLatched && yellStartedAt !== null && now - yellStartedAt >= 650) {
            const confidence = Math.min(0.97, 0.74 + Math.min(0.22, (rms - 0.036) * 1.5));
            yellLatched = true;
            onDetection("voice.sustained-yell", confidence, `webaudio:yell:${now}`);
          }
        } else if (yellLastActiveAt > 0 && now - yellLastActiveAt > 180) {
          yellStartedAt = null;
          yellLastActiveAt = 0;
          yellLatched = false;
        }

        if (!voicedEnergy && rms < 0.045) {
          noiseFloor = Math.max(0.001, Math.min(0.04, noiseFloor * 0.965 + rms * 0.035));
        }
      }, 50);
    } catch (error) {
      console.warn("[LiveFX] Web Audio voice detection unavailable:", error);
      stop();
    }
  }

  return { start, stop };
}

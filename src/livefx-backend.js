/**
 * LiveFX Application Coordinator & Composition Root.
 * Composes domain catalog, acoustic pattern detector, persistence store,
 * native microphone adapter, neural TTS, and Mystic event mappers.
 */

const os = require("node:os");
const path = require("node:path");
const { EFFECT_DEFINITIONS, DETECTION_RULES } = require("./livefx/catalog");
const { AudioPatternDetector } = require("./livefx/audio-pattern-detector");
const { NativeMicrophoneDetectionService } = require("./livefx/microphone-service");
const { synthesizeNeuralSpeech } = require("./livefx/neural-tts");
const { clampNum, createSettingsStore } = require("./livefx/settings-store");
const { mapTikTokStatus, mapMysticEventToLiveFx } = require("./livefx/event-mapper");

const APP_ROOT = path.join(__dirname, "..");
const DEFAULT_USER_DATA_DIR =
  process.platform === "darwin"
    ? path.join(os.homedir(), "Library", "Application Support", "mystic-live-scroll")
    : path.join(os.homedir(), ".mystic-live-scroll");

const ALWAYS_ON_DETECTIONS = Object.freeze({ voice: true, facial: true, gesture: true });

function createLiveFxBackend({
  io,
  tiktok,
  userDataDir = DEFAULT_USER_DATA_DIR,
  settingsStore = createSettingsStore(userDataDir),
  ttsSynthesizer = synthesizeNeuralSpeech,
  microphoneServiceFactory
}) {
  const effects = new Map(EFFECT_DEFINITIONS.map((def) => [def.id, { ...def }]));
  const rulesById = new Map(DETECTION_RULES.map((rule) => [rule.id, rule]));
  const indefiniteEffects = new Map();
  const lastTriggeredAt = new Map();
  const recentSourceEvents = new Map();
  const audioPatternDetector = new AudioPatternDetector(DETECTION_RULES);

  let effectSeq = 0;
  let isSessionRunning = false;
  let cameraZoom = 1.0;
  let cameraDevices = [];
  let selectedCameraDeviceId = null;
  let lastHeartGestureAt = 0;
  let speechSettings = { enabled: false, voiceURI: null, rate: 1, volume: 1 };
  let speechVoices = [];
  let speechStatus = "Comment voice is off.";
  let hairCalibration = settingsStore.loadHairCalibration();
  let genkidamaSettings = settingsStore.loadGenkidamaSettings();
  let pinnedEffects = settingsStore
    .loadPinnedEffects()
    .filter((id) => effects.has(id));

  const savedEffects = settingsStore.loadEffectStates();
  for (const [id, enabled] of Object.entries(savedEffects)) {
    const def = effects.get(id);
    if (def && typeof enabled === "boolean") def.enabled = enabled;
  }

  function emitChannel(channel, payload) {
    io.emit("livefx:event", { channel, payload });
  }

  function emitLiveEvent(event) {
    emitChannel("live:event", event);
  }

  function listEffects() {
    return [...effects.values()].map((d) => ({ ...d }));
  }

  function triggerEffect(id, durationOverride, ruleId) {
    const def = effects.get(id);
    if (!def || !def.enabled) throw new Error(`Effect is unavailable: ${id}`);
    const effectiveDuration = durationOverride === undefined ? def.durationMs : durationOverride;
    const at = Date.now();
    const triggerId = `${at}-${++effectSeq}`;
    if (effectiveDuration === null) {
      for (const [activeId, active] of indefiniteEffects) {
        indefiniteEffects.delete(activeId);
        emitLiveEvent({
          type: "effect.stopped",
          effectId: active.effectId,
          triggerId: activeId,
          reason: active.effectId === id ? "replaced" : "switched",
          at
        });
      }
      indefiniteEffects.set(triggerId, { effectId: id, triggerId });
    }
    emitLiveEvent({
      type: "effect.triggered",
      effectId: id,
      triggerId,
      durationMs: effectiveDuration,
      ...(ruleId ? { ruleId } : {}),
      at
    });
    return { ok: true, triggerId };
  }

  function stopIndefiniteEffectsForEffectIds(effectIds, reason = "gesture-stop") {
    const selected = new Set(effectIds);
    const at = Date.now();
    let stopped = 0;
    for (const [triggerId, active] of [...indefiniteEffects.entries()]) {
      if (!selected.has(active.effectId)) continue;
      indefiniteEffects.delete(triggerId);
      emitLiveEvent({
        type: "effect.stopped",
        effectId: active.effectId,
        triggerId,
        reason,
        at
      });
      stopped += 1;
    }
    return stopped;
  }

  function stopAllIndefiniteEffects(reason = "session-stopped") {
    return stopIndefiniteEffectsForEffectIds(
      [...new Set([...indefiniteEffects.values()].map((e) => e.effectId))],
      reason
    );
  }

  function emitAudioRecognized(rule) {
    if (!rule?.effectId) return;
    emitChannel("audio-detection:recognized", {
      ruleId: rule.id,
      effectId: rule.effectId,
      effectName: rule.name,
      triggerLabel:
        rule.id === "voice.sustained-yell"
          ? "Sustained yell detected"
          : rule.id === "voice.hand-clap"
            ? "Hand clap detected"
            : "Audio pattern detected"
    });
  }

  function activateDetection(ruleId, sourceEventId, confidence = 1) {
    const rule = rulesById.get(ruleId);
    if (!rule) return { ok: false, triggered: false, reason: "unknown-rule" };
    if (!Number.isFinite(confidence) || confidence < rule.minimumConfidence) {
      return { ok: false, triggered: false, reason: "low-confidence" };
    }
    const sourceId = typeof sourceEventId === "string" ? sourceEventId.trim().slice(0, 180) : "";
    if (!sourceId) return { ok: false, triggered: false, reason: "duplicate" };
    const now = Date.now();
    for (const [k, t] of recentSourceEvents) {
      if (now - t > 120000) recentSourceEvents.delete(k);
    }
    const dedupeKey = `${ruleId}:${sourceId}`;
    if (recentSourceEvents.has(dedupeKey)) {
      return { ok: false, triggered: false, reason: "duplicate" };
    }
    const prev = lastTriggeredAt.get(ruleId);
    if (prev !== undefined && now - prev < rule.cooldownMs) {
      recentSourceEvents.set(dedupeKey, now);
      return { ok: false, triggered: false, reason: "cooldown" };
    }
    if (rule.effectId && !effects.get(rule.effectId)?.enabled) {
      return { ok: false, triggered: false, reason: "effect-disabled" };
    }
    if (rule.effectId && rule.durationMs === null && indefiniteEffects.size > 0) {
      return { ok: false, triggered: false, reason: "indefinite-active" };
    }
    recentSourceEvents.set(dedupeKey, now);
    lastTriggeredAt.set(ruleId, now);
    if (rule.effectId) {
      triggerEffect(rule.effectId, rule.durationMs, rule.id);
    } else if (rule.action === "stop-all-indefinite-effects") {
      stopAllIndefiniteEffects("thumbs-down");
    }
    return { ok: true, triggered: true };
  }

  const helperExecutable = path.join(
    APP_ROOT,
    "native",
    "build",
    "LiveFXMicrophoneHelper.app",
    "Contents",
    "MacOS",
    "LiveFXMicrophoneHelper"
  );

  const onMicState = (micState) => {
    if (isSessionRunning && !micState.active) {
      emitChannel("microphone-detection:state", {
        kind: "listening",
        active: true,
        message: "Voice detection active (browser microphone listener)."
      });
      return;
    }
    emitChannel("microphone-detection:state", micState);
  };

  const onAudioFeatures = (features) => {
    if (!isSessionRunning) return;
    for (const match of audioPatternDetector.process(features)) {
      const res = activateDetection(
        match.ruleId,
        `audio:${match.ruleId}:${Math.round(features.at)}`,
        match.confidence
      );
      if (res.triggered) emitAudioRecognized(rulesById.get(match.ruleId));
    }
  };

  const microphoneService = microphoneServiceFactory
    ? microphoneServiceFactory({ onMicState, onAudioFeatures })
    : new NativeMicrophoneDetectionService(helperExecutable, onMicState, onAudioFeatures);

  function getCurrentTikTokStatus() {
    return mapTikTokStatus(tiktok.getStatus());
  }

  function notifyTikTokStatus() {
    emitChannel("tiktok:status", getCurrentTikTokStatus());
  }

  const rpcHandlers = {
    "session:start": () => {
      if (!isSessionRunning) {
        isSessionRunning = true;
        microphoneService.start();
        emitChannel("detection:settings-changed", { ...ALWAYS_ON_DETECTIONS });
        emitChannel("microphone-detection:state", {
          kind: "listening",
          active: true,
          message: "Voice detection is active (listening for sustained yell & clap)."
        });
        emitLiveEvent({
          type: "system.message",
          message: "LiveFX session started. Camera & detections enabled.",
          at: Date.now()
        });
      }
      const statusPayload = { status: "running", message: "LiveFX session is running." };
      emitChannel("session:status-changed", statusPayload);
      return statusPayload;
    },
    "session:stop": () => {
      const wasRunning = isSessionRunning;
      microphoneService.stop();
      audioPatternDetector.reset();
      lastTriggeredAt.clear();
      recentSourceEvents.clear();
      emitChannel("detection:settings-changed", { ...ALWAYS_ON_DETECTIONS });
      stopAllIndefiniteEffects("session-stopped");
      isSessionRunning = false;
      if (wasRunning) {
        emitLiveEvent({
          type: "system.message",
          message: "LiveFX session stopped.",
          at: Date.now()
        });
      }
      const statusPayload = { status: "stopped", message: "LiveFX session is stopped." };
      emitChannel("session:status-changed", statusPayload);
      return statusPayload;
    },
    "session:status": () => ({
      status: isSessionRunning ? "running" : "stopped",
      message: isSessionRunning ? "LiveFX session is running." : "LiveFX session is stopped."
    }),
    "tiktok:status": () => getCurrentTikTokStatus(),
    "effects:list": () => listEffects(),
    "effects:set-enabled": ([id, enabled]) => {
      const def = effects.get(id);
      if (!def) throw new Error(`Unknown effect: ${id}`);
      def.enabled = Boolean(enabled);
      if (!def.enabled) stopIndefiniteEffectsForEffectIds([id], "effect-disabled");
      const snapshot = Object.fromEntries(listEffects().map((e) => [e.id, e.enabled]));
      settingsStore.saveEffectStates(snapshot);
      const list = listEffects();
      emitChannel("effects:changed", list);
      return list;
    },
    "effects:trigger": ([id]) => triggerEffect(id),
    "effects:pinned:get": () => [...pinnedEffects],
    "effects:pinned:toggle": ([id]) => {
      if (!effects.has(id)) throw new Error(`Unknown effect: ${id}`);
      const exists = pinnedEffects.includes(id);
      const next = exists
        ? pinnedEffects.filter((item) => item !== id)
        : [...pinnedEffects, id];
      pinnedEffects = settingsStore.savePinnedEffects(next).filter((item) => effects.has(item));
      emitChannel("effects:pinned-changed", [...pinnedEffects]);
      return [...pinnedEffects];
    },
    "gesture:heart-detected": () => {
      const at = Date.now();
      if (at - lastHeartGestureAt < 1200) return { ok: false };
      lastHeartGestureAt = at;
      emitLiveEvent({ type: "gesture.heart.detected", at });
      return { ok: true };
    },
    "detection:notify": ([ruleId, confidence, sourceEventId]) => {
      const rule = rulesById.get(ruleId);
      if (!rule || !isSessionRunning) return { ok: false, triggered: false };
      const res = activateDetection(ruleId, sourceEventId, confidence);
      if (res.triggered && rule.method === "voice") emitAudioRecognized(rule);
      return res;
    },
    "detection:settings:get": () => ({ ...ALWAYS_ON_DETECTIONS }),
    "detection:settings:set": () => {
      emitChannel("detection:settings-changed", { ...ALWAYS_ON_DETECTIONS });
      return { ...ALWAYS_ON_DETECTIONS };
    },
    "detection:rules:list": () =>
      DETECTION_RULES.map((r) => ({
        id: r.id,
        method: r.method,
        category: r.category,
        name: r.name,
        description: r.description,
        trigger: r.trigger,
        triggerKind: r.trigger.kind,
        ...(r.effectId ? { effectId: r.effectId } : {}),
        ...(r.action ? { action: r.action } : {}),
        ...(r.stabilityMs ? { stabilityMs: r.stabilityMs } : {}),
        durationMs: r.durationMs,
        cooldownMs: r.cooldownMs,
        minimumConfidence: r.minimumConfidence
      })),
    "microphone-detection:start": () => {
      if (!isSessionRunning) {
        return { ok: true, message: "Voice detection will activate when LiveFX starts." };
      }
      const res = microphoneService.start();
      emitChannel("detection:settings-changed", { ...ALWAYS_ON_DETECTIONS });
      return res;
    },
    "microphone-detection:stop": () => ({ ok: true }),
    "camera:zoom:get": () => cameraZoom,
    "camera:zoom:set": ([zoom]) => {
      cameraZoom = clampNum(zoom, 0.5, 1.5, 1.0);
      emitChannel("camera:zoom-changed", cameraZoom);
      return { zoom: cameraZoom };
    },
    "camera:devices:get": () => cameraDevices,
    "camera:devices:publish": ([devices]) => {
      const list = Array.isArray(devices) ? devices : [];
      cameraDevices = list
        .filter((d) => d && typeof d.deviceId === "string" && typeof d.label === "string")
        .slice(0, 32)
        .map((d) => ({
          deviceId: d.deviceId.slice(0, 512),
          label: d.label.slice(0, 160),
          source: d.source === "iphone-continuity" ? "iphone-continuity" : "camera"
        }));
      emitChannel("camera:devices-changed", cameraDevices);
      return { ok: true };
    },
    "camera:devices:refresh": () => {
      emitChannel("camera:devices-refresh", null);
      return { ok: true };
    },
    "camera:device:get": () => selectedCameraDeviceId,
    "camera:device:set": ([deviceId]) => {
      selectedCameraDeviceId = deviceId || null;
      emitChannel("camera:device-changed", selectedCameraDeviceId);
      return { deviceId: selectedCameraDeviceId };
    },
    "speech:settings:get": () => ({ ...speechSettings }),
    "speech:settings:set": ([req = {}]) => {
      speechSettings = {
        enabled: Boolean(req.enabled),
        voiceURI: typeof req.voiceURI === "string" ? req.voiceURI : null,
        rate: clampNum(req.rate, 0.75, 1.35, 1),
        volume: clampNum(req.volume, 0, 1, 1)
      };
      emitChannel("speech:settings-changed", { ...speechSettings });
      return { ...speechSettings };
    },
    "speech:voices:get": () => speechVoices,
    "speech:voices:publish": ([voices]) => {
      speechVoices = Array.isArray(voices) ? voices.slice(0, 100) : [];
      emitChannel("speech:voices-changed", speechVoices);
      return { ok: true };
    },
    "speech:status:get": () => speechStatus,
    "speech:status:publish": ([message]) => {
      speechStatus = typeof message === "string" ? message.slice(0, 180) : "";
      emitChannel("speech:status-changed", speechStatus);
      return { ok: true };
    },
    "speech:test": () => {
      emitChannel("speech:test", null);
      return { ok: true };
    },
    "speech:synthesize": ([text, voiceURI, rate]) => ttsSynthesizer(text, voiceURI, rate),
    "hair:calibration:get": () => ({ ...hairCalibration }),
    "hair:calibration:set": ([raw]) => {
      hairCalibration = settingsStore.saveHairCalibration(raw);
      emitChannel("hair:calibration-changed", { ...hairCalibration });
      return { ...hairCalibration };
    },
    "genkidama:settings:get": () => ({ ...genkidamaSettings }),
    "genkidama:settings:set": ([raw]) => {
      genkidamaSettings = settingsStore.saveGenkidamaSettings(raw);
      emitChannel("genkidama:settings-changed", { ...genkidamaSettings });
      return { ...genkidamaSettings };
    },
    "genkidama:state:publish": ([state]) => {
      emitChannel("genkidama:state-changed", state);
      return { ok: true };
    },
    "saiyan:audio:suppressed": ([suppressed]) => {
      emitChannel("saiyan:audio-suppressed", Boolean(suppressed));
      return { ok: true };
    },
    "facial:eyes-closed": () => ({ ok: true }),
    "background:reset": () => {
      emitLiveEvent({ type: "background.reset", at: Date.now() });
      return { ok: true };
    },
    "events:simulate": ([event]) => {
      emitLiveEvent(event);
      return { ok: true };
    }
  };

  async function handleInvoke(method, args = []) {
    const handler = rpcHandlers[method];
    if (!handler) {
      return { ok: false, error: `Unknown LiveFX method: ${method}` };
    }
    return handler(args);
  }

  function attachSocketHandlers(socket) {
    socket.on("livefx:invoke", async (req, callback) => {
      if (!req || typeof req.method !== "string") {
        if (typeof callback === "function") callback({ ok: false, error: "Invalid request" });
        return;
      }
      try {
        const result = await handleInvoke(req.method, Array.isArray(req.args) ? req.args : []);
        if (typeof callback === "function") callback({ ok: true, result });
      } catch (error) {
        if (typeof callback === "function") {
          callback({
            ok: false,
            error: error instanceof Error ? error.message : String(error)
          });
        }
      }
    });
  }

  function forwardMysticEvent(type, payload = {}) {
    const mapped = mapMysticEventToLiveFx(type, payload);
    if (mapped) emitLiveEvent(mapped);
  }

  function dispose() {
    microphoneService.dispose();
    audioPatternDetector.reset();
    stopAllIndefiniteEffects("shutdown");
  }

  return {
    attachSocketHandlers,
    forwardMysticEvent,
    notifyTikTokStatus,
    dispose
  };
}

module.exports = { createLiveFxBackend };
